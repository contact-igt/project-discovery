import {
  STREAM_LABELS,
  SUBJECT_LABELS,
  type SkillId,
} from "@/content/competencies/vocabulary";
import { RESOURCE_BY_ID } from "@/content/careers/resources";
import { CONSTRAINT_ACTIVITY, FOUNDATION_DURATION, METHOD_ACTIVITY, PHASE_COPY } from "@/content/roadmaps/template";
import type { RoadmapDraftPhase } from "@/ai/schemas";
import type { CareerProfile } from "@/contracts/career";
import type { SkillRecord, UnifiedStudentProfile } from "@/contracts/profile";
import type { Recommendation } from "@/contracts/recommendation";
import { PHASE_KEYS, type PhaseKey, type Roadmap } from "@/contracts/roadmap";
import { unique } from "@/lib/math";
import { formatList } from "@/lib/text";

export interface RoadmapDraft {
  startingPoint: Roadmap["startingPoint"];
  shortTermPlan: string[];
  phases: RoadmapDraftPhase[];
}

const cap = (items: string[], max: number) => unique(items).slice(0, max);

/**
 * Deterministic, personalised roadmap. It is the draft given to the AI provider
 * and the fallback whenever the provider fails or returns something invalid.
 */
export function buildTemplateRoadmap(
  profile: UnifiedStudentProfile,
  career: CareerProfile,
  recommendation: Recommendation,
): RoadmapDraft {
  const { grade } = profile.studentContext;
  const { academics, learningWillingness } = profile;
  const template = career.roadmapTemplate;
  const skills = new Map<SkillId, SkillRecord>(
    [...profile.skills.technicalSkills, ...profile.skills.nonTechnicalSkills].map((s) => [s.skillId, s]),
  );
  const technical = (Object.entries(career.technicalSkills) as [SkillId, number][])
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => skills.get(id)!);

  const experienced = technical.filter((s) => s.relationship.startsWith("HAS_"));
  const keen = technical.filter((s) => !experienced.includes(s) && (s.learningWillingness ?? 0) >= 60);
  const hesitant = technical.filter((s) => s.learningWillingness !== null && s.learningWillingness <= 25);
  const open = technical.filter((s) => !experienced.includes(s) && !keen.includes(s) && !hesitant.includes(s));

  const skillAdvice = [
    ...experienced.map((s) => `Stretch your existing ${s.label.toLowerCase()} with a harder, self-chosen task`),
    ...keen.map((s) =>
      s.exposure === "NEVER_TRIED"
        ? `Start ${s.label.toLowerCase()} from the very basics (you said you are keen)`
        : `Develop ${s.label.toLowerCase()} step by step (you said you are keen)`,
    ),
    ...hesitant.map((s) => `Try a short taster of ${s.label.toLowerCase()} before deciding how much it matters to you`),
    ...open.map((s) => (s.exposure === "NEVER_TRIED" ? `Try ${s.label.toLowerCase()} for the first time` : `Explore ${s.label.toLowerCase()}`)),
  ];

  const methods = learningWillingness.preferredLearningMethods.map((m) => METHOD_ACTIVITY[m.method]);
  const constraints = learningWillingness.learningConstraints.map((c) => CONSTRAINT_ACTIVITY[c.constraint]);
  const habits = cap([...methods.slice(0, 2), ...constraints], 4);

  const interests = recommendation.matchingInterests.map((i) => i.toLowerCase());
  const resources = career.resourceIds.filter((id) => RESOURCE_BY_ID.has(id));
  const streams = formatList(career.suitableStreams.map((s) => STREAM_LABELS[s]));
  const subjects = formatList(career.academicSubjects.map((s) => SUBJECT_LABELS[s]));
  const favourite = career.academicSubjects.filter((s) => academics.preferredSubjects.includes(s));
  const challenging = career.academicSubjects.filter((s) => academics.challengingSubjects.includes(s));
  const stream = academics.currentStream;
  const streamFits = stream === null || career.suitableStreams.includes(stream);

  const schoolActivities =
    grade <= 10
      ? [
          `Before choosing a Class 11 stream, compare ${streams}.`,
          `Pay particular attention to ${subjects}.`,
          grade === 9 ? "Use Class 9 to try activities widely before narrowing down." : "Prepare for Class 10 board examinations while keeping a weekly exploration slot.",
        ]
      : [
          stream
            ? streamFits
              ? `Your ${STREAM_LABELS[stream]} stream is one of the routes listed for this path. Confirm subject requirements with each institution.`
              : `Your ${STREAM_LABELS[stream]} stream may not lead directly to ${career.name}. Check official eligibility, and ask about bridge or alternative routes.`
            : `Check that your subjects fit one of: ${streams}.`,
          `Strengthen ${subjects} where you study them.`,
          grade === 12 ? "List application and entrance timelines from official websites now." : "Shortlist study options before Class 12 begins.",
        ];
  if (favourite.length) schoolActivities.push(`Build on your interest in ${formatList(favourite.map((s) => SUBJECT_LABELS[s]))}.`);
  if (challenging.length) schoolActivities.push(`Plan extra support for ${formatList(challenging.map((s) => SUBJECT_LABELS[s]))}; finding it hard now does not rule this path out.`);

  const make = (key: PhaseKey, parts: Omit<RoadmapDraftPhase, "key" | "objective" | "duration"> & { duration?: string }): RoadmapDraftPhase => ({
    key,
    objective: PHASE_COPY[key].objective.replace("{career}", career.name),
    ...parts,
    duration: parts.duration ?? PHASE_COPY[key].duration,
  });

  const phases: Record<PhaseKey, RoadmapDraftPhase> = {
    explore: make("explore", {
      skills: cap([...skillAdvice.slice(0, 2), "Asking questions and noting what you enjoy"], 3),
      activities: cap(
        [
          ...template.explorationActivities,
          interests.length ? `Look for how ${formatList(interests.slice(0, 2))} show up in this work.` : "Notice which parts of this work make you curious.",
          ...habits.slice(0, 1),
        ],
        5,
      ),
      projects: [career.beginnerActivities[0]!],
      milestones: [
        "Complete one beginner activity",
        "Write down three things you liked and one you did not",
        "Talk to one person who knows this field, with a trusted adult's guidance",
      ],
      alternatives: recommendation.alternatives.slice(0, 3).map((a) => `Also explore ${a.careerName}`),
      resourceIds: resources.slice(0, 2),
    }),
    foundation: make("foundation", {
      duration: learningWillingness.studyTime ? FOUNDATION_DURATION[learningWillingness.studyTime] : undefined,
      skills: cap([...skillAdvice, ...(experienced.length ? [] : template.foundationSkills)], 6),
      activities: cap([...habits, ...career.beginnerActivities.slice(1)], 6),
      projects: experienced.length >= 2 ? [template.professionalProjects[0]!, template.foundationProjects[1]!] : template.foundationProjects.slice(0, 3),
      milestones: [
        keen[0] ? `Finish a first beginner unit in ${keen[0].label.toLowerCase()}` : "Finish a first beginner unit in one key skill",
        "Complete one project and show it to someone for feedback",
        "Decide whether you want to continue, adjust or switch direction",
      ],
      alternatives: template.alternativePathways.slice(0, 1),
      resourceIds: resources,
    }),
    school: make("school", {
      skills: cap([subjects ? `Core understanding in ${subjects}` : "Core school subjects", "Study planning"], 3),
      activities: cap(schoolActivities, 6),
      projects: [`A school project that connects to ${career.name}`],
      milestones: [
        grade <= 10 ? "Choose a stream after discussing options with family and a teacher" : "Confirm subject eligibility from official sources",
        "Review this roadmap at the end of the school year",
      ],
      alternatives: streamFits ? [`Related options if subjects change: ${formatList(recommendation.alternatives.slice(0, 3).map((a) => a.careerName))}`] : template.alternativePathways.slice(0, 2),
      resourceIds: resources.filter((id) => id === "ncert" || id === "swayam" || id === "khan"),
    }),
    higher_education: make("higher_education", {
      skills: ["Comparing courses and institutions", "Reading official eligibility notices"],
      activities: cap([...career.educationPathways, "Verify current eligibility, fees and dates on official websites before applying."], 6),
      projects: [],
      milestones: ["Shortlist at least two different routes", "Verify requirements for each from an official source"],
      alternatives: template.alternativePathways,
      resourceIds: resources.filter((id) => id === "swayam" || id === "nptel" || id === "ncs"),
    }),
    professional: make("professional", {
      skills: template.professionalSkills,
      activities: ["Join a club, community or supervised placement related to this field", "Ask for feedback on your work regularly"],
      projects: template.professionalProjects,
      milestones: ["Complete a substantial project", "Gain one supervised, real-world experience"],
      alternatives: template.alternativePathways.slice(0, 2),
      resourceIds: resources.slice(-2),
    }),
    career_entry: make("career_entry", {
      skills: ["Presenting your work honestly", "Interview and communication practice"],
      activities: template.entrySteps,
      projects: ["A portfolio or record that shows what you can do"],
      milestones: ["Prepare your portfolio or record of work", "Apply for first opportunities and note what you learn"],
      alternatives: recommendation.alternatives.slice(0, 3).map((a) => `A related path: ${a.careerName}`),
      resourceIds: resources.includes("ncs") ? ["ncs"] : [],
    }),
  };

  const strengths = cap(
    [
      ...experienced.map((s) => `Existing experience: ${s.label}`),
      ...recommendation.relevantAbilities.map((a) => `Answered ${a.toLowerCase()} questions well`),
      ...recommendation.matchingInterests.slice(0, 3).map((i) => `Interest shown: ${i}`),
    ],
    6,
  );
  const toDevelop = cap(recommendation.developmentOpportunities, 5);
  const codingLike = technical[0];
  const summary = [
    `Class ${grade} student exploring ${career.name}.`,
    codingLike
      ? experienced.includes(codingLike)
        ? `You already have experience in ${codingLike.label.toLowerCase()}.`
        : codingLike.exposure === "NEVER_TRIED"
          ? `${codingLike.label} is new to you${keen.includes(codingLike) ? ", and you are keen to learn it" : ""}.`
          : keen.includes(codingLike)
            ? `You are keen to learn ${codingLike.label.toLowerCase()}.`
            : `${codingLike.label} has not been explored fully yet.`
      : "",
  ].filter(Boolean).join(" ");

  return {
    startingPoint: {
      summary,
      strengths,
      toDevelop,
      learningNotes: habits,
    },
    shortTermPlan: [
      `Week 1: ${template.explorationActivities[0]}`,
      `Week 2: ${career.beginnerActivities[0]}`,
      `Week 3: ${skillAdvice[0] ?? template.foundationSkills[0]}`,
      "Week 4: Review what you enjoyed and decide your next step",
    ],
    phases: PHASE_KEYS.map((key) => phases[key]),
  };
}
