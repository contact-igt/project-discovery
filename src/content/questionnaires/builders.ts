import { CONTRACT_VERSION } from "@/contracts/version";
import {
  OPTION_IDS,
  questionDefinitionSchema,
  type QuestionDefinition,
  type QuestionDomain,
  type QuestionType,
  type Signal,
} from "@/contracts/question";

export type OptionSpec = [label: string, signals: Signal[]];

export interface QuestionSpec {
  id: string;
  domain: QuestionDomain;
  dimension: string;
  type: QuestionType;
  question: string;
  options: [OptionSpec, OptionSpec, OptionSpec, OptionSpec];
  grades?: number[];
}

/** Numeric part of the contract major version, stored on each question. */
export const QUESTION_VERSION = Number(CONTRACT_VERSION.split(".")[0]);

/** Builds and validates a non-objective question. Invalid content fails at start-up and in tests. */
export function defineQuestion(spec: QuestionSpec): QuestionDefinition {
  const [a, b, c, d] = spec.options;
  return questionDefinitionSchema.parse({
    id: spec.id,
    domain: spec.domain,
    dimension: spec.dimension,
    type: spec.type,
    question: spec.question,
    options: spec.options.map(([label], index) => ({ id: OPTION_IDS[index], label })),
    source: "approved_bank",
    required: false,
    version: QUESTION_VERSION,
    signals: { A: a[1], B: b[1], C: c[1], D: d[1] },
    answerKey: null,
    grades: spec.grades ?? [9, 10, 11, 12],
  });
}
