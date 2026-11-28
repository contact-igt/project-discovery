import { describe, expect, it } from "vitest";
import { MockAIProvider } from "@/ai/providers/mock-provider";
import { RESOURCES } from "@/content/careers/resources";
import { roadmapSchema } from "@/contracts/roadmap";
import { completeAssessment, testContainer } from "@tests/fixtures/harness";
import { PERSONAS, type Persona } from "@tests/fixtures/personas";

async function roadmapFor(persona: Persona, careerId = "software-engineer", container = testContainer()) {
  const { ownerId, session } = await completeAssessment(container, persona);
  return { container, ownerId, session, roadmap: await container.roadmaps.generate(ownerId, session.id, careerId) };
}

describe("roadmaps", () => {
  it("has six valid phases and only approved links", async () => {
    const { roadmap } = await roadmapFor(PERSONAS.techNoCoding);
    expect(() => roadmapSchema.parse(roadmap)).not.toThrow();
    expect(roadmap.phases).toHaveLength(6);
    expect(roadmap.source).toBe("template");
    const approved = new Set(RESOURCES.map((r) => r.url));
    for (const r of roadmap.phases.flatMap((p) => p.resources)) expect(approved).toContain(r.url);
  });

  it("personalises by skills, willingness and class", async () => {
    const beginner = (await roadmapFor(PERSONAS.techNoCoding)).roadmap;
    const experienced = (await roadmapFor(PERSONAS.skilledButUninterested)).roadmap;
    expect(beginner.startingPoint.summary).toMatch(/Programming is new to you, and you are keen/);
    expect(experienced.startingPoint.summary).toMatch(/already have experience in programming/);
    expect(beginner.phases[1]!.skills.join(" ")).toMatch(/from the very basics/);
    expect(experienced.phases[1]!.skills.join(" ")).toMatch(/Stretch your existing programming/);
    expect(beginner.phases[2]!.activities.join(" ")).toMatch(/Class 11 stream/);
    expect(experienced.phases[2]!.activities.join(" ")).toMatch(/may not lead directly/);
  });

  it("falls back to the template when the provider returns an invalid roadmap", async () => {
    class Broken extends MockAIProvider {
      override async generateRoadmap() {
        return { phases: [{ key: "explore" }] };
      }
    }
    const { roadmap } = await roadmapFor(PERSONAS.techNoCoding, "software-engineer", testContainer({ provider: new Broken() }));
    expect(roadmap.source).toBe("fallback");
    expect(roadmap.phases).toHaveLength(6);
  });

  it("works for every career, including ones outside the recommendations", async () => {
    const { container, ownerId, session } = await roadmapFor(PERSONAS.incomplete, "doctor");
    const { CAREERS } = await import("@/content/careers");
    for (const career of CAREERS) {
      await expect(container.roadmaps.generate(ownerId, session.id, career.id)).resolves.toMatchObject({ careerId: career.id });
    }
  });
});
