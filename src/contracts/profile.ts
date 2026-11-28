import { z } from "zod";
import {
  CONSTRAINT_IDS,
  INTEREST_IDS,
  LEARNING_DOMAIN_IDS,
  LEARNING_METHOD_IDS,
  PERSONALITY_DIMENSIONS,
  RIASEC_CODES,
  SKILL_IDS,
  STREAM_IDS,
  STUDY_TIME_IDS,
  SUBJECT_IDS,
  TRAIT_IDS,
  VALUE_IDS,
} from "@/content/competencies/vocabulary";
import { enjoymentSchema, exposureSchema, optionIdSchema, proficiencySchema, questionDomainSchema } from "./question";
import { studentContextSchema } from "./student";

/** Where a statement comes from. */
export const basisSchema = z.enum(["observed", "self_reported", "ai_interpretation"]);
export type Basis = z.infer<typeof basisSchema>;

export const evidenceSchema = z.strictObject({
  questionId: z.string(),
  optionId: optionIdSchema.nullable(),
  domain: questionDomainSchema,
  dimension: z.string(),
  question: z.string(),
  answer: z.string(),
  basis: basisSchema,
});
export type Evidence = z.infer<typeof evidenceSchema>;

const percent = z.number().min(0).max(100);
const evidenceList = z.array(evidenceSchema);

export const personalityObservationSchema = z.strictObject({
  trait: z.enum(TRAIT_IDS),
  label: z.string(),
  dimension: z.enum(PERSONALITY_DIMENSIONS),
  description: z.string(),
  evidence: evidenceList.min(1),
  /** 0..1, based on how much consistent evidence exists. Not a statistical confidence. */
  confidence: z.number().min(0).max(1),
  needsValidation: z.boolean(),
  basis: basisSchema,
});
export type PersonalityObservation = z.infer<typeof personalityObservationSchema>;

export const insightSchema = z.strictObject({
  id: z.string(),
  label: z.string(),
  description: z.string(),
  evidence: evidenceList,
  basis: basisSchema,
});
export type Insight = z.infer<typeof insightSchema>;

export const personalitySectionSchema = z.strictObject({
  summary: z.string(),
  observations: z.array(personalityObservationSchema),
  strengths: z.array(insightSchema),
  developmentAreas: z.array(insightSchema),
});

export const interestStrengthSchema = z.strictObject({
  /** null when the area was never offered in an answered question. */
  strength: percent.nullable(),
  evidenceCount: z.number().int().min(0),
  opportunities: z.number().int().min(0),
  evidence: evidenceList,
});

export const domainInterestSchema = interestStrengthSchema.extend({
  interestId: z.enum(INTEREST_IDS),
  label: z.string(),
  category: z.enum(RIASEC_CODES),
  needsValidation: z.boolean(),
});
export type DomainInterest = z.infer<typeof domainInterestSchema>;

export const interestSectionSchema = z.strictObject({
  riasec: z.record(z.enum(RIASEC_CODES), interestStrengthSchema),
  domainInterests: z.array(domainInterestSchema),
  dominantInterests: z.array(z.enum(INTEREST_IDS)),
  unexploredInterests: z.array(z.enum(INTEREST_IDS)),
});

export const skillRelationshipSchema = z.enum([
  "HAS_AND_ENJOYS",
  "HAS_NOT_ENJOYS",
  "HAS_UNKNOWN_ENJOYMENT",
  "WANTS_TO_LEARN",
  "NOT_EXPOSED",
  "NOT_PURSUING",
  "UNDETERMINED",
]);
export type SkillRelationship = z.infer<typeof skillRelationshipSchema>;

export const validationStatusSchema = z.enum(["NOT_ASSESSED", "SELF_REPORTED", "PARTIALLY_CHECKED", "CHECKED"]);

export const skillRecordSchema = z.strictObject({
  skillId: z.enum(SKILL_IDS),
  label: z.string(),
  category: z.enum(["technical", "non_technical"]),
  exposure: exposureSchema,
  selfReportedProficiency: proficiencySchema.exclude(["NOT_ASSESSED"]).nullable(),
  demonstratedProficiency: proficiencySchema.exclude(["NOT_ASSESSED"]).nullable(),
  /** Best available level: demonstrated, else self-reported, else NOT_ASSESSED. */
  proficiency: proficiencySchema,
  checkResults: z.strictObject({ correct: z.number().int(), answered: z.number().int() }),
  enjoyment: enjoymentSchema.nullable(),
  /** Provisional response index 0..100, not a prediction of learning potential. */
  learningWillingness: percent.nullable(),
  relationship: skillRelationshipSchema,
  evidenceQuestionIds: z.array(z.string()),
  evidence: evidenceList,
  coverage: percent,
  validationStatus: validationStatusSchema,
});
export type SkillRecord = z.infer<typeof skillRecordSchema>;

export const skillSectionSchema = z.strictObject({
  technicalSkills: z.array(skillRecordSchema),
  nonTechnicalSkills: z.array(skillRecordSchema),
  demonstratedSkills: z.array(z.enum(SKILL_IDS)),
  unknownSkills: z.array(z.enum(SKILL_IDS)),
});

export const aptitudeResultSchema = z.strictObject({
  score: percent,
  band: z.enum(["emerging", "developing", "strong"]),
  correct: z.number().int().min(0),
  answered: z.number().int().min(1),
  evidenceQuestionIds: z.array(z.string()),
});
export type AptitudeResult = z.infer<typeof aptitudeResultSchema>;

export const aptitudeSectionSchema = z.strictObject({
  logical: aptitudeResultSchema.nullable(),
  numerical: aptitudeResultSchema.nullable(),
  verbal: aptitudeResultSchema.nullable(),
  spatial: aptitudeResultSchema.nullable(),
  analytical: aptitudeResultSchema.nullable(),
  pattern: aptitudeResultSchema.nullable(),
  attention: aptitudeResultSchema.nullable(),
});
export type AptitudeSection = z.infer<typeof aptitudeSectionSchema>;

export const willingnessDomainSchema = z.strictObject({
  domain: z.enum(LEARNING_DOMAIN_IDS),
  label: z.string(),
  willingness: percent,
  evidenceCount: z.number().int().min(1),
  evidence: evidenceList,
});

export const learningSectionSchema = z.strictObject({
  domains: z.array(willingnessDomainSchema),
  preferredLearningMethods: z.array(
    z.strictObject({ method: z.enum(LEARNING_METHOD_IDS), label: z.string(), evidence: evidenceList }),
  ),
  learningConstraints: z.array(
    z.strictObject({ constraint: z.enum(CONSTRAINT_IDS), label: z.string(), evidence: evidenceList }),
  ),
  practiceWillingness: percent.nullable(),
  studyTime: z.enum(STUDY_TIME_IDS).nullable(),
});

export const academicSectionSchema = z.strictObject({
  preferredSubjects: z.array(z.enum(SUBJECT_IDS)),
  challengingSubjects: z.array(z.enum(SUBJECT_IDS)),
  currentStream: z.enum(STREAM_IDS).nullable(),
  learningStyle: z.enum(["practical", "theoretical", "balanced"]).nullable(),
  careerInterests: z.array(z.string()),
  evidence: evidenceList,
});

export const careerValueSchema = z.strictObject({
  valueId: z.enum(VALUE_IDS),
  label: z.string(),
  strength: percent,
  evidenceCount: z.number().int().min(0),
  opportunities: z.number().int().min(1),
  evidence: evidenceList,
});

export const contradictionSchema = z.strictObject({
  id: z.string(),
  description: z.string(),
  evidence: evidenceList,
  resolved: z.boolean(),
  basis: basisSchema,
});
export type Contradiction = z.infer<typeof contradictionSchema>;

export const coverageSchema = z.strictObject({
  personality: percent,
  interests: percent,
  skills: percent,
  aptitude: percent,
  learningWillingness: percent,
  academics: percent,
  careerValues: percent,
});
export type Coverage = z.infer<typeof coverageSchema>;

export const aiInterpretationSchema = z.strictObject({
  source: z.enum(["mock", "none"]),
  summary: z.string().nullable(),
  observations: z.array(insightSchema),
});
export type AiInterpretation = z.infer<typeof aiInterpretationSchema>;

export const unifiedStudentProfileSchema = z.strictObject({
  version: z.string(),
  generatedAt: z.string(),
  studentContext: studentContextSchema,
  personality: personalitySectionSchema,
  interests: interestSectionSchema,
  skills: skillSectionSchema,
  aptitude: aptitudeSectionSchema,
  learningWillingness: learningSectionSchema,
  academics: academicSectionSchema,
  careerValues: z.array(careerValueSchema),
  contradictions: z.array(contradictionSchema),
  coverage: coverageSchema,
  limitations: z.array(z.string()),
  aiInterpretation: aiInterpretationSchema,
  answeredCount: z.number().int().min(0),
  skippedCount: z.number().int().min(0),
});
export type UnifiedStudentProfile = z.infer<typeof unifiedStudentProfileSchema>;
