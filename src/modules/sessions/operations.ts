import { createHash, randomUUID } from "node:crypto";
import { getFirstSet } from "@/content/questionnaires/first-set";
import { toPublicQuestion, type AnswerRecord, type SubmittedAnswer } from "@/contracts/question";
import type { Batch, Session, SessionView } from "@/contracts/session";
import type { StudentContext } from "@/contracts/student";
import { CONTRACT_VERSION } from "@/contracts/version";
import { AppError } from "@/lib/errors";

/** Pure state changes. Persist the result through a SessionRepository. */

export function newBatch(now: Date): Batch {
  return {
    id: randomUUID(),
    index: 0,
    questions: getFirstSet(),
    status: "OPEN",
    draft: [],
    submissionHash: null,
    lease: null,
    createdAt: now.toISOString(),
  };
}

export function createSession(input: { ownerId: string; context: StudentContext; now: Date; ttlMs: number }): Session {
  const at = input.now.toISOString();
  return {
    contractVersion: CONTRACT_VERSION,
    id: randomUUID(),
    ownerId: input.ownerId,
    status: "IN_PROGRESS",
    revision: 0,
    createdAt: at,
    updatedAt: at,
    expiresAt: new Date(input.now.getTime() + input.ttlMs).toISOString(),
    completedAt: null,
    context: input.context,
    batches: [newBatch(input.now)],
    answers: [],
    profile: null,
    recommendations: null,
  };
}

export const currentBatch = (session: Session): Batch => session.batches[session.batches.length - 1]!;

/** Order-independent fingerprint, used to recognise a repeated submission. */
export function submissionHash(answers: SubmittedAnswer[]): string {
  const canonical = answers
    .map((a) => `${a.questionId}:${a.skipped ? "skip" : a.selectedOptionId}`)
    .sort()
    .join("|");
  return createHash("sha256").update(canonical).digest("hex");
}

function checkAnswers(batch: Batch, answers: SubmittedAnswer[], complete: boolean): void {
  const ids = answers.map((a) => a.questionId);
  if (new Set(ids).size !== ids.length) throw new AppError("VALIDATION_ERROR", "Each question can be answered only once.");
  const known = new Set(batch.questions.map((q) => q.id));
  if (ids.some((id) => !known.has(id))) throw new AppError("VALIDATION_ERROR", "An answer refers to a question that is not in this set.");
  if (answers.some((a) => a.skipped && batch.questions.find((q) => q.id === a.questionId)!.required)) {
    throw new AppError("VALIDATION_ERROR", "A required question cannot be skipped.");
  }
  if (complete && ids.length !== batch.questions.length) {
    throw new AppError("VALIDATION_ERROR", "Answer or skip every question before submitting.");
  }
}

const touch = (session: Session, now: Date): Session => ({ ...session, updatedAt: now.toISOString() });

const replaceBatch = (session: Session, batch: Batch): Session => ({
  ...session,
  batches: session.batches.map((b) => (b.id === batch.id ? batch : b)),
});

function requireBatch(session: Session, batchId: string): Batch {
  const batch = session.batches.find((b) => b.id === batchId);
  if (!batch) throw new AppError("STALE_REVISION", "This question set is out of date. Reload the page.");
  return batch;
}

export function saveDraft(
  session: Session,
  input: { batchId: string; revision: number; answers: SubmittedAnswer[] },
  now: Date,
): Session {
  const batch = requireBatch(session, input.batchId);
  if (batch.status !== "OPEN") throw new AppError("ALREADY_SUBMITTED", "These answers were already submitted.");
  if (input.revision !== session.revision) throw new AppError("STALE_REVISION", "This page is out of date. Reload it.");
  checkAnswers(batch, input.answers, false);
  return touch(replaceBatch(session, { ...batch, draft: input.answers }), now);
}

export type CommitResult =
  | { kind: "already_processed"; session: Session }
  | { kind: "claimed"; session: Session; token: string };

/**
 * Step one of a submission: store the answers exactly once and claim the right
 * to process them. Safe to call again after a failure: it never appends twice.
 */
export function commitBatch(
  session: Session,
  input: { batchId: string; revision: number; answers: SubmittedAnswer[] },
  now: Date,
  leaseMs: number,
): CommitResult {
  const batch = requireBatch(session, input.batchId);
  const hash = submissionHash(input.answers);

  if (batch.status !== "OPEN") {
    if (batch.submissionHash !== hash) {
      throw new AppError("ALREADY_SUBMITTED", "Different answers were already submitted for this set.");
    }
    if (batch.status === "PROCESSED") return { kind: "already_processed", session };
    if (batch.lease && new Date(batch.lease.expiresAt) > now) {
      throw new AppError("PROCESSING", "Your answers are still being processed.", true);
    }
  } else {
    if (input.revision !== session.revision) throw new AppError("STALE_REVISION", "This page is out of date. Reload it.");
    checkAnswers(batch, input.answers, true);
  }

  const token = randomUUID();
  const recorded = new Set(session.answers.map((a) => a.question.id));
  const added: AnswerRecord[] = batch.questions
    .filter((q) => !recorded.has(q.id))
    .map((question) => {
      const answer = input.answers.find((a) => a.questionId === question.id)!;
      return {
        iteration: batch.index,
        batchId: batch.id,
        question,
        selectedOption: question.options.find((o) => o.id === answer.selectedOptionId) ?? null,
        skipped: answer.skipped,
        answeredAt: now.toISOString(),
      };
    });

  const next = replaceBatch(
    { ...session, answers: [...session.answers, ...added], revision: session.revision + (batch.status === "OPEN" ? 1 : 0) },
    {
      ...batch,
      status: "SUBMITTED",
      draft: [],
      submissionHash: hash,
      lease: { token, expiresAt: new Date(now.getTime() + leaseMs).toISOString() },
    },
  );
  return { kind: "claimed", session: touch(next, now), token };
}

/** Lets a retry start immediately after a failed processing attempt. */
export function releaseLease(session: Session, batchId: string, token: string, now: Date): Session | undefined {
  const batch = session.batches.find((b) => b.id === batchId);
  if (!batch || batch.lease?.token !== token) return undefined;
  return touch(replaceBatch(session, { ...batch, lease: null }), now);
}

export function completeSession(
  session: Session,
  input: { batchId: string; token: string; profile: Session["profile"]; recommendations: Session["recommendations"] },
  now: Date,
): Session {
  const batch = requireBatch(session, input.batchId);
  if (batch.status !== "SUBMITTED" || batch.lease?.token !== input.token) {
    throw new AppError("STALE_REVISION", "The assessment changed while it was being processed. Reload the page.", true);
  }
  return touch(
    {
      ...replaceBatch(session, { ...batch, status: "PROCESSED", lease: null }),
      status: "COMPLETED",
      revision: session.revision + 1,
      completedAt: now.toISOString(),
      profile: input.profile,
      recommendations: input.recommendations,
    },
    now,
  );
}

export function resetSession(session: Session, now: Date): Session {
  return touch(
    {
      ...session,
      status: "IN_PROGRESS",
      revision: session.revision + 1,
      completedAt: null,
      batches: [newBatch(now)],
      answers: [],
      profile: null,
      recommendations: null,
    },
    now,
  );
}

/** The browser view: no signals, answer keys or owner id. */
export function toSessionView(session: Session): SessionView {
  const batch = currentBatch(session);
  return {
    sessionId: session.id,
    status: session.status,
    revision: session.revision,
    stage: session.status === "COMPLETED" ? "complete" : batch.status === "SUBMITTED" ? "processing" : "answering",
    answeredCount: session.answers.filter((a) => !a.skipped).length,
    context: { demoName: session.context.demoName, grade: session.context.grade },
    batch:
      session.status === "COMPLETED"
        ? null
        : {
            id: batch.id,
            status: batch.status,
            questions: batch.questions.map(toPublicQuestion),
            draft:
              batch.status === "SUBMITTED"
                ? session.answers
                    .filter((a) => a.batchId === batch.id)
                    .map((a) => ({
                      questionId: a.question.id,
                      selectedOptionId: a.selectedOption?.id ?? null,
                      skipped: a.skipped,
                    }))
                : batch.draft,
          },
  };
}
