import { describe, expect, it } from "vitest";
import { CAREERS, getCareer } from "@/content/careers";
import { recommendationSetSchema } from "@/contracts/recommendation";
import { recommendCareers, scoreCareer } from "@/modules/recommendations/engine";
import { completeAssessment, testContainer } from "@tests/fixtures/harness";
import { PERSONAS, type Persona } from "@tests/fixtures/personas";

const run = (persona: Persona) => completeAssessment(testContainer(), persona);
const software = getCareer("software-engineer")!;
const ids = async (persona: Persona) => (await run(persona)).recommendations.items.map((i) => i.careerId);

describe("recommendations", () => {
  it("suggests software engineering to an interested student who has never coded", async () => {
    const { recommendations } = await run(PERSONAS.techNoCoding);
    const match = recommendations.items.find((i) => i.careerId === "software-engineer")!;
    expect(match).toBeDefined();
    expect(match.readiness.level).toBe("starting_out");
    expect(["strong", "promising"]).toContain(match.explorationSuitability);
    expect(match.skillsToDevelop.find((s) => s.skillId === "programming")).toMatchObject({ status: "never_tried", willingness: 95 });
    expect(match.breakdown.find((b) => b.key === "skills")!.score).toBeNull();
  });

  it("gives different students different careers", async () => {
    const expectations: [Persona, string][] = [
      [PERSONAS.creativeDesign, "graphic-designer"],
      [PERSONAS.businessMarketing, "digital-marketer"],
      [PERSONAS.healthcareScience, "doctor"],
      [PERSONAS.practicalEngineering, "mechanical-engineer"],
    ];
    for (const [persona, career] of expectations) expect(await ids(persona)).toContain(career);
    expect(await ids(PERSONAS.skilledButUninterested)).not.toContain("software-engineer");
    const firsts = await Promise.all(
      [PERSONAS.techNoCoding, PERSONAS.creativeDesign, PERSONAS.healthcareScience, PERSONAS.businessMarketing].map(
        async (p) => (await ids(p))[0],
      ),
    );
    expect(new Set(firsts).size).toBe(4);
  });

  it("is influenced strongly by willingness to learn", async () => {
    const keen = (await run(PERSONAS.techNoCoding)).profile;
    const unwilling = (await run({ ...PERSONAS.techNoCoding, answers: { ...PERSONAS.techNoCoding.answers, LRN_001: "D" } })).profile;
    const a = scoreCareer(keen, software, CAREERS).compatibilityIndex!;
    const b = scoreCareer(unwilling, software, CAREERS).compatibilityIndex!;
    expect(a - b).toBeGreaterThanOrEqual(8);
  });

  it("does not turn unknown evidence into a zero", async () => {
    const { profile } = await run(PERSONAS.techNoCoding);
    const result = scoreCareer(profile, software, CAREERS);
    for (const part of result.breakdown) {
      if (part.coverage === 0) expect(part.score).toBeNull();
    }
    const never = scoreCareer(profile, software, CAREERS).breakdown.find((b) => b.key === "skills")!;
    expect(never.score).toBeNull();
  });

  it("is deterministic and returns at most five, ranked", async () => {
    const { profile } = await run(PERSONAS.techNoCoding);
    const now = new Date(0);
    const first = recommendCareers(profile, CAREERS, now);
    expect(recommendCareers(profile, CAREERS, now)).toEqual(first);
    expect(() => recommendationSetSchema.parse(first)).not.toThrow();
    expect(first.items.length).toBeLessThanOrEqual(5);
    const scores = first.items.map((i) => i.compatibilityIndex!);
    expect(scores).toEqual([...scores].sort((x, y) => y - x));
  });

  it("withholds recommendations when evidence is too thin", async () => {
    const { recommendations, profile } = await run(PERSONAS.incomplete);
    expect(recommendations.status).toBe("insufficient_evidence");
    expect(recommendations.items).toEqual([]);
    expect(scoreCareer(profile, getCareer("doctor")!, CAREERS).compatibilityIndex).toBeNull();
  });
});
