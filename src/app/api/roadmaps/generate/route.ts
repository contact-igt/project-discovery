import { z } from "zod";
import { toPublicRoadmap } from "@/contracts/roadmap";
import { getContainer } from "@/lib/server/container";
import { assertSameOrigin, careerIdParam, handle, json, parseBody, requireOwner, sessionIdParam } from "@/lib/server/http";

const bodySchema = z.strictObject({ sessionId: sessionIdParam, careerId: careerIdParam });

export async function POST(request: Request): Promise<Response> {
  return handle(async () => {
    assertSameOrigin(request);
    const owner = requireOwner(request);
    const { sessionId, careerId } = await parseBody(request, bodySchema);
    const roadmap = await getContainer().roadmaps.generate(owner, sessionId, careerId);
    return json({ roadmap: toPublicRoadmap(roadmap) });
  });
}
