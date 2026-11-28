import type { QuestionDomain } from "@/contracts/question";

export const DOMAIN_LABELS: Record<QuestionDomain, string> = {
  personality: "Working preferences",
  interest: "Interests",
  skill: "Skills",
  aptitude: "Reasoning",
  learning_willingness: "Willingness to learn",
  academics: "Studies",
  career_values: "Career values",
};
