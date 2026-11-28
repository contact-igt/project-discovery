import { describe, expect, it } from "vitest";
import { CAREERS } from "@/content/careers";
import { RESOURCE_BY_ID } from "@/content/careers/resources";
import { getFirstSet } from "@/content/questionnaires/first-set";
import { SCORE_WEIGHTS } from "@/content/scoring/config";
import { careerProfileSchema } from "@/contracts/career";
import { questionDefinitionSchema, questionSchema, toPublicQuestion, QUESTION_DOMAINS } from "@/contracts/question";
import { studentContextSchema } from "@/contracts/student";
import { PERSONAS } from "@tests/fixtures/personas";

describe("first question set", () => {
  const set = getFirstSet();

  it("has 16 unique, valid questions covering every domain", () => {
    expect(set).toHaveLength(16);
    expect(new Set(set.map((q) => q.id)).size).toBe(16);
    expect(new Set(set.map((q) => q.question)).size).toBe(16);
    for (const question of set) expect(() => questionDefinitionSchema.parse(question)).not.toThrow();
    expect(new Set(set.map((q) => q.domain))).toEqual(new Set(QUESTION_DOMAINS));
  });

  it("offers four options A-D, and a never-tried option for exposure questions", () => {
    for (const q of set) expect(q.options.map((o) => o.id)).toEqual(["A", "B", "C", "D"]);
    for (const q of set.filter((q) => q.type === "exposure")) {
      expect(q.options.some((o) => /never/i.test(o.label))).toBe(true);
    }
  });

  it("has enough objective items for at least two aptitude areas", () => {
    const counts = new Map<string, number>();
    for (const q of set.filter((q) => q.domain === "aptitude")) counts.set(q.dimension, (counts.get(q.dimension) ?? 0) + 1);
    expect([...counts.values()].filter((n) => n >= 2).length).toBeGreaterThanOrEqual(2);
  });

  it("removes signals and answer keys from the public shape", () => {
    for (const question of set) {
      const safe = toPublicQuestion(question);
      expect(() => questionSchema.parse(safe)).not.toThrow();
      expect(JSON.stringify(safe)).not.toMatch(/signals|answerKey|correctOption|explanation/);
    }
  });

  it("rejects malformed questions", () => {
    const base = set[0]!;
    expect(questionDefinitionSchema.safeParse({ ...base, options: base.options.slice(0, 3) }).success).toBe(false);
    expect(questionDefinitionSchema.safeParse({ ...base, type: "objective" }).success).toBe(false);
    expect(questionDefinitionSchema.safeParse({ ...base, domain: "aptitude" }).success).toBe(false);
  });
});

describe("career knowledge base", () => {
  it("has at least 25 valid, provisional careers with unique ids", () => {
    expect(CAREERS.length).toBeGreaterThanOrEqual(25);
    expect(new Set(CAREERS.map((c) => c.id)).size).toBe(CAREERS.length);
    for (const career of CAREERS) {
      expect(() => careerProfileSchema.parse(career)).not.toThrow();
      expect(career.verificationStatus).toBe("provisional");
    }
  });

  it("only refers to careers and resources that exist", () => {
    const ids = new Set(CAREERS.map((c) => c.id));
    for (const career of CAREERS) {
      for (const related of career.relatedCareers) expect(ids, `${career.id} -> ${related}`).toContain(related);
      for (const resource of career.resourceIds) expect(RESOURCE_BY_ID.has(resource), resource).toBe(true);
    }
  });

  it("uses weights that total 100%", () => {
    expect(Object.values(SCORE_WEIGHTS).reduce((a, b) => a + b, 0)).toBeCloseTo(1);
  });
});

describe("student context", () => {
  const valid = PERSONAS.undecided.context;
  it("accepts synthetic personas", () => {
    for (const p of Object.values(PERSONAS)) expect(studentContextSchema.safeParse(p.context).success).toBe(true);
  });
  it("rejects contact details, stray streams and contradictory interests", () => {
    expect(studentContextSchema.safeParse({ ...valid, demoName: "a@b.com" }).success).toBe(false);
    expect(studentContextSchema.safeParse({ ...valid, demoName: "98765 43210" }).success).toBe(false);
    expect(studentContextSchema.safeParse({ ...valid, stream: "commerce" }).success).toBe(false);
    expect(studentContextSchema.safeParse({ ...valid, careerInterests: ["doctor"] }).success).toBe(false);
    expect(studentContextSchema.safeParse({ ...valid, phone: "x" }).success).toBe(false);
  });
});
