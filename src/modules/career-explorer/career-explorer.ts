import type { CareerExplanationService } from "@/ai/services/career-explanation.service";
import type { StudentProfileAnalysisService } from "@/ai/services/profile-analysis.service";
import { CAREERS } from "@/content/careers";
import type { CareerProfile } from "@/contracts/career";
import type { Session, SubmitAnswersRequest } from "@/contracts/session";
import type { StudentContext } from "@/contracts/student";
import { AppError, isAppError } from "@/lib/errors";
import type { Logger } from "@/lib/logger";
import { recommendCareers } from "@/modules/recommendations/engine";
import * as operations from "@/modules/sessions/operations";
import type { SessionRepository } from "@/repositories";
import { buildProfile, NO_INTERPRETATION } from "./profile-builder";

export interface CareerExplorerDependencies {
  sessions: SessionRepository;
  analysis: StudentProfileAnalysisService;
  explanations: CareerExplanationService;
  logger: Logger;
  /** "fallback": finish with rule-based results if the AI fails. "error": report it so the student can retry. */
  aiFailureMode: "fallback" | "error";
  sessionTtlMs: number;
  leaseMs: number;
  careers?: CareerProfile[];
  now?: () => Date;
}

type Submission = Pick<SubmitAnswersRequest, "batchId" | "revision" | "answers">;

/** Central orchestrator of one coordinated assessment across all exploration modules. */
export class CareerExplorer {
  private readonly inFlight = new Map<string, Promise<unknown>>();
  private readonly now: () => Date;

  constructor(private readonly deps: CareerExplorerDependencies) {
    this.now = deps.now ?? (() => new Date());
  }

  async startSession(ownerId: string, context: StudentContext): Promise<Session> {
    const session = operations.createSession({ ownerId, context, now: this.now(), ttlMs: this.deps.sessionTtlMs });
    await this.deps.sessions.insert(session.id, session);
    this.deps.logger("session_started", { sessionId: session.id });
    return session;
  }

  /** Every read of a student session goes through this ownership and expiry check. */
  async getSession(ownerId: string, sessionId: string): Promise<Session> {
    const session = await this.deps.sessions.read(sessionId);
    if (!session) throw new AppError("NOT_FOUND", "That assessment does not exist.");
    if (session.ownerId !== ownerId) throw new AppError("FORBIDDEN", "This assessment belongs to a different demo browser.");
    if (new Date(session.expiresAt) <= this.now()) {
      throw new AppError("SESSION_EXPIRED", "This demo assessment has expired. Start a new one.");
    }
    return session;
  }

  async saveDraft(ownerId: string, sessionId: string, input: Submission): Promise<Session> {
    await this.getSession(ownerId, sessionId);
    return this.deps.sessions.update(sessionId, (s) => operations.saveDraft(s, input, this.now()));
  }

  /**
   * Commits a batch, then builds the profile and recommendations. Repeating the
   * same submission returns the stored result without calling the AI again.
   */
  async submitBatch(ownerId: string, sessionId: string, input: Submission): Promise<Session> {
    await this.getSession(ownerId, sessionId);
    const key = `${sessionId}:${input.batchId}`;
    for (let running = this.inFlight.get(key); running; running = this.inFlight.get(key)) {
      await running.catch(() => {});
    }
    const task = this.process(sessionId, input);
    this.inFlight.set(key, task);
    try {
      return await task;
    } finally {
      this.inFlight.delete(key);
    }
  }

  private async process(sessionId: string, input: Submission): Promise<Session> {
    let token: string | null = null;
    const committed = await this.deps.sessions.update(sessionId, (session) => {
      const result = operations.commitBatch(session, input, this.now(), this.deps.leaseMs);
      if (result.kind === "already_processed") return undefined;
      token = result.token;
      return result.session;
    });
    if (token === null) return committed;
    const lease: string = token;

    try {
      const results = await this.analyse(committed);
      const completed = await this.deps.sessions.update(sessionId, (s) =>
        operations.completeSession(s, { batchId: input.batchId, token: lease, ...results }, this.now()),
      );
      this.deps.logger("assessment_completed", {
        sessionId,
        counts: { answers: completed.answers.length, recommendations: results.recommendations.items.length },
      });
      return completed;
    } catch (error) {
      await this.deps.sessions
        .update(sessionId, (s) => operations.releaseLease(s, input.batchId, lease, this.now()))
        .catch(() => {});
      if (isAppError(error)) throw error;
      this.deps.logger("processing_failed", { sessionId, code: error instanceof Error ? error.name : "unknown" });
      throw new AppError("AI_UNAVAILABLE", "Your answers are saved, but results could not be prepared. Please retry.", true);
    }
  }

  private async attemptAi<T>(task: () => Promise<T>, fallback: T): Promise<T> {
    try {
      return await task();
    } catch (error) {
      if (this.deps.aiFailureMode === "error") throw error;
      return fallback;
    }
  }

  private async analyse(session: Session) {
    const now = this.now();
    const base = buildProfile({ context: session.context, answers: session.answers, now });
    const interpretation = await this.attemptAi(
      () => this.deps.analysis.analyze(session.id, base, session.answers),
      NO_INTERPRETATION,
    );
    // Scores come only from the deterministic engine, never from the model.
    const scored = recommendCareers(base, this.deps.careers ?? CAREERS, now);
    const recommendations = await this.attemptAi(
      () => this.deps.explanations.explain(session.id, session.context, scored),
      scored,
    );
    return { profile: { ...base, aiInterpretation: interpretation }, recommendations };
  }

  async reset(ownerId: string, sessionId: string): Promise<Session> {
    await this.getSession(ownerId, sessionId);
    return this.deps.sessions.update(sessionId, (s) => operations.resetSession(s, this.now()));
  }

  async getResults(ownerId: string, sessionId: string) {
    const session = await this.getSession(ownerId, sessionId);
    if (session.status !== "COMPLETED" || !session.profile || !session.recommendations) {
      throw new AppError("NOT_COMPLETE", "Finish the assessment to see results.");
    }
    return { session, profile: session.profile, recommendations: session.recommendations };
  }
}
