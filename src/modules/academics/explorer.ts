import type { SubjectId } from "@/content/competencies/vocabulary";
import type { Contradiction, Evidence, UnifiedStudentProfile } from "@/contracts/profile";
import { unique } from "@/lib/math";
import { answered, evidenceFrom, type ExplorationState, type ExplorerModule } from "@/modules/shared/explorer";

export class AcademicExplorerModule implements ExplorerModule<UnifiedStudentProfile["academics"]> {
  readonly domain = "academics" as const;

  build(state: ExplorationState): UnifiedStudentProfile["academics"] {
    const favourites: SubjectId[] = [...state.context.preferredSubjects];
    const challenging: SubjectId[] = [...state.context.challengingSubjects];
    const styles = { practical: 0, theoretical: 0, balanced: 0 };
    const evidence: Evidence[] = [];
    for (const { record, signals } of answered(state, "academics")) {
      evidence.push(evidenceFrom(record));
      for (const signal of signals) {
        if (signal.kind === "academic_style") styles[signal.value] += 1;
        if (signal.kind === "subject") (signal.stance === "favourite" ? favourites : challenging).push(signal.subject);
      }
    }
    const [first, second] = Object.entries(styles).sort((a, b) => b[1] - a[1]) as [keyof typeof styles, number][];
    return {
      preferredSubjects: unique(favourites),
      challengingSubjects: unique(challenging),
      currentStream: state.context.stream,
      learningStyle: first![1] === 0 ? null : first![1] === second![1] ? "balanced" : first![0],
      careerInterests: state.context.careerInterests,
      evidence,
    };
  }

  coverage(state: ExplorationState): number {
    // Onboarding subjects give half of the evidence; study-style answers the rest.
    const subjects = state.context.preferredSubjects.length > 0 ? 50 : 0;
    return subjects + Math.round(50 * Math.min(1, answered(state, "academics").length / state.rules.target.academics));
  }

  contradictions(state: ExplorationState): Contradiction[] {
    const { preferredSubjects, challengingSubjects, evidence } = this.build(state);
    const both = preferredSubjects.filter((s) => challengingSubjects.includes(s));
    return both.map((subject) => ({
      id: `subject-${subject}`,
      description: `${subject.replace(/_/g, " ")} is listed as both a favourite and a challenging subject. Enjoying something that feels hard is common.`,
      evidence,
      resolved: false,
      basis: "self_reported" as const,
    }));
  }
}
