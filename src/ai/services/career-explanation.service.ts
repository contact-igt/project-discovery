import type { AIProvider } from "@/ai/providers/ai-provider";
import { CAREER_EXPLORER_SYSTEM_PROMPT, PROMPT_VERSION } from "@/ai/prompts/career-explorer.v1";
import { careerExplanationResponseSchema } from "@/ai/schemas";
import type { Recommendation, RecommendationSet } from "@/contracts/recommendation";
import type { StudentContext } from "@/contracts/student";
import type { Logger } from "@/lib/logger";
import { guardedCall, type AIServiceConfig } from "./guarded-call";
import { anonymise } from "./student";

/** Rewords reasons. It cannot change which careers appear or any score. */
export class CareerExplanationService {
  constructor(
    private readonly provider: AIProvider,
    private readonly config: AIServiceConfig,
    private readonly logger: Logger,
  ) {}

  async explain(sessionId: string, context: StudentContext, set: RecommendationSet): Promise<RecommendationSet> {
    if (set.items.length === 0) return set;
    const ids = new Set(set.items.map((i) => i.careerId));
    const request = {
      system: CAREER_EXPLORER_SYSTEM_PROMPT,
      promptVersion: PROMPT_VERSION,
      student: anonymise(context),
      careers: set.items.map((i: Recommendation) => ({
        careerId: i.careerId,
        name: i.careerName,
        supportingPoints: i.reasons,
        openPoints: i.limitations,
      })),
    };
    const response = await guardedCall({
      task: "career_explanations",
      sessionId,
      config: this.config,
      logger: this.logger,
      schema: careerExplanationResponseSchema,
      run: (signal) => this.provider.explainCareers(request, { signal }),
      check: (value) => value.explanations.every((e) => ids.has(e.careerId)),
    });
    if (this.provider.simulated) return set;
    const reasons = new Map(response.explanations.map((e) => [e.careerId, e.reasons]));
    return {
      ...set,
      items: set.items.map((item) => {
        const rewritten = reasons.get(item.careerId);
        return rewritten ? { ...item, reasons: rewritten, explanationSource: "ai" as const } : item;
      }),
    };
  }
}
