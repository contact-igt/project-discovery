import { toPublicRoadmap } from "@/contracts/roadmap";
import { getContainer } from "@/lib/server/container";
import { handle, json, parseParam, requireOwner, roadmapIdParam } from "@/lib/server/http";

export async function GET(request: Request, context: { params: Promise<{ roadmapId: string }> }): Promise<Response> {
  return handle(async () => {
    const owner = requireOwner(request);
    const id = parseParam((await context.params).roadmapId, roadmapIdParam);
    return json({ roadmap: toPublicRoadmap(await getContainer().roadmaps.get(owner, id)) });
  });
}
