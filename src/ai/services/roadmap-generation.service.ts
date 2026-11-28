import type { AIProvider } from "@/ai/providers/ai-provider";
import { CAREER_EXPLORER_SYSTEM_PROMPT, PROMPT_VERSION } from "@/ai/prompts/career-explorer.v1";
import { roadmapResponseSchema, type RoadmapRequest, type RoadmapResponse } from "@/ai/schemas";
import { PHASE_KEYS } from "@/contracts/roadmap";
import type { Logger } from "@/lib/logger";
import { guardedCall, type AIServiceConfig } from "./guarded-call";

export class RoadmapGenerationService {
  constructor(
    private readonly provider: AIProvider,
    private readonly config: AIServiceConfig,
    private readonly logger: Logger,
  ) {}

  get simulated(): boolean {
    return this.provider.simulated;
  }

  /** Throws `AIResponseError` when no valid roadmap can be obtained. */
  generate(sessionId: string, input: Omit<RoadmapRequest, "system" | "promptVersion">): Promise<RoadmapResponse> {
    const request: RoadmapRequest = { ...input, system: CAREER_EXPLORER_SYSTEM_PROMPT, promptVersion: PROMPT_VERSION };
    const approved = new Set(input.approvedResourceIds);
    return guardedCall({
      task: "roadmap",
      sessionId,
      config: this.config,
      logger: this.logger,
      schema: roadmapResponseSchema,
      run: (signal) => this.provider.generateRoadmap(request, { signal }),
      check: (value) =>
        value.phases.every((p, i) => p.key === PHASE_KEYS[i] && p.resourceIds.every((id) => approved.has(id))),
    });
  }
}
