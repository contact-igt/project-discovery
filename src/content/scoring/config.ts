import type { ScoreComponentKey } from "@/contracts/recommendation";

/** Bump when weights or thresholds change, so stored results can be traced. */
export const SCORING_VERSION = "2026.11-provisional-1";

export const ASSESSMENT_RULES = {
  /** Answered questions per domain that count as 100% coverage. */
  target: { interest: 7, personality: 6, skill: 6, learning_willingness: 5, career_values: 2, academics: 2 },
  /** An aptitude score is shown only with at least this many answered items in that competency. */
  minItemsPerAptitude: 2,
};

/** Provisional recommendation weights. Must total 1. */
export const SCORE_WEIGHTS: Record<ScoreComponentKey, number> = {
  interest: 0.3,
  aptitude: 0.2,
  willingness: 0.2,
  personality: 0.15,
  skills: 0.05,
  academics: 0.05,
  values: 0.05,
};

export const SCORE_LABELS: Record<ScoreComponentKey, string> = {
  interest: "Interests",
  aptitude: "Aptitude",
  willingness: "Willingness to learn",
  personality: "Working preferences",
  skills: "Existing skills",
  academics: "Academic preferences",
  values: "Career values",
};

export const RECOMMENDATION_RULES = {
  topCount: 5,
  /** No index is shown below this overall evidence coverage (0..1). */
  minOverallCoverage: 0.4,
  /** No index is shown unless this much of the career's interest profile was explored. */
  minInterestCoverage: 0.3,
  /** Components below this coverage are treated as unknown. */
  minComponentCoverage: 0.15,
  /** At or above this coverage a component's score is used as is; below it, it is pulled toward neutral. */
  fullTrustCoverage: 0.6,
  neutralScore: 0.5,
  confidence: { good: 0.72, moderate: 0.55 },
  suitability: { strong: 72, promising: 60 },
};
