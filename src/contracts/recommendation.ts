import { z } from "zod";
import { CAREER_INDUSTRIES } from "./career";

export const SCORE_COMPONENTS = [
  "interest",
  "aptitude",
  "willingness",
  "personality",
  "skills",
  "academics",
  "values",
] as const;
export const scoreComponentKeySchema = z.enum(SCORE_COMPONENTS);
export type ScoreComponentKey = z.infer<typeof scoreComponentKeySchema>;

const percent = z.number().min(0).max(100);

export const scoreComponentSchema = z.strictObject({
  key: scoreComponentKeySchema,
  label: z.string(),
  weight: z.number().min(0).max(1),
  /** null when there is not enough evidence. Never replaced with zero. */
  score: percent.nullable(),
  coverage: percent,
  explanation: z.string(),
});
export type ScoreComponent = z.infer<typeof scoreComponentSchema>;

export const recommendationSchema = z.strictObject({
  careerId: z.string(),
  careerName: z.string(),
  industry: z.enum(CAREER_INDUSTRIES),
  /** Compatibility with exploration evidence. NOT a probability of success. */
  compatibilityIndex: percent.nullable(),
  evidenceCoverage: percent,
  confidence: z.enum(["good", "moderate", "limited"]),
  breakdown: z.array(scoreComponentSchema),
  matchingInterests: z.array(z.string()),
  relevantAbilities: z.array(z.string()),
  existingSkills: z.array(z.string()),
  skillsToDevelop: z.array(
    z.strictObject({
      skillId: z.string(),
      label: z.string(),
      status: z.enum(["never_tried", "building", "not_yet_assessed"]),
      willingness: percent.nullable(),
    }),
  ),
  learningWillingness: z.array(z.strictObject({ domain: z.string(), label: z.string(), willingness: percent })),
  reasons: z.array(z.string()),
  alternatives: z.array(z.strictObject({ careerId: z.string(), careerName: z.string() })),
  limitations: z.array(z.string()),
  readiness: z.strictObject({
    level: z.enum(["not_enough_evidence", "starting_out", "building", "well_placed"]),
    index: percent.nullable(),
    explanation: z.string(),
  }),
  explorationSuitability: z.enum(["strong", "promising", "worth_a_look", "insufficient"]),
  developmentOpportunities: z.array(z.string()),
  explanationSource: z.enum(["rules", "ai"]),
});
export type Recommendation = z.infer<typeof recommendationSchema>;

export const recommendationSetSchema = z.strictObject({
  status: z.enum(["ok", "insufficient_evidence"]),
  items: z.array(recommendationSchema),
  consideredCount: z.number().int(),
  generatedAt: z.string(),
  scoringVersion: z.string(),
  notes: z.array(z.string()),
});
export type RecommendationSet = z.infer<typeof recommendationSetSchema>;
