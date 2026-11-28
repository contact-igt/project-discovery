import { z } from "zod";
import {
  APTITUDE_COMPETENCIES,
  INTEREST_IDS,
  LEARNING_DOMAIN_IDS,
  SKILL_IDS,
  STREAM_IDS,
  SUBJECT_IDS,
  TRAIT_IDS,
  VALUE_IDS,
} from "@/content/competencies/vocabulary";

/** Relative importance, 0..1. */
const importance = z.number().gt(0).max(1);

export const CAREER_INDUSTRIES = ["Technology", "Engineering", "Creative", "Business", "Healthcare", "Other"] as const;

export const resourceSchema = z.strictObject({
  id: z.string(),
  title: z.string(),
  url: z.url().startsWith("https://"),
  provider: z.string(),
  /** ISO date the link was last confirmed reachable, or null. Content is not independently reviewed. */
  linkCheckedOn: z.string().nullable(),
});
export type LearningResource = z.infer<typeof resourceSchema>;

export const roadmapTemplateSchema = z.strictObject({
  explorationActivities: z.array(z.string()).min(2),
  foundationSkills: z.array(z.string()).min(2),
  foundationProjects: z.array(z.string()).min(2),
  professionalSkills: z.array(z.string()).min(2),
  professionalProjects: z.array(z.string()).min(1),
  entrySteps: z.array(z.string()).min(2),
  alternativePathways: z.array(z.string()).min(1),
});
export type RoadmapTemplate = z.infer<typeof roadmapTemplateSchema>;

export const careerProfileSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string(),
  industry: z.enum(CAREER_INDUSTRIES),
  description: z.string(),
  responsibilities: z.array(z.string()).min(3),
  personalityPreferences: z.array(z.enum(TRAIT_IDS)).min(3),
  interests: z.partialRecord(z.enum(INTEREST_IDS), importance),
  aptitudes: z.partialRecord(z.enum(APTITUDE_COMPETENCIES), importance),
  technicalSkills: z.partialRecord(z.enum(SKILL_IDS), importance),
  nonTechnicalSkills: z.partialRecord(z.enum(SKILL_IDS), importance),
  learnableSkills: z.array(z.string()).min(2),
  learningDomains: z.partialRecord(z.enum(LEARNING_DOMAIN_IDS), importance),
  academicSubjects: z.array(z.enum(SUBJECT_IDS)).min(1),
  suitableStreams: z.array(z.enum(STREAM_IDS)).min(1),
  values: z.array(z.enum(VALUE_IDS)).min(2),
  educationPathways: z.array(z.string()).min(1),
  beginnerActivities: z.array(z.string()).min(2),
  relatedCareers: z.array(z.string()).min(1),
  roadmapTemplate: roadmapTemplateSchema,
  resourceIds: z.array(z.string()),
  /** Official places a reviewer should check. "suggested_for_review" means nothing has been verified against it yet. */
  sourceReferences: z.array(
    z.strictObject({ title: z.string(), url: z.url(), status: z.enum(["suggested_for_review", "reviewed"]) }),
  ),
  verificationStatus: z.enum(["provisional", "reviewed"]),
});
export type CareerProfile = z.infer<typeof careerProfileSchema>;
