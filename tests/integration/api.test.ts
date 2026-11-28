import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { POST as startRoute } from "@/app/api/assessment/start/route";
import { GET as sessionRoute } from "@/app/api/assessment/[sessionId]/route";
import { POST as answersRoute } from "@/app/api/assessment/[sessionId]/answers/route";
import { POST as resetRoute } from "@/app/api/assessment/[sessionId]/reset/route";
import { GET as profileRoute } from "@/app/api/assessment/[sessionId]/profile/route";
import { GET as recommendationsRoute } from "@/app/api/assessment/[sessionId]/recommendations/route";
import { GET as careersRoute } from "@/app/api/careers/route";
import { GET as careerRoute } from "@/app/api/careers/[careerId]/route";
import { POST as generateRoute } from "@/app/api/roadmaps/generate/route";
import { GET as roadmapRoute } from "@/app/api/roadmaps/[roadmapId]/route";
import { PATCH as progressRoute } from "@/app/api/roadmaps/[roadmapId]/progress/route";
import type { SessionView } from "@/contracts/session";
import { setContainerForTests } from "@/lib/server/container";
import { testContainer } from "@tests/fixtures/harness";
import { answersFor, PERSONAS } from "@tests/fixtures/personas";

const ORIGIN = "http://localhost:3000";
const persona = PERSONAS.techNoCoding;

function request(path: string, options: { method?: string; body?: unknown; cookie?: string; headers?: Record<string, string> } = {}) {
  return new Request(`${ORIGIN}${path}`, {
    method: options.method ?? "GET",
    headers: {
      host: "localhost:3000",
      ...(options.body !== undefined && { "content-type": "application/json" }),
      ...(options.cookie && { cookie: options.cookie }),
      ...options.headers,
    },
    body: options.body === undefined ? undefined : typeof options.body === "string" ? options.body : JSON.stringify(options.body),
  });
}
const params = <T extends Record<string, string>>(value: T) => ({ params: Promise.resolve(value) });

async function start(cookie?: string) {
  const response = await startRoute(request("/api/assessment/start", { method: "POST", body: persona.context, cookie }));
  const view = (await response.json()) as SessionView;
  const owner = response.headers.getSetCookie().find((c) => c.startsWith("ce_demo_owner="))!;
  return { response, view, owner, cookie: owner.split(";")[0]! };
}

beforeAll(() => setContainerForTests(testContainer()));
afterAll(() => setContainerForTests(undefined));

describe("HTTP API", () => {
  it("runs the complete journey through the endpoints", async () => {
    const { response, view, owner, cookie } = await start();
    expect(response.status).toBe(201);
    expect(owner).toMatch(/HttpOnly/);
    expect(owner).toMatch(/SameSite=Lax/);
    expect(view.batch!.questions).toHaveLength(16);
    expect(JSON.stringify(view)).not.toMatch(/signals|answerKey|correctOption|ownerId/);

    const sessionId = view.sessionId;
    const answers = answersFor(persona);
    const submit = (body: object) =>
      answersRoute(request(`/api/assessment/${sessionId}/answers`, { method: "POST", cookie, body }), params({ sessionId }));
    const base = { batchId: view.batch!.id, revision: view.revision };

    expect((await profileRoute(request("/x", { cookie }), params({ sessionId }))).status).toBe(409);
    expect((await submit({ ...base, mode: "draft", answers: answers.slice(0, 2) })).status).toBe(200);
    const resumed = await (await sessionRoute(request("/x", { cookie }), params({ sessionId }))).json();
    expect(resumed.batch.draft).toHaveLength(2);

    const done = await submit({ ...base, answers });
    expect(done.status).toBe(200);
    expect(await done.json()).toMatchObject({ status: "COMPLETED", stage: "complete", answeredCount: 16 });
    expect((await submit({ ...base, answers })).status).toBe(200);

    const { profile } = await (await profileRoute(request("/x", { cookie }), params({ sessionId }))).json();
    expect(profile.studentContext.grade).toBe(10);
    const { recommendations } = await (await recommendationsRoute(request("/x", { cookie }), params({ sessionId }))).json();
    expect(recommendations.items).toHaveLength(5);

    const generate = () =>
      generateRoute(request("/api/roadmaps/generate", { method: "POST", cookie, body: { sessionId, careerId: "software-engineer" } }));
    const { roadmap } = await (await generate()).json();
    expect(roadmap).not.toHaveProperty("ownerId");
    expect((await (await generate()).json()).roadmap.id).toBe(roadmap.id);

    const roadmapId = roadmap.id as string;
    const patch = (body: object) =>
      progressRoute(request("/x", { method: "PATCH", cookie, body }), params({ roadmapId }));
    expect((await patch({ milestoneId: "explore-1", completed: true })).status).toBe(200);
    expect((await patch({ milestoneId: "nope", completed: true })).status).toBe(400);
    const stored = await (await roadmapRoute(request("/x", { cookie }), params({ roadmapId }))).json();
    expect(Object.keys(stored.roadmap.progress)).toEqual(["explore-1"]);

    const reset = await resetRoute(request("/x", { method: "POST", cookie, body: {} }), params({ sessionId }));
    expect(await reset.json()).toMatchObject({ status: "IN_PROGRESS", answeredCount: 0 });
    expect((await roadmapRoute(request("/x", { cookie }), params({ roadmapId }))).status).toBe(404);
  });

  it("requires the signed owner cookie on every student endpoint", async () => {
    const mine = await start();
    const other = await start();
    const sessionId = mine.view.sessionId;
    await answersRoute(
      request("/x", { method: "POST", cookie: mine.cookie, body: { batchId: mine.view.batch!.id, revision: 0, answers: answersFor(persona) } }),
      params({ sessionId }),
    );
    const { roadmap } = await (
      await generateRoute(request("/x", { method: "POST", cookie: mine.cookie, body: { sessionId, careerId: "doctor" } }))
    ).json();
    const roadmapId = roadmap.id as string;

    const attempts = (cookie?: string) => [
      sessionRoute(request("/x", { cookie }), params({ sessionId })),
      profileRoute(request("/x", { cookie }), params({ sessionId })),
      recommendationsRoute(request("/x", { cookie }), params({ sessionId })),
      resetRoute(request("/x", { method: "POST", cookie, body: {} }), params({ sessionId })),
      answersRoute(request("/x", { method: "POST", cookie, body: { batchId: "b", revision: 0, answers: [] } }), params({ sessionId })),
      generateRoute(request("/x", { method: "POST", cookie, body: { sessionId, careerId: "doctor" } })),
      roadmapRoute(request("/x", { cookie }), params({ roadmapId })),
      progressRoute(request("/x", { method: "PATCH", cookie, body: { milestoneId: "explore-1", completed: true } }), params({ roadmapId })),
    ];
    for (const r of await Promise.all(attempts(undefined))) expect(r.status).toBe(401);
    for (const r of await Promise.all(attempts(`${mine.cookie}tampered`))) expect(r.status).toBe(401);
    for (const r of await Promise.all(attempts(other.cookie))) expect(r.status).toBe(403);
  });

  it("keeps the owner identity for a returning browser", async () => {
    const first = await start();
    const second = await start(first.cookie);
    expect(second.cookie).toBe(first.cookie);
  });

  it("validates input and blocks cross-site writes", async () => {
    const post = (body: unknown, headers?: Record<string, string>) =>
      startRoute(request("/api/assessment/start", { method: "POST", body, headers }));
    expect((await post("{not json")).status).toBe(400);
    expect((await post({ ...persona.context, grade: 8 })).status).toBe(400);
    expect((await post({ ...persona.context, unsureAboutCareer: false, careerInterests: ["astronaut"] })).status).toBe(400);
    expect((await post({ ...persona.context, demoName: "x".repeat(40_000) })).status).toBe(400);
    expect((await post(persona.context, { "content-type": "text/plain" })).status).toBe(400);
    expect((await post(persona.context, { origin: "https://evil.example" })).status).toBe(403);
    expect((await post(persona.context, { origin: ORIGIN })).status).toBe(201);
    const { cookie } = await start();
    expect((await sessionRoute(request("/x", { cookie }), params({ sessionId: "../secret" }))).status).toBe(404);
  });

  it("serves the career catalogue", async () => {
    const list = await (await careersRoute()).json();
    expect(list.careers.length).toBeGreaterThanOrEqual(25);
    expect((await careerRoute(request("/x"), params({ careerId: "doctor" }))).status).toBe(200);
    expect((await careerRoute(request("/x"), params({ careerId: "astronaut" }))).status).toBe(404);
  });
});
