import { z } from "zod";
import { toPublicRoadmap } from "@/contracts/roadmap";
import { getContainer } from "@/lib/server/container";
import { assertSameOrigin, handle, json, parseBody, parseParam, requireOwner, roadmapIdParam } from "@/lib/server/http";

const bodySchema = z.strictObject({ milestoneId: z.string().max(64), completed: z.boolean() });

export async function PATCH(request: Request, context: { params: Promise<{ roadmapId: string }> }): Promise<Response> {
  return handle(async () => {
    assertSameOrigin(request);
    const owner = requireOwner(request);
    const id = parseParam((await context.params).roadmapId, roadmapIdParam);
    const { milestoneId, completed } = await parseBody(request, bodySchema);
    const roadmap = await getContainer().roadmaps.setProgress(owner, id, milestoneId, completed);
    return json({ roadmap: toPublicRoadmap(roadmap) });
  });
}
