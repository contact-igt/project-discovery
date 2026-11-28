import { describe, expect, it, vi } from "vitest";
import { MockAIProvider } from "@/ai/providers/mock-provider";
import { AIResponseError, guardedCall } from "@/ai/services/guarded-call";
import { profileAnalysisResponseSchema, type ProfileAnalysisRequest } from "@/ai/schemas";
import { silentLogger } from "@/lib/logger";
import { readEnvironment } from "@/lib/server/env";
import { completeAssessment, testContainer } from "@tests/fixtures/harness";
import { PERSONAS } from "@tests/fixtures/personas";

const call = (run: () => Promise<unknown>, retries = 0) =>
  guardedCall({
    task: "test",
    config: { timeoutMs: 50, maxRetries: retries },
    logger: silentLogger,
    schema: profileAnalysisResponseSchema,
    run,
  });
const valid = { summary: "You leaned towards design.", observations: [] };

describe("AI guard", () => {
  it("rejects malformed, extra-field and unsafe responses", async () => {
    for (const bad of [
      "not json",
      { summary: 3 },
      { ...valid, careerScore: 99 },
      { ...valid, summary: "Success is guaranteed." },
      { ...valid, summary: "Apply at https://example.com" },
      { ...valid, observations: [{ domain: "aptitude", label: "x", statement: "y", evidence: [{ questionId: "q", optionId: "A" }] }] },
    ]) {
      await expect(call(async () => bad)).rejects.toMatchObject({ reason: "invalid_response" });
    }
  });

  it("limits retries and then succeeds or fails", async () => {
    const run = vi.fn().mockRejectedValueOnce(new Error("down")).mockResolvedValue(valid);
    await expect(call(run, 1)).resolves.toEqual(valid);
    expect(run).toHaveBeenCalledTimes(2);
    const failing = vi.fn().mockRejectedValue(new Error("down"));
    await expect(call(failing, 2)).rejects.toBeInstanceOf(AIResponseError);
    expect(failing).toHaveBeenCalledTimes(3);
  });

  it("times out", async () => {
    await expect(call(() => new Promise(() => {}))).rejects.toMatchObject({ reason: "timeout" });
  });
});

describe("mock provider", () => {
  it("runs without any API key and refuses unavailable providers", () => {
    expect(readEnvironment({}).AI_PROVIDER).toBe("mock");
    expect(() => readEnvironment({ AI_PROVIDER: "openai" })).toThrow();
  });

  it("writes different text for different students and never receives names", async () => {
    const provider = new MockAIProvider();
    const analyze = vi.spyOn(provider, "analyzeProfile");
    const explain = vi.spyOn(provider, "explainCareers");
    const a = await completeAssessment(testContainer({ provider }), PERSONAS.techNoCoding);
    const b = await completeAssessment(testContainer({ provider }), PERSONAS.creativeDesign);
    expect(a.profile.aiInterpretation.source).toBe("mock");
    expect(a.profile.aiInterpretation.summary).not.toEqual(b.profile.aiInterpretation.summary);

    const sent = JSON.stringify([analyze.mock.calls, explain.mock.calls]);
    for (const secret of ["Arun Demo", "Meera Demo", a.ownerId, a.session.id, "correctOption", "answerKey"]) {
      expect(sent).not.toContain(secret);
    }
    const request = analyze.mock.calls[0]![0] as ProfileAnalysisRequest;
    expect(request.answers.some((x) => x.domain === "aptitude")).toBe(false);
  });

  it("discards interpretations that cite answers the student never gave", async () => {
    class Inventing extends MockAIProvider {
      override async analyzeProfile() {
        return { summary: "x", observations: [{ domain: "interest", label: "Law", statement: "Invented.", evidence: [{ questionId: "INT_999", optionId: "A" }] }] };
      }
    }
    const { profile, recommendations } = await completeAssessment(testContainer({ provider: new Inventing() }), PERSONAS.techNoCoding);
    expect(profile.aiInterpretation).toEqual({ source: "none", summary: null, observations: [] });
    expect(recommendations.items.length).toBeGreaterThan(0);
  });
});

describe("application errors", () => {
  it("are recognised even when another bundle's copy of the class threw them", async () => {
    const { isAppError } = await import("@/lib/errors");
    const foreign = Object.assign(new Error("Finish the assessment."), { isAppError: true, code: "NOT_COMPLETE", status: 409 });
    expect(isAppError(foreign)).toBe(true);
    expect(isAppError(new Error("boom"))).toBe(false);
    expect(isAppError("NOT_COMPLETE")).toBe(false);
  });
});
