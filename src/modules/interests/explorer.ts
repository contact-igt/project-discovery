import {
  INTEREST_CLUSTERS,
  INTEREST_IDS,
  INTEREST_META,
  RIASEC_CODES,
  type InterestId,
  type RiasecCode,
} from "@/content/competencies/vocabulary";
import type { Contradiction, DomainInterest, Evidence, UnifiedStudentProfile } from "@/contracts/profile";
import { OPTION_IDS, type QuestionDefinition, type Signal } from "@/contracts/question";
import { mean } from "@/lib/math";
import { answered, evidenceFrom, type ExplorationState, type ExplorerModule } from "@/modules/shared/explorer";

/**
 * A forced choice picks one of four, so a high choice rate counts for more than
 * its face value. One extra "chance" is added so that a single answer can never
 * show full strength: 1 of 1 gives 75, 2 of 2 gives 100, 1 of 2 gives 50.
 */
const CHOICE_SCALE = 1.5;
const choiceStrength = (chosen: number, chances: number) => Math.min(1, (chosen / (chances + 1)) * CHOICE_SCALE) * 100;
const POSITIVE_RATING = 60;
export const DOMINANT_STRENGTH = 50;
const MAX_DOMINANT = 6;

interface Tally {
  chances: number;
  chosen: number;
  ratings: number[];
  evidence: Evidence[];
}
const emptyTally = (): Tally => ({ chances: 0, chosen: 0, ratings: [], evidence: [] });

type InterestSignal = Extract<Signal, { kind: "interest" }>;
const interestSignals = (signals: Signal[]) => signals.filter((s): s is InterestSignal => s.kind === "interest");

const isRatingQuestion = (q: QuestionDefinition) =>
  OPTION_IDS.some((id) => interestSignals(q.signals[id]).some((s) => s.rating !== undefined));

function toStrength(tally: Tally): number | null {
  const parts: { value: number; weight: number }[] = [];
  if (tally.chances > 0) {
    parts.push({ value: choiceStrength(tally.chosen, tally.chances), weight: tally.chances });
  }
  const rating = mean(tally.ratings);
  // A direct rating is stronger evidence than a single forced choice.
  if (rating !== null) parts.push({ value: rating, weight: tally.ratings.length * 2 });
  const weight = parts.reduce((s, p) => s + p.weight, 0);
  return weight === 0 ? null : Math.round(parts.reduce((s, p) => s + p.value * p.weight, 0) / weight);
}

function tallyInterests(state: ExplorationState): Map<InterestId, Tally> {
  const tallies = new Map<InterestId, Tally>(INTEREST_IDS.map((id) => [id, emptyTally()]));
  for (const { record, signals } of answered(state, "interest")) {
    const picked = interestSignals(signals);
    if (isRatingQuestion(record.question)) {
      for (const signal of picked) {
        const tally = tallies.get(signal.id)!;
        tally.ratings.push(signal.rating ?? 0);
        tally.evidence.push(evidenceFrom(record));
      }
      continue;
    }
    const offered = new Set(OPTION_IDS.flatMap((id) => interestSignals(record.question.signals[id]).map((s) => s.id)));
    const chosen = new Set(picked.map((s) => s.id));
    for (const id of offered) {
      const tally = tallies.get(id)!;
      tally.chances += 1;
      if (chosen.has(id)) {
        tally.chosen += 1;
        tally.evidence.push(evidenceFrom(record));
      }
    }
  }
  return tallies;
}

function riasecWeight(signals: Signal[], code: RiasecCode): number {
  return Math.max(
    0,
    ...signals.map((s) => {
      if (s.kind === "riasec") return s.code === code ? 1 : 0;
      if (s.kind === "interest") return INTEREST_META[s.id].riasec[code] ?? 0;
      return 0;
    }),
  );
}

function tallyRiasec(state: ExplorationState) {
  return Object.fromEntries(
    RIASEC_CODES.map((code) => {
      let chances = 0;
      let chosen = 0;
      let count = 0;
      const evidence: Evidence[] = [];
      for (const { record, signals } of answered(state, "interest")) {
        const best = Math.max(...OPTION_IDS.map((id) => riasecWeight(record.question.signals[id], code)));
        if (best <= 0) continue;
        const rating = interestSignals(signals)[0]?.rating;
        const weight = riasecWeight(signals, code);
        count += 1;
        chances += best;
        // On a rating question every option names the same areas; the rating scales the credit.
        const credit = isRatingQuestion(record.question) ? (weight * (rating ?? 0)) / 100 / CHOICE_SCALE : weight;
        chosen += credit;
        if (credit >= 0.3) evidence.push(evidenceFrom(record));
      }
      const strength = chances === 0 ? null : Math.round(choiceStrength(chosen, chances));
      return [code, { strength, evidenceCount: evidence.length, opportunities: count, evidence }];
    }),
  ) as UnifiedStudentProfile["interests"]["riasec"];
}

export function buildDomainInterests(state: ExplorationState): DomainInterest[] {
  const tallies = tallyInterests(state);
  return INTEREST_IDS.map((interestId): DomainInterest => {
    const tally = tallies.get(interestId)!;
    const positive = tally.chosen + tally.ratings.filter((r) => r >= POSITIVE_RATING).length;
    const riasec = Object.entries(INTEREST_META[interestId].riasec).sort((a, b) => b[1] - a[1]);
    return {
      interestId,
      label: INTEREST_META[interestId].label,
      category: riasec[0]![0] as RiasecCode,
      strength: toStrength(tally),
      evidenceCount: positive,
      opportunities: tally.chances + tally.ratings.length,
      evidence: tally.evidence,
      needsValidation: positive < 2,
    };
  }).sort((a, b) => (b.strength ?? -1) - (a.strength ?? -1) || b.evidenceCount - a.evidenceCount);
}

export function dominantInterests(domain: DomainInterest[]): InterestId[] {
  return domain
    .filter((i) => (i.strength ?? 0) >= DOMINANT_STRENGTH && i.evidenceCount >= 1)
    .sort((a, b) => b.evidenceCount - a.evidenceCount || (b.strength ?? 0) - (a.strength ?? 0))
    .slice(0, MAX_DOMINANT)
    .map((i) => i.interestId);
}

export class InterestExplorerModule implements ExplorerModule<UnifiedStudentProfile["interests"]> {
  readonly domain = "interest" as const;

  build(state: ExplorationState): UnifiedStudentProfile["interests"] {
    const domainInterests = buildDomainInterests(state);
    return {
      riasec: tallyRiasec(state),
      domainInterests,
      dominantInterests: dominantInterests(domainInterests),
      unexploredInterests: domainInterests.filter((i) => i.opportunities === 0).map((i) => i.interestId),
    };
  }

  coverage(state: ExplorationState): number {
    const total = answered(state, "interest").length;
    const clusters = new Set(
      buildDomainInterests(state)
        .filter((i) => i.opportunities > 0)
        .map((i) => INTEREST_META[i.interestId].cluster),
    );
    return Math.round(
      100 * (0.7 * Math.min(1, total / state.rules.target.interest) + 0.3 * (clusters.size / INTEREST_CLUSTERS.length)),
    );
  }

  contradictions(state: ExplorationState): Contradiction[] {
    const tallies = tallyInterests(state);
    return INTEREST_IDS.flatMap((id) => {
      const tally = tallies.get(id)!;
      const rating = mean(tally.ratings);
      if (rating === null || rating > 25 || tally.chosen < 2) return [];
      return [{
        id: `interest-${id}`,
        description: `You chose ${INTEREST_META[id].label.toLowerCase()} activities, but also said a related activity does not appeal. It may be a particular part of this area that interests you.`,
        evidence: tally.evidence,
        resolved: false,
        basis: "ai_interpretation" as const,
      }];
    });
  }
}
