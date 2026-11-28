import { getContainer } from "@/lib/server/container";
import { handle, json, parseParam, requireOwner, sessionIdParam } from "@/lib/server/http";

export async function GET(request: Request, context: { params: Promise<{ sessionId: string }> }): Promise<Response> {
  return handle(async () => {
    const owner = requireOwner(request);
    const sessionId = parseParam((await context.params).sessionId, sessionIdParam);
    const { recommendations } = await getContainer().explorer.getResults(owner, sessionId);
    return json({ recommendations });
  });
}
