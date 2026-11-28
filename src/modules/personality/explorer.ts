import {
  TRAITS,
  type PersonalityDimension,
  type TraitId,
} from "@/content/competencies/vocabulary";
import { PERSONALITY_STRETCH } from "@/content/competencies/personality-guidance";
import type { Contradiction, Insight, PersonalityObservation, UnifiedStudentProfile } from "@/contracts/profile";
import type { AnswerRecord } from "@/contracts/question";
import { formatList } from "@/lib/text";
import { clamp, round } from "@/lib/math";
import { answered, evidenceFrom, type ExplorationState, type ExplorerModule } from "@/modules/shared/explorer";

/** Preference pairs that can both be true in different situations; surfaced for reflection. */
const CONTRASTS: [TraitId, TraitId][] = [
  ["collaborative", "solo_contributor"],
  ["self_directed", "structured_guidance"],
  ["embraces_change", "prefers_routine"],
  ["intuitive", "careful_deliberate"],
  ["planner", "deadline_driven"],
  ["takes_initiative", "supportive_follower"],
];

interface TraitEvidence {
  trait: TraitId;
  records: AnswerRecord[];
}

function traitEvidence(state: ExplorationState): TraitEvidence[] {
  const byTrait = new Map<TraitId, AnswerRecord[]>();
  for (const { record, signals } of answered(state, "personality")) {
    for (const signal of signals) {
      if (signal.kind !== "trait") continue;
      byTrait.set(signal.trait, [...(byTrait.get(signal.trait) ?? []), record]);
    }
  }
  return [...byTrait.entries()]
    .map(([trait, records]) => ({ trait, records }))
    .sort((a, b) => b.records.length - a.records.length);
}

function dimensionCounts(state: ExplorationState): Map<string, number> {
  const counts = new Map<string, number>();
  for (const { record } of answered(state, "personality")) {
    counts.set(record.question.dimension, (counts.get(record.question.dimension) ?? 0) + 1);
  }
  return counts;
}

export class PersonalityExplorerModule implements ExplorerModule<UnifiedStudentProfile["personality"]> {
  readonly domain = "personality" as const;

  build(state: ExplorationState): UnifiedStudentProfile["personality"] {
    const counts = dimensionCounts(state);
    const observations: PersonalityObservation[] = traitEvidence(state).map(({ trait, records }) => {
      const meta = TRAITS[trait];
      const dimension = meta.dimension as PersonalityDimension;
      const total = counts.get(dimension) ?? records.length;
      const consistency = records.length / total;
      const confidence = round(clamp((0.3 + 0.25 * (records.length - 1)) * (0.5 + 0.5 * consistency), 0, 0.8), 2);
      const times = records.length === 1 ? "one situation" : `${records.length} situations`;
      return {
        trait,
        label: meta.label,
        dimension,
        description: `In ${times}, your choice suggested a preference for ${meta.phrase}. This is a provisional preference, not a fixed trait.`,
        evidence: records.map((r) => evidenceFrom(r)),
        confidence,
        needsValidation: records.length < 2,
        basis: "self_reported",
      };
    });

    const strengths: Insight[] = observations
      .filter((o) => !o.needsValidation)
      .map((o) => ({
        id: `strength-${o.trait}`,
        label: o.label,
        description: `You repeatedly leaned towards ${TRAITS[o.trait].phrase}.`,
        evidence: o.evidence,
        basis: "self_reported",
      }));

    const developmentAreas: Insight[] = observations.slice(0, 3).map((o) => ({
      id: `stretch-${o.trait}`,
      label: PERSONALITY_STRETCH[o.trait].label,
      description: PERSONALITY_STRETCH[o.trait].suggestion,
      evidence: o.evidence,
      basis: "ai_interpretation" as const,
    }));

    const total = answered(state, "personality").length;
    const leading = observations.slice(0, 3).map((o) => TRAITS[o.trait].phrase);
    const summary =
      total === 0
        ? "There are no answers about working preferences yet, so nothing is concluded."
        : `Across ${total} school situation${total === 1 ? "" : "s"}, you leaned towards ${formatList(leading)}. These are early, provisional preferences that can differ by situation and change over time.`;

    return { summary, observations, strengths, developmentAreas };
  }

  coverage(state: ExplorationState): number {
    const total = answered(state, "personality").length;
    const target = state.rules.target.personality;
    return Math.round(100 * (0.6 * Math.min(1, total / target) + 0.4 * Math.min(1, dimensionCounts(state).size / target)));
  }

  contradictions(state: ExplorationState): Contradiction[] {
    const evidence = new Map(traitEvidence(state).map((t) => [t.trait, t.records]));
    return CONTRASTS.flatMap(([a, b]) => {
      const left = evidence.get(a);
      const right = evidence.get(b);
      if (!left || !right) return [];
      return [{
        id: `preference-${a}-${b}`,
        description: `Your answers showed both ${TRAITS[a].label.toLowerCase()} and ${TRAITS[b].label.toLowerCase()}. This may depend on the situation.`,
        evidence: [...left, ...right].map((r) => evidenceFrom(r)),
        resolved: false,
        basis: "ai_interpretation" as const,
      }];
    });
  }
}
