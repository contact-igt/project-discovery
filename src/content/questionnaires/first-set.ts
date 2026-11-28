import "server-only";
import {
  type InterestId,
  type LearningDomainId,
  type TraitId,
  type ValueId,
} from "@/content/competencies/vocabulary";
import { APTITUDE_QUESTIONS } from "@/content/aptitude/first-set";
import type { QuestionDefinition, Signal } from "@/contracts/question";
import { defineQuestion } from "./builders";

/**
 * THE FIRST (AND CURRENTLY ONLY) QUESTION SET.
 *
 * To change a question, edit the text or the signals below. Signals say what a
 * chosen option counts as; they stay on the server. Ids must stay unique.
 * Order of the assessment is set by `FIRST_SET_ORDER` at the bottom.
 */
const likes = (...ids: InterestId[]): Signal[] => ids.map((id) => ({ kind: "interest", id }));
const trait = (id: TraitId): Signal[] => [{ kind: "trait", trait: id }];
const values = (...ids: ValueId[]): Signal[] => ids.map((id) => ({ kind: "value", id }));
const keen = (...domains: LearningDomainId[]): Signal[] =>
  domains.map((domain) => ({ kind: "willingness", domain, value: 90 }));

const INTEREST_QUESTIONS = [
  defineQuestion({
    id: "INT_001", domain: "interest", dimension: "general", type: "scenario",
    question: "Your school is organising an innovation exhibition. Which activity would you prefer?",
    options: [
      ["Building a working electronic model", likes("electronics", "engineering", "robotics", "technology")],
      ["Designing the exhibition poster and presentation", likes("creative_design", "media", "marketing")],
      ["Researching the science behind the project", likes("science", "research")],
      ["Managing the team and presenting the idea", likes("entrepreneurship", "business")],
    ],
  }),
  defineQuestion({
    id: "INT_002", domain: "interest", dimension: "general", type: "preference",
    question: "A free Saturday skills camp offers four workshops. Which one would you pick?",
    options: [
      ["Writing a small computer program that does something useful", likes("programming", "technology", "artificial_intelligence")],
      ["Learning first aid and how the body stays healthy", likes("healthcare", "science")],
      ["Running a pretend shop and tracking its money", likes("business", "finance", "entrepreneurship")],
      ["Helping younger students understand a topic", likes("teaching", "social_service")],
    ],
  }),
  defineQuestion({
    id: "INT_003", domain: "interest", dimension: "general", type: "scenario",
    question: "Your class is improving something in school. Which part would you volunteer for?",
    options: [
      ["Interviewing people and writing up their stories", likes("writing", "media")],
      ["Debating what rules would be fair for everyone", likes("law", "social_service")],
      ["Sketching a better layout for a classroom or library", likes("architecture", "creative_design")],
      ["Studying survey results to spot patterns", likes("data", "mathematics")],
    ],
  }),
  defineQuestion({
    id: "INT_004", domain: "interest", dimension: "general", type: "preference",
    question: "A neighbourhood group asks students for help. Which request sounds most appealing?",
    options: [
      ["Setting up a simple website or sign-up form for them", likes("technology", "programming")],
      ["Spending time with people who need care and support", likes("healthcare", "social_service")],
      ["Designing posters and publicity for a community event", likes("creative_design", "marketing", "media")],
      ["Fixing or assembling things for the community hall", likes("practical_vocational", "engineering", "electronics")],
    ],
  }),
];

const PERSONALITY_QUESTIONS = [
  defineQuestion({
    id: "PER_001", domain: "personality", dimension: "problem_solving", type: "scenario",
    question: "Your group's science model stops working the day before display. What do you do first?",
    options: [
      ["Check each part in turn to locate the fault", trait("analytical_breakdown")],
      ["Try different quick fixes and see what works", trait("experimentation")],
      ["Talk it through with the group", trait("discussion_based")],
      ["Look at how a similar model was made", trait("learns_from_examples")],
    ],
  }),
  defineQuestion({
    id: "PER_002", domain: "personality", dimension: "teamwork", type: "scenario",
    question: "In a group assignment, which role do you naturally drift towards?",
    options: [
      ["Building ideas together with everyone", trait("collaborative")],
      ["Helping whoever is stuck", trait("supportive")],
      ["Keeping track of who is doing what", trait("coordinating")],
      ["Taking one part and completing it well", trait("solo_contributor")],
    ],
  }),
];

const SKILL_QUESTIONS = [
  defineQuestion({
    id: "SKL_001", domain: "skill", dimension: "programming", type: "exposure",
    question: "How much have you tried writing code, including block coding such as Scratch?",
    options: [
      ["I have never tried it", [{ kind: "exposure", skillId: "programming", level: "NEVER_TRIED" }]],
      ["I have tried it once or a few times", [{ kind: "exposure", skillId: "programming", level: "LIMITED_EXPOSURE" }]],
      ["I do it fairly regularly", [{ kind: "exposure", skillId: "programming", level: "REGULAR_EXPOSURE" }]],
      ["I have completed a project using it", [{ kind: "exposure", skillId: "programming", level: "PROJECT_EXPERIENCE" }]],
    ],
  }),
];

const LEARNING_QUESTIONS = [
  defineQuestion({
    id: "LRN_001", domain: "learning_willingness", dimension: "programming", type: "self_report",
    question: "If a friendly beginner programme were available, how would you feel about learning to code from the very basics?",
    options: [
      ["Very keen — I would like to start", [{ kind: "willingness", domain: "programming", value: 95 }]],
      ["Keen if someone guides me", [{ kind: "willingness", domain: "programming", value: 75 }]],
      ["Unsure — I might try a little", [{ kind: "willingness", domain: "programming", value: 48 }]],
      ["Not something I want to learn right now", [{ kind: "willingness", domain: "programming", value: 15 }]],
    ],
  }),
  // "Pick one to learn": only the chosen areas gain evidence; the rest stay unknown, never zero.
  defineQuestion({
    id: "LRN_002", domain: "learning_willingness", dimension: "new_skill", type: "preference",
    question: "You can learn one new thing from scratch this term. Which would you pick?",
    options: [
      ["Design tools for posters or app screens", keen("design", "creative")],
      ["Science through experiments", keen("science", "research")],
      ["How a small business and its money work", keen("business", "finance", "marketing")],
      ["Building and repairing things with tools", keen("engineering", "practical")],
    ],
  }),
  defineQuestion({
    id: "LRN_003", domain: "learning_willingness", dimension: "practice", type: "preference",
    question: "Which skill would you be willing to practise every week, even when it feels hard?",
    options: [
      ["Speaking and writing clearly", keen("communication")],
      ["Maths ideas that stretch me", keen("mathematics")],
      ["Investigating a question properly", keen("research")],
      ["Using computers and digital tools well", keen("technology")],
    ],
  }),
];

const ACADEMIC_QUESTIONS = [
  defineQuestion({
    id: "ACA_001", domain: "academics", dimension: "learning_style", type: "preference",
    question: "Your teacher offers four ways to study a new topic. Which would you choose?",
    options: [
      ["Do an experiment or activity", [{ kind: "academic_style", value: "practical" }, { kind: "learning_method", method: "hands_on" }]],
      ["Understand the theory and make notes", [{ kind: "academic_style", value: "theoretical" }, { kind: "learning_method", method: "reading" }]],
      ["Make a small project that uses both theory and practice", [{ kind: "academic_style", value: "balanced" }, { kind: "learning_method", method: "project_based" }]],
      ["Watch a demonstration, then try it myself", [{ kind: "academic_style", value: "practical" }, { kind: "learning_method", method: "videos" }]],
    ],
  }),
];

const VALUE_QUESTIONS = [
  defineQuestion({
    id: "VAL_001", domain: "career_values", dimension: "priorities", type: "preference",
    question: "Imagine future work you would feel proud of. What matters most in it?",
    options: [
      ["Making something original", values("creativity", "innovation")],
      ["Helping people or my community", values("social_contribution", "working_with_people")],
      ["Discovering something new", values("research", "innovation")],
      ["Having security and a steady income", values("financial_stability", "structured_environment")],
    ],
  }),
];

const ALL: QuestionDefinition[] = [
  ...INTEREST_QUESTIONS,
  ...PERSONALITY_QUESTIONS,
  ...SKILL_QUESTIONS,
  ...LEARNING_QUESTIONS,
  ...ACADEMIC_QUESTIONS,
  ...VALUE_QUESTIONS,
  ...APTITUDE_QUESTIONS,
];

/** The order a student sees. Domains are mixed so the set does not feel repetitive. */
export const FIRST_SET_ORDER = [
  "INT_001", "LOG_001", "PER_001", "SKL_001",
  "INT_002", "NUM_001", "LRN_001", "ACA_001",
  "INT_003", "LOG_002", "LRN_002", "PER_002",
  "INT_004", "NUM_002", "LRN_003", "VAL_001",
] as const;

export function getFirstSet(): QuestionDefinition[] {
  return FIRST_SET_ORDER.map((id) => {
    const question = ALL.find((q) => q.id === id);
    if (!question) throw new Error(`Question ${id} is listed in FIRST_SET_ORDER but not defined`);
    return question;
  });
}
