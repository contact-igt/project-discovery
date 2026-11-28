import { studentContextSchema } from "@/contracts/student";
import { CAREERS } from "@/content/careers";
import { AppError } from "@/lib/errors";
import { createOwner, LATEST_SESSION_COOKIE, OWNER_COOKIE } from "@/lib/server/auth";
import { getContainer } from "@/lib/server/container";
import { assertSameOrigin, handle, json, optionalOwner, parseBody, readCookie } from "@/lib/server/http";
import { toSessionView } from "@/modules/sessions/operations";

export async function POST(request: Request): Promise<Response> {
  return handle(async () => {
    assertSameOrigin(request);
    const context = await parseBody(request, studentContextSchema);
    const known = new Set(CAREERS.map((c) => c.id));
    if (context.careerInterests.some((id) => !known.has(id))) {
      throw new AppError("VALIDATION_ERROR", "Choose career interests from the list.");
    }
    const { explorer, secret, sessionTtlSeconds } = getContainer();
    const existing = optionalOwner(request);
    const created = existing ? null : createOwner(secret);
    const session = await explorer.startSession(existing ?? created!.ownerId, context);
    const response = json(toSessionView(session), { status: 201 });
    const secure = new URL(request.url).protocol === "https:" || request.headers.get("x-forwarded-proto") === "https";
    const setCookie = (name: string, value: string) =>
      response.headers.append(
        "Set-Cookie",
        `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${sessionTtlSeconds}${secure ? "; Secure" : ""}`,
      );
    // A returning browser keeps its identity; the token is re-issued to extend its lifetime.
    setCookie(OWNER_COOKIE, created?.token ?? readCookie(request, OWNER_COOKIE)!);
    // Convenience only: lets career pages show personal fit. Access is still checked.
    setCookie(LATEST_SESSION_COOKIE, session.id);
    return response;
  });
}
