import { z } from "zod";
import {
  APTITUDE_COMPETENCIES,
  CONSTRAINT_IDS,
  INTEREST_IDS,
  LEARNING_DOMAIN_IDS,
  LEARNING_METHOD_IDS,
  PERSONALITY_DIMENSIONS,
  RIASEC_CODES,
  SKILL_IDS,
  STUDY_TIME_IDS,
  SUBJECT_IDS,
  TRAIT_IDS,
  VALUE_IDS,
} from "@/content/competencies/vocabulary";

export const QUESTION_DOMAINS = [
  "personality",
  "interest",
  "skill",
  "aptitude",
  "learning_willingness",
  "academics",
  "career_values",
] as const;
export const questionDomainSchema = z.enum(QUESTION_DOMAINS);
export type QuestionDomain = z.infer<typeof questionDomainSchema>;

export const QUESTION_TYPES = ["preference", "scenario", "self_report", "exposure", "objective"] as const;
export const questionTypeSchema = z.enum(QUESTION_TYPES);
export type QuestionType = z.infer<typeof questionTypeSchema>;

/** "adaptive_ai" is reserved for follow-up questions, which are not generated yet. */
export const QUESTION_SOURCES = ["approved_bank", "adaptive_ai"] as const;
export const questionSourceSchema = z.enum(QUESTION_SOURCES);
export type QuestionSource = z.infer<typeof questionSourceSchema>;

export const OPTION_IDS = ["A", "B", "C", "D"] as const;
export const optionIdSchema = z.enum(OPTION_IDS);
export type OptionId = z.infer<typeof optionIdSchema>;

export const questionOptionSchema = z.strictObject({
  id: optionIdSchema,
  label: z.string().trim().min(1).max(200),
});
export type QuestionOption = z.infer<typeof questionOptionSchema>;

export const optionListSchema = z
  .array(questionOptionSchema)
  .length(4)
  .refine((options) => options.every((o, i) => o.id === OPTION_IDS[i]), "Options must be A, B, C and D in order")
  .refine(
    (options) => new Set(options.map((o) => o.label.toLowerCase())).size === options.length,
    "Option labels must be distinct",
  );

/** The browser-safe question. It deliberately has no scoring information. */
export const questionSchema = z.strictObject({
  id: z.string().min(1).max(64),
  domain: questionDomainSchema,
  dimension: z.string().min(1).max(64),
  type: questionTypeSchema,
  question: z.string().trim().min(8).max(600),
  options: optionListSchema,
  source: questionSourceSchema,
  required: z.boolean(),
  version: z.number().int().positive(),
});
export type Question = z.infer<typeof questionSchema>;

export const EXPOSURE_LEVELS = [
  "NEVER_TRIED",
  "LIMITED_EXPOSURE",
  "REGULAR_EXPOSURE",
  "PROJECT_EXPERIENCE",
  "UNKNOWN",
] as const;
export const exposureSchema = z.enum(EXPOSURE_LEVELS);
export type Exposure = z.infer<typeof exposureSchema>;

export const PROFICIENCY_LEVELS = ["NOT_ASSESSED", "BEGINNER", "DEVELOPING", "INTERMEDIATE", "ADVANCED"] as const;
export const proficiencySchema = z.enum(PROFICIENCY_LEVELS);
export type Proficiency = z.infer<typeof proficiencySchema>;

export const enjoymentSchema = z.enum(["ENJOYS", "NEUTRAL", "DOES_NOT_ENJOY", "UNSURE"]);
export type Enjoyment = z.infer<typeof enjoymentSchema>;

const percent = z.number().min(0).max(100);

/** What a selected option tells the engine. Server-side only. */
export const signalSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("interest"), id: z.enum(INTEREST_IDS), rating: percent.optional() }),
  z.strictObject({ kind: z.literal("riasec"), code: z.enum(RIASEC_CODES) }),
  z.strictObject({ kind: z.literal("trait"), trait: z.enum(TRAIT_IDS) }),
  z.strictObject({ kind: z.literal("exposure"), skillId: z.enum(SKILL_IDS), level: exposureSchema }),
  z.strictObject({
    kind: z.literal("proficiency"),
    skillId: z.enum(SKILL_IDS),
    level: z.enum(["BEGINNER", "DEVELOPING", "INTERMEDIATE", "ADVANCED"]),
  }),
  z.strictObject({ kind: z.literal("enjoyment"), skillId: z.enum(SKILL_IDS), value: enjoymentSchema }),
  z.strictObject({ kind: z.literal("willingness"), domain: z.enum(LEARNING_DOMAIN_IDS), value: percent }),
  z.strictObject({ kind: z.literal("skill_willingness"), skillId: z.enum(SKILL_IDS), value: percent }),
  z.strictObject({ kind: z.literal("learning_method"), method: z.enum(LEARNING_METHOD_IDS) }),
  z.strictObject({ kind: z.literal("practice"), value: percent }),
  z.strictObject({ kind: z.literal("study_time"), value: z.enum(STUDY_TIME_IDS) }),
  z.strictObject({ kind: z.literal("constraint"), constraint: z.enum(CONSTRAINT_IDS) }),
  z.strictObject({ kind: z.literal("academic_style"), value: z.enum(["practical", "theoretical", "balanced"]) }),
  z.strictObject({
    kind: z.literal("subject"),
    subject: z.enum(SUBJECT_IDS),
    stance: z.enum(["favourite", "challenging"]),
  }),
  z.strictObject({ kind: z.literal("value"), id: z.enum(VALUE_IDS) }),
]);
export type Signal = z.infer<typeof signalSchema>;

export const optionSignalsSchema = z.strictObject({
  A: z.array(signalSchema),
  B: z.array(signalSchema),
  C: z.array(signalSchema),
  D: z.array(signalSchema),
});
export type OptionSignals = z.infer<typeof optionSignalsSchema>;

export const answerKeySchema = z.strictObject({
  correctOption: optionIdSchema,
  explanation: z.string().min(1),
  difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  /** Exactly one of competency (aptitude) or skillId (skill check) is set. */
  competency: z.enum(APTITUDE_COMPETENCIES).nullable(),
  skillId: z.enum(SKILL_IDS).nullable(),
});
export type AnswerKey = z.infer<typeof answerKeySchema>;

/**
 * Server-side question: the public question plus scoring signals, and for
 * objective items the answer key. Never send this shape to the browser.
 */
export const questionDefinitionSchema = questionSchema
  .extend({
    signals: optionSignalsSchema,
    answerKey: answerKeySchema.nullable(),
    grades: z.array(z.number().int().min(9).max(12)).min(1),
  })
  .superRefine((q, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: "custom", message: `${q.id}: ${message}` });
    if ((q.type === "objective") !== (q.answerKey !== null)) fail("objective questions, and only those, need an answer key");
    if (q.domain === "aptitude" && q.type !== "objective") fail("aptitude questions must be objective");
    if (q.type === "objective" && q.domain !== "aptitude" && q.domain !== "skill") fail("objective type is for aptitude or skill checks");
    if (q.domain === "aptitude" && !q.answerKey?.competency) fail("aptitude questions need a competency");
    if (q.domain === "skill" && q.type === "objective" && !q.answerKey?.skillId) fail("skill checks need a skillId");
    if (q.domain === "personality" && !(PERSONALITY_DIMENSIONS as readonly string[]).includes(q.dimension)) {
      fail(`unknown personality dimension ${q.dimension}`);
    }
  });
export type QuestionDefinition = z.infer<typeof questionDefinitionSchema>;

export function toPublicQuestion(definition: QuestionDefinition): Question {
  return {
    id: definition.id,
    domain: definition.domain,
    dimension: definition.dimension,
    type: definition.type,
    question: definition.question,
    options: definition.options.map((o) => ({ id: o.id, label: o.label })),
    source: definition.source,
    required: definition.required,
    version: definition.version,
  };
}

/** Compatible with the original SubmittedAnswer, with an explicit skip. */
export const submittedAnswerSchema = z
  .strictObject({
    questionId: z.string().min(1).max(64),
    selectedOptionId: optionIdSchema.nullable(),
    skipped: z.boolean().default(false),
  })
  .refine((a) => a.skipped === (a.selectedOptionId === null), "An answer is either one selected option or a skip");
export type SubmittedAnswer = z.infer<typeof submittedAnswerSchema>;

/** Extends the original AnswerRecord (iteration, question, selectedOption). */
export const answerRecordSchema = z.strictObject({
  iteration: z.number().int().min(0),
  batchId: z.string(),
  question: questionDefinitionSchema,
  selectedOption: questionOptionSchema.nullable(),
  skipped: z.boolean(),
  answeredAt: z.string(),
});
export type AnswerRecord = z.infer<typeof answerRecordSchema>;
