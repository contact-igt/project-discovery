import {
  NON_TECHNICAL_SKILL_IDS,
  SKILL_IDS,
  SKILL_META,
  TECHNICAL_SKILL_IDS,
  type SkillId,
} from "@/content/competencies/vocabulary";
import type { Contradiction, SkillRecord, SkillRelationship, UnifiedStudentProfile } from "@/contracts/profile";
import type { AnswerRecord, Enjoyment, Exposure, Proficiency } from "@/contracts/question";
import { mean, unique } from "@/lib/math";
import { answered, evidenceFrom, type ExplorationState, type ExplorerModule } from "@/modules/shared/explorer";

type Level = Exclude<Proficiency, "NOT_ASSESSED">;
const NOT_PURSUING_MAX = 25;
const WANTS_TO_LEARN_MIN = 60;

/** Short checks can show up to INTERMEDIATE; they are too small to claim ADVANCED. */
function demonstratedLevel(correct: number, total: number): Level | null {
  if (total < 2) return null;
  const ratio = correct / total;
  if (ratio >= 0.99) return "INTERMEDIATE";
  if (ratio >= 0.5) return "DEVELOPING";
  return "BEGINNER";
}

function relationship(r: {
  exposure: Exposure;
  selfReported: Level | null;
  enjoyment: Enjoyment | null;
  willingness: number | null;
}): SkillRelationship {
  const has =
    r.exposure === "REGULAR_EXPOSURE" ||
    r.exposure === "PROJECT_EXPERIENCE" ||
    r.selfReported === "INTERMEDIATE" ||
    r.selfReported === "ADVANCED";
  if (has) {
    if (r.enjoyment === "ENJOYS") return "HAS_AND_ENJOYS";
    if (r.enjoyment === "DOES_NOT_ENJOY") return "HAS_NOT_ENJOYS";
    return "HAS_UNKNOWN_ENJOYMENT";
  }
  if (r.willingness !== null && r.willingness <= NOT_PURSUING_MAX) return "NOT_PURSUING";
  if (r.willingness !== null && r.willingness >= WANTS_TO_LEARN_MIN) return "WANTS_TO_LEARN";
  if (r.exposure === "NEVER_TRIED") return "NOT_EXPOSED";
  return "UNDETERMINED";
}

export function buildSkillRecord(state: ExplorationState, skillId: SkillId): SkillRecord {
  const meta = SKILL_META[skillId];
  let exposure: Exposure = "UNKNOWN";
  let selfReported: Level | null = null;
  let enjoyment: Enjoyment | null = null;
  const willingnessValues: number[] = [];
  const used: AnswerRecord[] = [];
  let correct = 0;
  let checks = 0;

  for (const { record, signals } of answered(state)) {
    let relevant = false;
    const key = record.question.answerKey;
    if (key?.skillId === skillId) {
      checks += 1;
      if (record.selectedOption!.id === key.correctOption) correct += 1;
      relevant = true;
    }
    for (const signal of signals) {
      if (signal.kind === "exposure" && signal.skillId === skillId) { exposure = signal.level; relevant = true; }
      if (signal.kind === "proficiency" && signal.skillId === skillId) { selfReported = signal.level; relevant = true; }
      if (signal.kind === "enjoyment" && signal.skillId === skillId) { enjoyment = signal.value; relevant = true; }
      if (
        (signal.kind === "skill_willingness" && signal.skillId === skillId) ||
        (signal.kind === "willingness" && signal.domain === meta.learningDomain)
      ) {
        willingnessValues.push(signal.value);
        relevant = true;
      }
    }
    if (relevant) used.push(record);
  }

  // A skill that has never been tried gets no proficiency at all, never a low one.
  const never = (exposure as Exposure) === "NEVER_TRIED";
  const selfReportedProficiency = never ? null : (selfReported as Level | null);
  const demonstratedProficiency = never ? null : demonstratedLevel(correct, checks);
  const average = mean(willingnessValues);
  const learningWillingness = average === null ? null : Math.round(average);
  const hasOwnEvidence = exposure !== "UNKNOWN" || selfReported !== null || checks > 0 || enjoyment !== null;

  const known = [
    exposure !== "UNKNOWN",
    selfReported !== null || never,
    enjoyment !== null || never,
    checks >= 2 || never,
    learningWillingness !== null,
  ].filter(Boolean).length;

  return {
    skillId,
    label: meta.label,
    category: meta.category,
    exposure,
    selfReportedProficiency,
    demonstratedProficiency,
    proficiency: demonstratedProficiency ?? selfReportedProficiency ?? "NOT_ASSESSED",
    checkResults: { correct, answered: checks },
    enjoyment,
    learningWillingness,
    relationship: relationship({ exposure, selfReported: selfReportedProficiency, enjoyment, willingness: learningWillingness }),
    evidenceQuestionIds: unique(used.map((r) => r.question.id)),
    evidence: used.map((r) => evidenceFrom(r)),
    coverage: hasOwnEvidence ? known * 20 : learningWillingness === null ? 0 : 20,
    validationStatus: demonstratedProficiency
      ? "CHECKED"
      : checks > 0 && !never
        ? "PARTIALLY_CHECKED"
        : exposure !== "UNKNOWN" || selfReported !== null
          ? "SELF_REPORTED"
          : "NOT_ASSESSED",
  };
}

export class SkillExplorerModule implements ExplorerModule<UnifiedStudentProfile["skills"]> {
  readonly domain = "skill" as const;

  build(state: ExplorationState): UnifiedStudentProfile["skills"] {
    const records = new Map(SKILL_IDS.map((id) => [id, buildSkillRecord(state, id)]));
    return {
      technicalSkills: TECHNICAL_SKILL_IDS.map((id) => records.get(id)!),
      nonTechnicalSkills: NON_TECHNICAL_SKILL_IDS.map((id) => records.get(id)!),
      demonstratedSkills: SKILL_IDS.filter((id) => records.get(id)!.demonstratedProficiency !== null),
      unknownSkills: SKILL_IDS.filter((id) => records.get(id)!.validationStatus === "NOT_ASSESSED"),
    };
  }

  coverage(state: ExplorationState): number {
    return Math.round(100 * Math.min(1, answered(state, "skill").length / state.rules.target.skill));
  }

  contradictions(state: ExplorationState): Contradiction[] {
    return SKILL_IDS.flatMap((id) => {
      const record = buildSkillRecord(state, id);
      const neverButClaimed =
        record.exposure === "NEVER_TRIED" &&
        answered(state).some(({ signals }) =>
          signals.some((s) => s.kind === "proficiency" && s.skillId === id && s.level !== "BEGINNER"),
        );
      const gap =
        record.demonstratedProficiency === "BEGINNER" &&
        (record.selfReportedProficiency === "ADVANCED" || record.selfReportedProficiency === "INTERMEDIATE");
      if (!neverButClaimed && !gap) return [];
      return [{
        id: `skill-${id}`,
        description: neverButClaimed
          ? `One answer says ${record.label.toLowerCase()} has never been tried, while another describes some ability in it.`
          : `The self-rating for ${record.label.toLowerCase()} and the short check differ. A practical activity would give a clearer picture.`,
        evidence: record.evidence,
        resolved: false,
        basis: "observed" as const,
      }];
    });
  }
}
