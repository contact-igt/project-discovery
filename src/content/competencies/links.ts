import type { InterestId, LearningDomainId } from "./vocabulary";

/** The learning area most closely linked to each interest (first entry is the main one). */
export const INTEREST_LEARNING: Record<InterestId, LearningDomainId[]> = {
  technology: ["technology", "programming"],
  programming: ["programming"],
  artificial_intelligence: ["programming", "mathematics"],
  data: ["mathematics", "programming"],
  electronics: ["engineering", "practical"],
  robotics: ["engineering", "programming"],
  engineering: ["engineering", "mathematics"],
  science: ["science"],
  mathematics: ["mathematics"],
  healthcare: ["science", "communication"],
  research: ["research"],
  business: ["business"],
  entrepreneurship: ["business", "finance"],
  marketing: ["marketing", "communication"],
  finance: ["finance", "mathematics"],
  creative_design: ["design", "creative"],
  media: ["creative", "design"],
  writing: ["communication"],
  architecture: ["design", "engineering"],
  law: ["communication", "research"],
  teaching: ["communication"],
  social_service: ["communication"],
  practical_vocational: ["practical", "engineering"],
};
