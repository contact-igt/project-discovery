import { APTITUDE_COMPETENCIES, APTITUDE_LABELS, SKILL_IDS } from "@/content/competencies/vocabulary";
import { ASSESSMENT_RULES } from "@/content/scoring/config";
import type { AiInterpretation, UnifiedStudentProfile } from "@/contracts/profile";
import type { AnswerRecord } from "@/contracts/question";
import type { StudentContext } from "@/contracts/student";
import { CONTRACT_VERSION } from "@/contracts/version";
import { formatList } from "@/lib/text";
import { AcademicExplorerModule } from "@/modules/academics/explorer";
import { AptitudeExplorerModule } from "@/modules/aptitude/explorer";
import { CareerValuesExplorerModule } from "@/modules/career-values/explorer";
import { InterestExplorerModule } from "@/modules/interests/explorer";
import { LearningExplorerModule } from "@/modules/learning/explorer";
import { PersonalityExplorerModule } from "@/modules/personality/explorer";
import type { ExplorationState, Rules } from "@/modules/shared/explorer";
import { SkillExplorerModule } from "@/modules/skills/explorer";

export const EXPLORERS = {
  personality: new PersonalityExplorerModule(),
  interests: new InterestExplorerModule(),
  skills: new SkillExplorerModule(),
  aptitude: new AptitudeExplorerModule(),
  learningWillingness: new LearningExplorerModule(),
  academics: new AcademicExplorerModule(),
  careerValues: new CareerValuesExplorerModule(),
};

export const NO_INTERPRETATION: AiInterpretation = { source: "none", summary: null, observations: [] };

function limitations(state: ExplorationState, profile: Omit<UnifiedStudentProfile, "limitations">): string[] {
  const notes = [
    "This is an exploratory prototype, not a validated psychometric, aptitude or intelligence test.",
    `Results come from one short set of ${state.answers.length} questions, so they are early signals to explore rather than conclusions.`,
  ];
  if (profile.skippedCount > 0) {
    notes.push(`${profile.skippedCount} question${profile.skippedCount === 1 ? " was" : "s were"} skipped and count${profile.skippedCount === 1 ? "s" : ""} as unknown, not as zero.`);
  }
  const unassessed = APTITUDE_COMPETENCIES.filter((c) => profile.aptitude[c] === null).map((c) => APTITUDE_LABELS[c].toLowerCase());
  if (unassessed.length > 0) notes.push(`Not enough questions to assess ${formatList(unassessed)}.`);
  const unknownSkills = profile.skills.unknownSkills.length;
  if (unknownSkills > 0) notes.push(`${unknownSkills} of ${SKILL_IDS.length} skills were not explored. Unknown does not mean weak.`);
  if (profile.interests.dominantInterests.length === 0) notes.push("No interest area stood out clearly yet.");
  if (profile.coverage.personality < 50) notes.push("Very few questions covered working preferences.");
  return notes;
}

/** Deterministically assembles the unified profile from the session's evidence. */
export function buildProfile(input: {
  context: StudentContext;
  answers: AnswerRecord[];
  now: Date;
  rules?: Rules;
  interpretation?: AiInterpretation;
}): UnifiedStudentProfile {
  const state: ExplorationState = { context: input.context, answers: input.answers, rules: input.rules ?? ASSESSMENT_RULES };
  const profile: Omit<UnifiedStudentProfile, "limitations"> = {
    version: CONTRACT_VERSION,
    generatedAt: input.now.toISOString(),
    studentContext: input.context,
    personality: EXPLORERS.personality.build(state),
    interests: EXPLORERS.interests.build(state),
    skills: EXPLORERS.skills.build(state),
    aptitude: EXPLORERS.aptitude.build(state),
    learningWillingness: EXPLORERS.learningWillingness.build(state),
    academics: EXPLORERS.academics.build(state),
    careerValues: EXPLORERS.careerValues.build(state),
    contradictions: Object.values(EXPLORERS).flatMap((m) => m.contradictions(state)),
    coverage: {
      personality: EXPLORERS.personality.coverage(state),
      interests: EXPLORERS.interests.coverage(state),
      skills: EXPLORERS.skills.coverage(state),
      aptitude: EXPLORERS.aptitude.coverage(state),
      learningWillingness: EXPLORERS.learningWillingness.coverage(state),
      academics: EXPLORERS.academics.coverage(state),
      careerValues: EXPLORERS.careerValues.coverage(state),
    },
    aiInterpretation: input.interpretation ?? NO_INTERPRETATION,
    answeredCount: input.answers.filter((a) => !a.skipped).length,
    skippedCount: input.answers.filter((a) => a.skipped).length,
  };
  return { ...profile, limitations: limitations(state, profile) };
}
