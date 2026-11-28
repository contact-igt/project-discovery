import { z } from "zod";
import { QUESTION_DOMAINS, optionIdSchema } from "@/contracts/question";
import { PHASE_KEYS } from "@/contracts/roadmap";

/** What the application sends to a provider. No names or direct identifiers. */
export interface AnonymousStudent {
  grade: number;
  educationBoard: string;
  stream: string | null;
  preferredSubjects: string[];
}

export interface EvidenceRef {
  questionId: string;
  optionId: "A" | "B" | "C" | "D";
}

export interface ProfileFact {
  domain: Exclude<(typeof QUESTION_DOMAINS)[number], "aptitude">;
  dimension: string;
  label: string;
  statement: string;
  evidence: EvidenceRef[];
}

export interface ProfileAnalysisRequest {
  system: string;
  promptVersion: string;
  student: AnonymousStudent;
  answers: { questionId: string; domain: string; question: string; optionId: string | null; answer: string | null }[];
  /** Evidence-backed facts computed by the application. */
  facts: ProfileFact[];
}

export interface CareerExplanationRequest {
  system: string;
  promptVersion: string;
  student: AnonymousStudent;
  careers: { careerId: string; name: string; supportingPoints: string[]; openPoints: string[] }[];
}

export interface RoadmapDraftPhase {
  key: (typeof PHASE_KEYS)[number];
  objective: string;
  duration: string;
  skills: string[];
  activities: string[];
  projects: string[];
  milestones: string[];
  alternatives: string[];
  resourceIds: string[];
}

export interface RoadmapRequest {
  system: string;
  promptVersion: string;
  student: AnonymousStudent;
  careerName: string;
  startingPoint: string;
  /** A complete, personalised draft the model may rewrite. */
  draft: RoadmapDraftPhase[];
  approvedResourceIds: string[];
}

const text = (max: number) => z.string().trim().min(1).max(max);

/** Response schemas. Anything that does not match is rejected. */
export const profileAnalysisResponseSchema = z.strictObject({
  summary: text(900),
  observations: z
    .array(
      z.strictObject({
        domain: z.enum(QUESTION_DOMAINS).exclude(["aptitude"]),
        label: text(120),
        statement: text(500),
        evidence: z.array(z.strictObject({ questionId: text(64), optionId: optionIdSchema })).min(1).max(12),
      }),
    )
    .max(12),
});
export type ProfileAnalysisResponse = z.infer<typeof profileAnalysisResponseSchema>;

export const careerExplanationResponseSchema = z.strictObject({
  explanations: z.array(z.strictObject({ careerId: text(64), reasons: z.array(text(320)).min(1).max(4) })).max(10),
});

export const roadmapResponseSchema = z.strictObject({
  phases: z
    .array(
      z.strictObject({
        key: z.enum(PHASE_KEYS),
        objective: text(400),
        duration: text(80),
        skills: z.array(text(400)).min(1).max(10),
        activities: z.array(text(400)).min(1).max(10),
        projects: z.array(text(400)).max(8),
        milestones: z.array(text(400)).min(1).max(8),
        alternatives: z.array(text(400)).max(8),
        resourceIds: z.array(text(64)).max(8),
      }),
    )
    .length(PHASE_KEYS.length),
});
export type RoadmapResponse = z.infer<typeof roadmapResponseSchema>;
