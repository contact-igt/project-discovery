import { randomUUID } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { MockAIProvider } from "@/ai/providers/mock-provider";
import type { ProfileAnalysisRequest } from "@/ai/schemas";
import { connectPostgres, postgresRepositories } from "@/repositories/postgres";
import { sessionsTable } from "@/repositories/postgres-schema";
import type { Database } from "@/repositories/postgres-store";
import { testContainer } from "@tests/fixtures/harness";
import { answersFor, PERSONAS } from "@tests/fixtures/personas";

/**
 * Runs against in-process Postgres (PGlite) by default. Set TEST_DATABASE_URL to
 * use a real server, which also exercises row locks across connections. Tests
 * only add rows with random ids; they never truncate or drop anything.
 */
const url = process.env.TEST_DATABASE_URL;
let db: Database;
let close: () => Promise<void>;

beforeAll(async () => {
  if (url) {
    const connection = connectPostgres(url, () => {});
    db = connection.db;
    close = () => connection.pool.end();
  } else {
    const client = new PGlite();
    db = drizzle(client);
    close = () => client.close();
  }
});
afterAll(() => close());

const persona = PERSONAS.techNoCoding;
/** A fresh set of repositories, like another serverless instance sharing the database. */
const instance = (over: Parameters<typeof testContainer>[0] = {}) =>
  testContainer({ aiTimeoutMs: 5_000, ...over, repositories: postgresRepositories(db) });

async function started(owner = "owner") {
  const container = instance();
  const session = await container.explorer.startSession(owner, persona.context);
  return { container, session, submission: { batchId: session.batches[0]!.id, revision: 0, answers: answersFor(persona) } };
}

describe("PostgreSQL storage", () => {
  it("creates its tables when two instances start together", async () => {
    const [a, b] = await Promise.all([started(), started()]);
    expect(a.session.id).not.toBe(b.session.id);
  });

  it("carries a whole journey across separate instances", async () => {
    const { session, submission } = await started();
    await instance().explorer.saveDraft("owner", session.id, { ...submission, answers: submission.answers.slice(0, 3) });
    expect((await instance().explorer.getSession("owner", session.id)).batches[0]!.draft).toHaveLength(3);
    await instance().explorer.submitBatch("owner", session.id, submission);
    const results = await instance().explorer.getResults("owner", session.id);
    expect(results.recommendations.items.map((i) => i.careerId)).toContain("software-engineer");

    const roadmap = await instance().roadmaps.generate("owner", session.id, "software-engineer");
    await Promise.all(
      ["explore-1", "explore-2", "foundation-1", "school-1"].map((id) => instance().roadmaps.setProgress("owner", roadmap.id, id, true)),
    );
    // Concurrent ticks must not overwrite each other.
    expect(Object.keys((await instance().roadmaps.get("owner", roadmap.id)).progress)).toHaveLength(4);

    await expect(instance().explorer.getSession("intruder", session.id)).rejects.toMatchObject({ code: "FORBIDDEN" });
    const reset = instance();
    await reset.explorer.reset("owner", session.id);
    await reset.roadmaps.removeForSession(session.id);
    await expect(instance().roadmaps.get("owner", roadmap.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("processes a submission once when instances race", async () => {
    let calls = 0;
    class Counting extends MockAIProvider {
      override async analyzeProfile(request: ProfileAnalysisRequest) {
        calls += 1;
        await new Promise((resolve) => setTimeout(resolve, 50));
        return super.analyzeProfile(request);
      }
    }
    const { session, submission } = await started();
    const provider = new Counting();
    const outcomes = await Promise.allSettled(
      Array.from({ length: 4 }, () => instance({ provider }).explorer.submitBatch("owner", session.id, submission)),
    );
    expect(outcomes.some((o) => o.status === "fulfilled")).toBe(true);
    for (const o of outcomes) if (o.status === "rejected") expect(o.reason).toMatchObject({ code: "PROCESSING" });
    expect(calls).toBe(1);
    expect((await instance().explorer.getSession("owner", session.id)).answers).toHaveLength(16);
  });

  it("keeps answers once through a failure and a retry", async () => {
    class Failing extends MockAIProvider {
      override async analyzeProfile(): Promise<unknown> {
        throw new Error("down");
      }
    }
    const { session, submission } = await started();
    await expect(
      instance({ provider: new Failing(), aiFailureMode: "error" }).explorer.submitBatch("owner", session.id, submission),
    ).rejects.toMatchObject({ code: "AI_UNAVAILABLE" });
    const done = await instance().explorer.submitBatch("owner", session.id, submission);
    expect(done.status).toBe("COMPLETED");
    expect(done.answers).toHaveLength(16);
  });

  it("rolls back failed changes and refuses duplicates, unknown ids and corrupt rows", async () => {
    const { container, session } = await started();
    const { sessions } = container.repositories;
    await expect(
      sessions.update(session.id, () => {
        throw new Error("stop");
      }),
    ).rejects.toThrow("stop");
    expect(await sessions.read(session.id)).toEqual(session);
    await expect(sessions.insert(session.id, session)).rejects.toThrow(/already exists/);
    expect(await sessions.read(randomUUID())).toBeNull();
    await expect(sessions.update(randomUUID(), (s) => s)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(sessions.read("x'; drop table y;--")).rejects.toMatchObject({ code: "NOT_FOUND" });

    await db.update(sessionsTable).set({ data: { broken: true } }).where(eq(sessionsTable.id, session.id));
    await expect(sessions.read(session.id)).rejects.toMatchObject({ code: "INTERNAL_ERROR" });
    await sessions.remove(session.id);
    expect(await sessions.read(session.id)).toBeNull();
  });
});
