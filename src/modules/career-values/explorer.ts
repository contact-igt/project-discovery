import { VALUE_IDS, VALUE_LABELS, type ValueId } from "@/content/competencies/vocabulary";
import type { Contradiction, Evidence, UnifiedStudentProfile } from "@/contracts/profile";
import { OPTION_IDS, type Signal } from "@/contracts/question";
import { answered, evidenceFrom, type ExplorationState, type ExplorerModule } from "@/modules/shared/explorer";

const valueIds = (signals: Signal[]): ValueId[] => signals.flatMap((s) => (s.kind === "value" ? [s.id] : []));

export class CareerValuesExplorerModule implements ExplorerModule<UnifiedStudentProfile["careerValues"]> {
  readonly domain = "career_values" as const;

  build(state: ExplorationState): UnifiedStudentProfile["careerValues"] {
    const tally = new Map<ValueId, { chances: number; chosen: number; evidence: Evidence[] }>();
    for (const { record, signals } of answered(state, "career_values")) {
      const chosen = new Set(valueIds(signals));
      for (const id of new Set(OPTION_IDS.flatMap((o) => valueIds(record.question.signals[o])))) {
        const entry = tally.get(id) ?? { chances: 0, chosen: 0, evidence: [] };
        entry.chances += 1;
        if (chosen.has(id)) {
          entry.chosen += 1;
          entry.evidence.push(evidenceFrom(record));
        }
        tally.set(id, entry);
      }
    }
    return VALUE_IDS.flatMap((valueId) => {
      const entry = tally.get(valueId);
      if (!entry) return [];
      return [{
        valueId,
        label: VALUE_LABELS[valueId],
        strength: Math.round(Math.min(1, (entry.chosen / entry.chances) * 1.5) * 100),
        evidenceCount: entry.chosen,
        opportunities: entry.chances,
        evidence: entry.evidence,
      }];
    }).sort((a, b) => b.strength - a.strength || b.evidenceCount - a.evidenceCount);
  }

  coverage(state: ExplorationState): number {
    return Math.round(100 * Math.min(1, answered(state, "career_values").length / state.rules.target.career_values));
  }

  contradictions(state: ExplorationState): Contradiction[] {
    const values = new Map(this.build(state).map((v) => [v.valueId, v]));
    const structured = values.get("structured_environment");
    const venture = values.get("entrepreneurship");
    if (!structured?.evidenceCount || !venture?.evidenceCount) return [];
    return [{
      id: "values-structure-venture",
      description: "You valued both a predictable, structured setting and starting something of your own. Many paths combine them at different stages.",
      evidence: [...structured.evidence, ...venture.evidence],
      resolved: false,
      basis: "ai_interpretation" as const,
    }];
  }
}
