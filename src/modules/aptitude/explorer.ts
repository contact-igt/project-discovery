import { APTITUDE_COMPETENCIES, CORE_APTITUDES, type AptitudeCompetency } from "@/content/competencies/vocabulary";
import type { AptitudeResult, AptitudeSection, Contradiction } from "@/contracts/profile";
import type { AnswerRecord } from "@/contracts/question";
import { answered, type ExplorationState, type ExplorerModule } from "@/modules/shared/explorer";

const DIFFICULTY_WEIGHT = { 1: 1, 2: 1.25, 3: 1.5 } as const;

function recordsFor(state: ExplorationState, competency: AptitudeCompetency): AnswerRecord[] {
  return answered(state, "aptitude")
    .map((a) => a.record)
    .filter((r) => r.question.answerKey?.competency === competency);
}

export function isCorrect(record: AnswerRecord): boolean {
  return record.selectedOption !== null && record.selectedOption.id === record.question.answerKey?.correctOption;
}

/** Scoring uses only real right and wrong answers. Skips are not counted as wrong. */
export function scoreCompetency(records: AnswerRecord[], minimumItems: number): AptitudeResult | null {
  if (records.length < Math.max(1, minimumItems)) return null;
  let earned = 0;
  let possible = 0;
  for (const record of records) {
    const weight = DIFFICULTY_WEIGHT[record.question.answerKey!.difficulty];
    possible += weight;
    if (isCorrect(record)) earned += weight;
  }
  const score = Math.round((100 * earned) / possible);
  return {
    score,
    band: score >= 70 ? "strong" : score >= 40 ? "developing" : "emerging",
    correct: records.filter(isCorrect).length,
    answered: records.length,
    evidenceQuestionIds: records.map((r) => r.question.id),
  };
}

export class AptitudeExplorerModule implements ExplorerModule<AptitudeSection> {
  readonly domain = "aptitude" as const;

  build(state: ExplorationState): AptitudeSection {
    return Object.fromEntries(
      APTITUDE_COMPETENCIES.map((c) => [c, scoreCompetency(recordsFor(state, c), state.rules.minItemsPerAptitude)]),
    ) as AptitudeSection;
  }

  coverage(state: ExplorationState): number {
    const minimum = state.rules.minItemsPerAptitude;
    const filled = CORE_APTITUDES.reduce((sum, c) => sum + Math.min(minimum, recordsFor(state, c).length), 0);
    return Math.round((100 * filled) / (CORE_APTITUDES.length * minimum));
  }

  contradictions(): Contradiction[] {
    return [];
  }
}
