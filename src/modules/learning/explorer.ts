import { INTEREST_LEARNING } from "@/content/competencies/links";
import {
  CONSTRAINT_LABELS,
  LEARNING_DOMAIN_LABELS,
  LEARNING_METHOD_LABELS,
  SKILL_META,
  type ConstraintId,
  type LearningDomainId,
  type LearningMethodId,
  type StudyTimeId,
} from "@/content/competencies/vocabulary";
import type { Contradiction, Evidence, UnifiedStudentProfile } from "@/contracts/profile";
import { mean } from "@/lib/math";
import { buildDomainInterests, dominantInterests } from "@/modules/interests/explorer";
import { answered, evidenceFrom, type ExplorationState, type ExplorerModule } from "@/modules/shared/explorer";

function willingnessEvidence(state: ExplorationState) {
  const byDomain = new Map<LearningDomainId, { values: number[]; evidence: Evidence[] }>();
  const add = (domain: LearningDomainId, value: number, evidence: Evidence) => {
    const entry = byDomain.get(domain) ?? { values: [], evidence: [] };
    entry.values.push(value);
    entry.evidence.push(evidence);
    byDomain.set(domain, entry);
  };
  for (const { record, signals } of answered(state)) {
    for (const signal of signals) {
      if (signal.kind === "willingness") add(signal.domain, signal.value, evidenceFrom(record));
      if (signal.kind === "skill_willingness") {
        const domain = SKILL_META[signal.skillId].learningDomain;
        if (domain) add(domain, signal.value, evidenceFrom(record));
      }
    }
  }
  return byDomain;
}

export class LearningExplorerModule implements ExplorerModule<UnifiedStudentProfile["learningWillingness"]> {
  readonly domain = "learning_willingness" as const;

  build(state: ExplorationState): UnifiedStudentProfile["learningWillingness"] {
    const methods = new Map<LearningMethodId, Evidence[]>();
    const constraints = new Map<ConstraintId, Evidence[]>();
    const practice: number[] = [];
    let studyTime: StudyTimeId | null = null;
    for (const { record, signals } of answered(state)) {
      for (const signal of signals) {
        if (signal.kind === "learning_method") methods.set(signal.method, [...(methods.get(signal.method) ?? []), evidenceFrom(record)]);
        if (signal.kind === "constraint") constraints.set(signal.constraint, [...(constraints.get(signal.constraint) ?? []), evidenceFrom(record)]);
        if (signal.kind === "practice") practice.push(signal.value);
        if (signal.kind === "study_time") studyTime = signal.value;
      }
    }
    const average = mean(practice);
    return {
      domains: [...willingnessEvidence(state).entries()]
        .map(([domain, { values, evidence }]) => ({
          domain,
          label: LEARNING_DOMAIN_LABELS[domain],
          willingness: Math.round(mean(values)!),
          evidenceCount: values.length,
          evidence,
        }))
        .sort((a, b) => b.willingness - a.willingness),
      preferredLearningMethods: [...methods.entries()].map(([method, evidence]) => ({ method, label: LEARNING_METHOD_LABELS[method], evidence })),
      learningConstraints: [...constraints.entries()].map(([constraint, evidence]) => ({ constraint, label: CONSTRAINT_LABELS[constraint], evidence })),
      practiceWillingness: average === null ? null : Math.round(average),
      studyTime,
    };
  }

  coverage(state: ExplorationState): number {
    return Math.round(100 * Math.min(1, answered(state, "learning_willingness").length / state.rules.target.learning_willingness));
  }

  contradictions(state: ExplorationState): Contradiction[] {
    const interests = buildDomainInterests(state);
    const willingness = willingnessEvidence(state);
    const dominant = dominantInterests(interests).slice(0, 3);
    const seen = new Set<LearningDomainId>();
    return dominant.flatMap((interestId) => {
      const primary = INTEREST_LEARNING[interestId][0]!;
      const entry = willingness.get(primary);
      if (seen.has(primary) || !entry || mean(entry.values)! > 25) return [];
      seen.add(primary);
      const interest = interests.find((i) => i.interestId === interestId)!;
      return [{
        id: `learning-${interestId}-${primary}`,
        description: `You showed interest in ${interest.label.toLowerCase()} but are not keen to learn ${LEARNING_DOMAIN_LABELS[primary].toLowerCase()} right now. Some paths in this area need less of it than others.`,
        evidence: [...interest.evidence, ...entry.evidence],
        resolved: false,
        basis: "ai_interpretation" as const,
      }];
    });
  }
}
