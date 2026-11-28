import type { CareerExplanationRequest, ProfileAnalysisRequest, RoadmapRequest } from "@/ai/schemas";

export interface AIRequestOptions {
  signal: AbortSignal;
}

/**
 * The only boundary between the application and a language model. Responses are
 * typed `unknown` on purpose: services validate every one before using it.
 * To add a live provider, implement this interface and select it in
 * `lib/server/container.ts`.
 */
export interface AIProvider {
  readonly name: string;
  /** True when no real model is called, so output must not be presented as AI-written. */
  readonly simulated: boolean;
  analyzeProfile(request: ProfileAnalysisRequest, options: AIRequestOptions): Promise<unknown>;
  explainCareers(request: CareerExplanationRequest, options: AIRequestOptions): Promise<unknown>;
  generateRoadmap(request: RoadmapRequest, options: AIRequestOptions): Promise<unknown>;
}
