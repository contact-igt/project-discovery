import { CAREERS } from "@/content/careers";
import { handle, json } from "@/lib/server/http";

export async function GET(): Promise<Response> {
  return handle(async () =>
    json({
      careers: CAREERS.map(({ id, name, industry, description, verificationStatus }) => ({
        id, name, industry, description, verificationStatus,
      })),
    }),
  );
}
