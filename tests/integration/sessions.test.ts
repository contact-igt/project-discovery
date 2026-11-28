import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MockAIProvider } from "@/ai/providers/mock-provider";
import type { ProfileAnalysisRequest } from "@/ai/schemas";
import { createOwner, verifyOwnerToken } from "@/lib/server/auth";
import { fileRepositories } from "@/repositories";
import { testContainer, TEST_SECRET, type TestContainer } from "@tests/fixtures/harness";
import { answersFor, PERSONAS } from "@tests/fixtures/personas";

const persona = PERSONAS.techNoCoding;

async function started(container: TestContainer) {
  const session = await container.explorer.startSession("owner", persona.context);
  const submission = { batchId: session.batches[0]!.id, revision: 0, answers: answersFor(persona) };
  return { session, submission };
}

class Flaky extends MockAIProvider {
  calls = 0;
  constructor(private failures: number) {
    super();
  }
  override async analyzeProfile(request: ProfileAnalysisRequest) {
    this.calls += 1;
    if (this.calls <= this.failures) throw new Error("provider unavailable");
    return super.analyzeProfile(request);
  }
}

describe("submission safety", () => {
  it("returns the stored result for a repeated submission without calling AI again", async () => {
    const provider = new Flaky(0);
    const container = testContainer({ provider });
    const { session, submission } = await started(container);
    const first = await container.explorer.submitBatch("owner", session.id, submission);
    const second = await container.explorer.submitBatch("owner", session.id, submission);
    expect(second).toEqual(first);
    expect(second.answers).toHaveLength(16);
    expect(provider.calls).toBe(1);
  });

  it("processes concurrent duplicate submissions once", async () => {
    const provider = new Flaky(0);
    const container = testContainer({ provider });
    const { session, submission } = await started(container);
    const results = await Promise.all(Array.from({ length: 5 }, () => container.explorer.submitBatch("owner", session.id, submission)));
    expect(provider.calls).toBe(1);
    for (const result of results) expect(result.answers).toHaveLength(16);
    expect(new Set(results.map((r) => r.revision)).size).toBe(1);
  });

  it("keeps answers once through a failure and a retry", async () => {
    const provider = new Flaky(1);
    const container = testContainer({ provider, aiFailureMode: "error" });
    const { session, submission } = await started(container);
    await expect(container.explorer.submitBatch("owner", session.id, submission)).rejects.toMatchObject({ code: "AI_UNAVAILABLE", retryable: true });
    const saved = await container.explorer.getSession("owner", session.id);
    expect(saved.status).toBe("IN_PROGRESS");
    expect(saved.batches[0]).toMatchObject({ status: "SUBMITTED", lease: null });
    expect(saved.answers).toHaveLength(16);

    const done = await container.explorer.submitBatch("owner", session.id, submission);
    expect(done.status).toBe("COMPLETED");
    expect(done.answers).toHaveLength(16);
    expect(provider.calls).toBe(2);
  });

  it("finishes with rule-based results when the AI fails in fallback mode", async () => {
    const container = testContainer({ provider: new Flaky(99) });
    const { session, submission } = await started(container);
    const done = await container.explorer.submitBatch("owner", session.id, submission);
    expect(done.status).toBe("COMPLETED");
    expect(done.profile!.aiInterpretation.source).toBe("none");
    expect(done.recommendations!.items.length).toBeGreaterThan(0);
  });

  it("rejects different answers, stale pages, partial sets and unknown questions", async () => {
    const container = testContainer();
    const { session, submission } = await started(container);
    const submit = (over: object) => container.explorer.submitBatch("owner", session.id, { ...submission, ...over });
    await expect(submit({ revision: 7 })).rejects.toMatchObject({ code: "STALE_REVISION" });
    await expect(submit({ answers: submission.answers.slice(1) })).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(submit({ answers: [...submission.answers.slice(1), submission.answers[1]!] })).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(submit({ answers: [...submission.answers.slice(1), { questionId: "NOPE", selectedOptionId: "A", skipped: false }] })).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(submit({ batchId: "old" })).rejects.toMatchObject({ code: "STALE_REVISION" });
    expect((await container.explorer.getSession("owner", session.id)).answers).toHaveLength(0);

    await submit({});
    const changed = submission.answers.map((a, i) => (i === 0 ? { ...a, selectedOptionId: "B" as const } : a));
    await expect(submit({ answers: changed })).rejects.toMatchObject({ code: "ALREADY_SUBMITTED" });
    await expect(container.explorer.saveDraft("owner", session.id, submission)).rejects.toMatchObject({ code: "ALREADY_SUBMITTED" });
  });
});

describe("session lifecycle", () => {
  it("protects ownership and expiry", async () => {
    let now = new Date("2026-11-28T00:00:00Z");
    const container = testContainer({ now: () => now, sessionTtlMs: 1000 });
    const { session, submission } = await started(container);
    await expect(container.explorer.getSession("someone-else", session.id)).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(container.explorer.submitBatch("someone-else", session.id, submission)).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(container.explorer.reset("someone-else", session.id)).rejects.toMatchObject({ code: "FORBIDDEN" });
    now = new Date(now.getTime() + 2000);
    await expect(container.explorer.getSession("owner", session.id)).rejects.toMatchObject({ code: "SESSION_EXPIRED" });
  });

  it("reset clears answers, results and roadmaps", async () => {
    const container = testContainer();
    const { session, submission } = await started(container);
    await container.explorer.submitBatch("owner", session.id, submission);
    const roadmap = await container.roadmaps.generate("owner", session.id, "software-engineer");
    const reset = await container.explorer.reset("owner", session.id);
    expect(reset).toMatchObject({ status: "IN_PROGRESS", answers: [], profile: null, recommendations: null });
    expect(reset.batches[0]!.id).not.toBe(submission.batchId);
    await expect(container.roadmaps.get("owner", roadmap.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(container.explorer.getResults("owner", session.id)).rejects.toMatchObject({ code: "NOT_COMPLETE" });
  });

  it("accepts only signed owner tokens", () => {
    const { ownerId, token } = createOwner(TEST_SECRET);
    expect(verifyOwnerToken(token, TEST_SECRET)).toBe(ownerId);
    for (const bad of [undefined, "", ownerId, `${ownerId}.x`, `other.${token.split(".")[1]}`, `${token}.x`]) {
      expect(verifyOwnerToken(bad, TEST_SECRET)).toBeNull();
    }
    expect(verifyOwnerToken(token, "another-secret-another-secret-0000000")).toBeNull();
  });
});

describe("file persistence", () => {
  let directory = "";
  afterEach(() => rm(directory, { recursive: true, force: true }));

  it("resumes drafts and results after a restart, with safe writes", async () => {
    directory = await mkdtemp(path.join(tmpdir(), "career-explorer-"));
    const first = testContainer({ repositories: fileRepositories(directory) });
    const { session, submission } = await started(first);
    await first.explorer.saveDraft("owner", session.id, { ...submission, answers: submission.answers.slice(0, 3) });

    const second = testContainer({ repositories: fileRepositories(directory) });
    const resumed = await second.explorer.getSession("owner", session.id);
    expect(resumed.batches[0]!.draft).toHaveLength(3);
    // Two independent instances race; the file lock keeps one set of answers.
    const third = testContainer({ repositories: fileRepositories(directory) });
    const results = await Promise.allSettled([
      second.explorer.submitBatch("owner", session.id, submission),
      third.explorer.submitBatch("owner", session.id, submission),
    ]);
    expect(results.some((r) => r.status === "fulfilled")).toBe(true);
    for (const r of results) if (r.status === "rejected") expect(r.reason).toMatchObject({ code: "PROCESSING" });
    const roadmap = await second.roadmaps.generate("owner", session.id, "software-engineer");
    await second.roadmaps.setProgress("owner", roadmap.id, "explore-1", true);

    const fourth = testContainer({ repositories: fileRepositories(directory) });
    expect((await fourth.explorer.getSession("owner", session.id)).answers).toHaveLength(16);
    expect((await fourth.roadmaps.get("owner", roadmap.id)).progress).toHaveProperty("explore-1");

    const files = await readdir(path.join(directory, "sessions"));
    expect(files).toEqual([`${session.id}.json`]);
  });

  it("rejects corrupt files and path tricks", async () => {
    directory = await mkdtemp(path.join(tmpdir(), "career-explorer-"));
    const repositories = fileRepositories(directory);
    const container = testContainer({ repositories });
    const { session } = await started(container);
    await expect(repositories.sessions.read("../../etc/passwd")).rejects.toMatchObject({ code: "NOT_FOUND" });
    const file = path.join(directory, "sessions", `${session.id}.json`);
    await writeFile(file, (await readFile(file, "utf8")).slice(0, 40));
    await expect(repositories.sessions.read(session.id)).rejects.toMatchObject({ code: "INTERNAL_ERROR" });
    vi.restoreAllMocks();
  });
});
