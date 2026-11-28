import type { AIProvider } from "@/ai/providers/ai-provider";
import { CAREER_EXPLORER_SYSTEM_PROMPT, PROMPT_VERSION } from "@/ai/prompts/career-explorer.v1";
import { profileAnalysisResponseSchema, type EvidenceRef, type ProfileFact } from "@/ai/schemas";
import type { AiInterpretation, Evidence, UnifiedStudentProfile } from "@/contracts/profile";
import type { AnswerRecord } from "@/contracts/question";
import type { Logger } from "@/lib/logger";
import { evidenceFrom } from "@/modules/shared/explorer";
import { guardedCall, type AIServiceConfig } from "./guarded-call";
import { anonymise } from "./student";

const refs = (evidence: Evidence[]): EvidenceRef[] =>
  evidence.flatMap((e) => (e.optionId ? [{ questionId: e.questionId, optionId: e.optionId }] : [])).slice(0, 12);

export function profileFacts(profile: UnifiedStudentProfile): ProfileFact[] {
  const interests: ProfileFact[] = profile.interests.domainInterests
    .filter((i) => profile.interests.dominantInterests.includes(i.interestId))
    .map((i) => ({
      domain: "interest",
      dimension: i.interestId,
      label: i.label,
      statement: `You chose ${i.label.toLowerCase()} activities in ${i.evidenceCount} question${i.evidenceCount === 1 ? "" : "s"}${i.needsValidation ? "; more exploration would help confirm it" : ""}.`,
      evidence: refs(i.evidence),
    }));
  const traits: ProfileFact[] = profile.personality.observations.map((o) => ({
    domain: "personality",
    dimension: o.dimension,
    label: o.label,
    statement: o.description,
    evidence: refs(o.evidence),
  }));
  const willingness: ProfileFact[] = profile.learningWillingness.domains
    .filter((d) => d.willingness >= 60)
    .map((d) => ({
      domain: "learning_willingness",
      dimension: d.domain,
      label: d.label,
      statement: `You indicated willingness to learn ${d.label.toLowerCase()}.`,
      evidence: refs(d.evidence),
    }));
  return [...interests, ...traits, ...willingness].filter((f) => f.evidence.length > 0);
}

export class StudentProfileAnalysisService {
  constructor(
    private readonly provider: AIProvider,
    private readonly config: AIServiceConfig,
    private readonly logger: Logger,
  ) {}

  /** Throws `AIResponseError` when no valid response can be obtained. */
  async analyze(sessionId: string, profile: UnifiedStudentProfile, answers: AnswerRecord[]): Promise<AiInterpretation> {
    // Aptitude items are withheld: a model has no role in objective scoring.
    const shared = answers.filter((a) => a.question.type !== "objective");
    const byId = new Map(shared.map((a) => [a.question.id, a]));
    const request = {
      system: CAREER_EXPLORER_SYSTEM_PROMPT,
      promptVersion: PROMPT_VERSION,
      student: anonymise(profile.studentContext),
      answers: shared.map((a) => ({
        questionId: a.question.id,
        domain: a.question.domain,
        question: a.question.question,
        optionId: a.selectedOption?.id ?? null,
        answer: a.selectedOption?.label ?? null,
      })),
      facts: profileFacts(profile),
    };
    const response = await guardedCall({
      task: "profile_analysis",
      sessionId,
      config: this.config,
      logger: this.logger,
      schema: profileAnalysisResponseSchema,
      run: (signal) => this.provider.analyzeProfile(request, { signal }),
      // Every cited answer must really exist in this session.
      check: (value) =>
        value.observations.every((o) =>
          o.evidence.every((e) => byId.get(e.questionId)?.selectedOption?.id === e.optionId),
        ),
    });
    return {
      source: "mock",
      summary: response.summary,
      observations: response.observations.map((o, index) => ({
        id: `ai-${index}`,
        label: o.label,
        description: o.statement,
        evidence: o.evidence.map((e) => evidenceFrom(byId.get(e.questionId)!, "ai_interpretation")),
        basis: "ai_interpretation",
      })),
    };
  }
}
