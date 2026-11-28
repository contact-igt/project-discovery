import { describe, expect, it } from "vitest";
import { getFirstSet } from "@/content/questionnaires/first-set";
import { unifiedStudentProfileSchema } from "@/contracts/profile";
import type { AnswerRecord } from "@/contracts/question";
import { buildProfile } from "@/modules/career-explorer/profile-builder";
import { scoreCompetency } from "@/modules/aptitude/explorer";
import { commitBatch, createSession, currentBatch } from "@/modules/sessions/operations";
import { answersFor, PERSONAS, type Persona } from "@tests/fixtures/personas";

const NOW = new Date("2026-11-28T00:00:00Z");

function records(persona: Persona): AnswerRecord[] {
  const session = createSession({ ownerId: "o", context: persona.context, now: NOW, ttlMs: 1000 });
  return commitBatch(session, { batchId: currentBatch(session).id, revision: 0, answers: answersFor(persona) }, NOW, 1000)
    .session.answers;
}
const profileOf = (persona: Persona) => buildProfile({ context: persona.context, answers: records(persona), now: NOW });
const skill = (persona: Persona, id: string) => {
  const { skills } = profileOf(persona);
  return [...skills.technicalSkills, ...skills.nonTechnicalSkills].find((s) => s.skillId === id)!;
};
const withAnswers = (persona: Persona, answers: Persona["answers"]): Persona => ({ ...persona, answers: { ...persona.answers, ...answers } });

describe("unified profile", () => {
  it("matches the contract for every synthetic student", () => {
    for (const persona of Object.values(PERSONAS)) {
      expect(() => unifiedStudentProfileSchema.parse(profileOf(persona))).not.toThrow();
    }
  });

  it("differs when answers differ", () => {
    const tech = profileOf(PERSONAS.techNoCoding);
    const care = profileOf(PERSONAS.healthcareScience);
    expect(tech.interests.dominantInterests).toContain("programming");
    expect(care.interests.dominantInterests).toContain("healthcare");
    expect(care.interests.dominantInterests).not.toContain("programming");
    expect(tech.personality.summary).not.toEqual(care.personality.summary);
  });

  it("stores question-level evidence that matches the chosen answers", () => {
    const answers = records(PERSONAS.techNoCoding);
    const profile = profileOf(PERSONAS.techNoCoding);
    const cited = [
      ...profile.personality.observations.flatMap((o) => o.evidence),
      ...profile.interests.domainInterests.flatMap((i) => i.evidence),
      ...profile.learningWillingness.domains.flatMap((d) => d.evidence),
      ...profile.careerValues.flatMap((v) => v.evidence),
    ];
    expect(cited.length).toBeGreaterThan(0);
    for (const e of cited) {
      expect(answers.find((a) => a.question.id === e.questionId)?.selectedOption?.id).toBe(e.optionId);
    }
  });

  it("never treats a never-tried skill as low ability", () => {
    const programming = skill(PERSONAS.techNoCoding, "programming");
    expect(programming).toMatchObject({
      exposure: "NEVER_TRIED",
      selfReportedProficiency: null,
      demonstratedProficiency: null,
      proficiency: "NOT_ASSESSED",
      learningWillingness: 95,
      relationship: "WANTS_TO_LEARN",
    });
  });

  it("keeps interest and skill evidence independent", () => {
    // Same interests, different coding experience.
    const experienced = withAnswers(PERSONAS.techNoCoding, { SKL_001: "D" });
    expect(profileOf(experienced).interests).toEqual(profileOf(PERSONAS.techNoCoding).interests);
    expect(skill(experienced, "programming").exposure).toBe("PROJECT_EXPERIENCE");
    // Same skill, no technology interest.
    const profile = profileOf(PERSONAS.skilledButUninterested);
    expect(skill(PERSONAS.skilledButUninterested, "programming").exposure).toBe("PROJECT_EXPERIENCE");
    expect(profile.interests.dominantInterests).not.toContain("programming");
    // Interest alone never creates proficiency.
    expect(skill(PERSONAS.techNoCoding, "electronics").proficiency).toBe("NOT_ASSESSED");
  });

  it("distinguishes never tried from not wishing to learn", () => {
    expect(skill(withAnswers(PERSONAS.techNoCoding, { LRN_001: "D" }), "programming").relationship).toBe("NOT_PURSUING");
    expect(skill(withAnswers(PERSONAS.techNoCoding, { LRN_001: null }), "programming").relationship).toBe("NOT_EXPOSED");
  });

  it("marks unexplored areas as unknown", () => {
    const profile = profileOf(PERSONAS.incomplete);
    expect(profile.aptitude.numerical).toBeNull();
    expect(profile.aptitude.verbal).toBeNull();
    expect(profile.personality.observations).toEqual([]);
    expect(profile.interests.unexploredInterests.length).toBeGreaterThan(5);
    expect(profile.interests.domainInterests.find((i) => i.interestId === "healthcare")!.strength).toBeNull();
    expect(profile.coverage.personality).toBe(0);
    expect(profile.limitations.join(" ")).toMatch(/skipped/);
  });

  it("surfaces conflicting evidence without judging it", () => {
    const conflicting = withAnswers(PERSONAS.techNoCoding, { LRN_001: "D", LRN_003: "A" });
    expect(profileOf(conflicting).contradictions.length).toBeGreaterThan(0);
  });
});

describe("aptitude scoring", () => {
  const objective = getFirstSet().filter((q) => q.dimension === "logical");
  const record = (index: number, correct: boolean): AnswerRecord => {
    const question = objective[index]!;
    const option = question.options.find((o) => (o.id === question.answerKey!.correctOption) === correct)!;
    return { iteration: 0, batchId: "b", question, selectedOption: option, skipped: false, answeredAt: NOW.toISOString() };
  };

  it("scores only real right and wrong answers", () => {
    expect(scoreCompetency([record(0, true), record(1, true)], 2)).toMatchObject({ score: 100, correct: 2, band: "strong" });
    expect(scoreCompetency([record(0, false), record(1, false)], 2)).toMatchObject({ score: 0, correct: 0 });
    // The harder item carries more weight.
    expect(scoreCompetency([record(0, true), record(1, false)], 2)!.score).toBe(44);
    expect(scoreCompetency([record(0, false), record(1, true)], 2)!.score).toBe(56);
  });

  it("reports too few answers as insufficient", () => {
    expect(scoreCompetency([record(0, true)], 2)).toBeNull();
    expect(profileOf(withAnswers(PERSONAS.techNoCoding, { LOG_002: null })).aptitude.logical).toBeNull();
  });

  it("does not infer aptitude from personality or interests", () => {
    const noAptitude = withAnswers(PERSONAS.techNoCoding, { LOG_001: null, LOG_002: null, NUM_001: null, NUM_002: null });
    expect(Object.values(profileOf(noAptitude).aptitude).every((v) => v === null)).toBe(true);
  });
});
