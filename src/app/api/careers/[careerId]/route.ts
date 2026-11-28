import { getCareer } from "@/content/careers";
import { AppError } from "@/lib/errors";
import { careerIdParam, handle, json, parseParam } from "@/lib/server/http";

export async function GET(_request: Request, context: { params: Promise<{ careerId: string }> }): Promise<Response> {
  return handle(async () => {
    const career = getCareer(parseParam((await context.params).careerId, careerIdParam));
    if (!career) throw new AppError("NOT_FOUND", "That career is not in the catalogue.");
    return json({ career });
  });
}
