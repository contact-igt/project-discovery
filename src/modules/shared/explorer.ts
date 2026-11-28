import type { Basis, Contradiction, Evidence } from "@/contracts/profile";
import type { AnswerRecord, QuestionDomain, Signal } from "@/contracts/question";
import type { StudentContext } from "@/contracts/student";
import type { ASSESSMENT_RULES } from "@/content/scoring/config";

export type Rules = typeof ASSESSMENT_RULES;

/** Everything an explorer module may look at. */
export interface ExplorationState {
  context: StudentContext;
  answers: AnswerRecord[];
  rules: Rules;
}

/**
 * The shared contract behind all six exploration modules. A module turns the
 * session's evidence into its profile section, reports coverage and flags
 * conflicting evidence. Sessions, AI access and question rendering are shared.
 */
export interface ExplorerModule<Section> {
  readonly domain: QuestionDomain;
  build(state: ExplorationState): Section;
  /** 0..100, computed from evidence only. */
  coverage(state: ExplorationState): number;
  contradictions(state: ExplorationState): Contradiction[];
}

export interface AnsweredSignals {
  record: AnswerRecord;
  signals: Signal[];
}

/** Non-skipped answers in a domain (or all domains), with the chosen option's signals. */
export function answered(state: ExplorationState, domain?: QuestionDomain): AnsweredSignals[] {
  return state.answers.flatMap((record) => {
    if (record.skipped || !record.selectedOption) return [];
    if (domain && record.question.domain !== domain) return [];
    return [{ record, signals: record.question.signals[record.selectedOption.id] }];
  });
}

export function evidenceFrom(record: AnswerRecord, basis?: Basis): Evidence {
  return {
    questionId: record.question.id,
    optionId: record.selectedOption?.id ?? null,
    domain: record.question.domain,
    dimension: record.question.dimension,
    question: record.question.question,
    answer: record.selectedOption?.label ?? "Skipped",
    basis: basis ?? (record.question.type === "objective" ? "observed" : "self_reported"),
  };
}
