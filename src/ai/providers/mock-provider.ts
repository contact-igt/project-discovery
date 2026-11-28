import type { CareerExplanationRequest, ProfileAnalysisRequest, RoadmapRequest } from "@/ai/schemas";
import { formatList } from "@/lib/text";
import type { AIProvider } from "./ai-provider";

/**
 * Dummy provider: no network, no API key, no cost. It builds its responses from
 * the request, so different students get different output, and it returns them
 * in the same shapes a live model must return.
 */
export class MockAIProvider implements AIProvider {
  readonly name = "mock";
  readonly simulated = true;

  async analyzeProfile(request: ProfileAnalysisRequest): Promise<unknown> {
    const interests = request.facts.filter((f) => f.domain === "interest").slice(0, 3);
    const traits = request.facts.filter((f) => f.domain === "personality").slice(0, 2);
    const parts: string[] = [];
    if (interests.length > 0) parts.push(`your choices leaned towards ${formatList(interests.map((f) => f.label.toLowerCase()))}`);
    if (traits.length > 0) parts.push(`in school situations you showed ${formatList(traits.map((f) => f.label.toLowerCase()))}`);
    const willing = request.facts.find((f) => f.domain === "learning_willingness");
    if (willing) parts.push(`you said you are open to learning ${willing.label.toLowerCase()}`);
    return {
      summary: parts.length
        ? `As a Class ${request.student.grade} student, ${parts.join("; ")}. Treat these as starting points to test through real activities.`
        : "There is not enough evidence yet to describe a pattern. Trying a few different activities would help.",
      observations: request.facts.slice(0, 8).map((f) => ({
        domain: f.domain,
        label: f.label,
        statement: f.statement,
        evidence: f.evidence,
      })),
    };
  }

  async explainCareers(request: CareerExplanationRequest): Promise<unknown> {
    return {
      explanations: request.careers
        .filter((c) => c.supportingPoints.length > 0)
        .map((c) => ({ careerId: c.careerId, reasons: c.supportingPoints.slice(0, 4) })),
    };
  }

  async generateRoadmap(request: RoadmapRequest): Promise<unknown> {
    return { phases: request.draft };
  }
}
