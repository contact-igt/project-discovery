import { getContainer } from "@/lib/server/container";
import { assertSameOrigin, handle, json, parseParam, requireOwner, sessionIdParam } from "@/lib/server/http";
import { toSessionView } from "@/modules/sessions/operations";

export async function POST(request: Request, context: { params: Promise<{ sessionId: string }> }): Promise<Response> {
  return handle(async () => {
    assertSameOrigin(request);
    const owner = requireOwner(request);
    const sessionId = parseParam((await context.params).sessionId, sessionIdParam);
    const { explorer, roadmaps } = getContainer();
    const session = await explorer.reset(owner, sessionId);
    await roadmaps.removeForSession(sessionId);
    return json(toSessionView(session));
  });
}
