import { getContainer } from "@/lib/server/container";
import { handle, json, parseParam, requireOwner, sessionIdParam } from "@/lib/server/http";
import { toSessionView } from "@/modules/sessions/operations";

export async function GET(request: Request, context: { params: Promise<{ sessionId: string }> }): Promise<Response> {
  return handle(async () => {
    const owner = requireOwner(request);
    const sessionId = parseParam((await context.params).sessionId, sessionIdParam);
    return json(toSessionView(await getContainer().explorer.getSession(owner, sessionId)));
  });
}
