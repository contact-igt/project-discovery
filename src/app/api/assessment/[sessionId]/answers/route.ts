import { submitAnswersRequestSchema } from "@/contracts/session";
import { getContainer } from "@/lib/server/container";
import { assertSameOrigin, handle, json, parseBody, parseParam, requireOwner, sessionIdParam } from "@/lib/server/http";
import { toSessionView } from "@/modules/sessions/operations";

/** Saves a draft (`mode: "draft"`) or commits the set and prepares results. */
export async function POST(request: Request, context: { params: Promise<{ sessionId: string }> }): Promise<Response> {
  return handle(async () => {
    assertSameOrigin(request);
    const owner = requireOwner(request);
    const sessionId = parseParam((await context.params).sessionId, sessionIdParam);
    const { mode, ...submission } = await parseBody(request, submitAnswersRequestSchema);
    const { explorer } = getContainer();
    const session =
      mode === "draft"
        ? await explorer.saveDraft(owner, sessionId, submission)
        : await explorer.submitBatch(owner, sessionId, submission);
    return json(toSessionView(session));
  });
}
