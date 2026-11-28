import { z } from "zod";
import { answerRecordSchema, questionDefinitionSchema, submittedAnswerSchema, type Question } from "./question";
import { unifiedStudentProfileSchema } from "./profile";
import { recommendationSetSchema } from "./recommendation";
import { studentContextSchema, type StudentContext } from "./student";

/**
 * A group of questions answered together. Today a session has exactly one batch
 * (the first set); the array leaves room for follow-up batches later.
 */
export const batchSchema = z.strictObject({
  id: z.string(),
  index: z.number().int().min(0),
  questions: z.array(questionDefinitionSchema).min(1),
  /** OPEN: awaiting answers. SUBMITTED: answers committed, analysis pending. PROCESSED: done. */
  status: z.enum(["OPEN", "SUBMITTED", "PROCESSED"]),
  draft: z.array(submittedAnswerSchema),
  submissionHash: z.string().nullable(),
  /** Held while results are being prepared, so one submission is processed once. */
  lease: z.strictObject({ token: z.string(), expiresAt: z.string() }).nullable(),
  createdAt: z.string(),
});
export type Batch = z.infer<typeof batchSchema>;

export const sessionSchema = z.strictObject({
  contractVersion: z.string(),
  id: z.uuid(),
  ownerId: z.string(),
  status: z.enum(["IN_PROGRESS", "COMPLETED"]),
  /** Increases on every committed change; clients send it back to detect stale tabs. */
  revision: z.number().int().min(0),
  createdAt: z.string(),
  updatedAt: z.string(),
  expiresAt: z.string(),
  completedAt: z.string().nullable(),
  context: studentContextSchema,
  batches: z.array(batchSchema).min(1),
  answers: z.array(answerRecordSchema),
  profile: unifiedStudentProfileSchema.nullable(),
  recommendations: recommendationSetSchema.nullable(),
});
export type Session = z.infer<typeof sessionSchema>;

export const submitAnswersRequestSchema = z.strictObject({
  mode: z.enum(["draft", "submit"]).default("submit"),
  batchId: z.string().min(1).max(64),
  revision: z.number().int().min(0),
  answers: z.array(submittedAnswerSchema).max(60),
});
export type SubmitAnswersRequest = z.infer<typeof submitAnswersRequestSchema>;

export type AssessmentStage = "answering" | "processing" | "complete";

/** What the browser is allowed to see about a session. */
export interface SessionView {
  sessionId: string;
  status: Session["status"];
  revision: number;
  stage: AssessmentStage;
  answeredCount: number;
  context: Pick<StudentContext, "demoName" | "grade">;
  batch: {
    id: string;
    status: Batch["status"];
    questions: Question[];
    draft: Batch["draft"];
  } | null;
}
