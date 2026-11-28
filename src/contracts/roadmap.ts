import { z } from "zod";
import { resourceSchema } from "./career";
import { gradeSchema } from "./student";

export const PHASE_KEYS = ["explore", "foundation", "school", "higher_education", "professional", "career_entry"] as const;
export const phaseKeySchema = z.enum(PHASE_KEYS);
export type PhaseKey = z.infer<typeof phaseKeySchema>;

const shortText = z.string().trim().min(1).max(400);
const textList = (min: number, max = 10) => z.array(shortText).min(min).max(max);

export const milestoneSchema = z.strictObject({ id: z.string(), text: shortText });

export const roadmapPhaseSchema = z.strictObject({
  key: phaseKeySchema,
  order: z.number().int().min(1).max(6),
  title: shortText,
  objective: shortText,
  duration: shortText,
  skills: textList(1),
  activities: textList(1),
  projects: textList(0),
  resources: z.array(resourceSchema),
  milestones: z.array(milestoneSchema).min(1).max(8),
  alternatives: textList(0),
});
export type RoadmapPhase = z.infer<typeof roadmapPhaseSchema>;

export const roadmapSchema = z.strictObject({
  id: z.string(),
  version: z.string(),
  sessionId: z.string(),
  ownerId: z.string(),
  sessionRevision: z.number().int(),
  careerId: z.string(),
  careerName: z.string(),
  grade: gradeSchema,
  createdAt: z.string(),
  source: z.enum(["template", "ai", "fallback"]),
  startingPoint: z.strictObject({
    summary: shortText.max(800),
    strengths: textList(0),
    toDevelop: textList(0),
    learningNotes: textList(0),
  }),
  shortTermPlan: textList(1),
  phases: z
    .array(roadmapPhaseSchema)
    .length(6)
    .refine((phases) => phases.every((p, i) => p.key === PHASE_KEYS[i] && p.order === i + 1), "Phases must be in order"),
  limitations: textList(1),
  /** milestoneId -> ISO timestamp when ticked. */
  progress: z.record(z.string(), z.string()),
});
export type Roadmap = z.infer<typeof roadmapSchema>;

/** Public view: ownership data removed. */
export type PublicRoadmap = Omit<Roadmap, "ownerId">;
export function toPublicRoadmap(roadmap: Roadmap): PublicRoadmap {
  const { ownerId: _ownerId, ...rest } = roadmap;
  void _ownerId;
  return rest;
}
