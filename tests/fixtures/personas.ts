import { getFirstSet } from "@/content/questionnaires/first-set";
import type { OptionId, SubmittedAnswer } from "@/contracts/question";
import type { StudentContext } from "@/contracts/student";

/** Synthetic students only. `answers` maps question id to option, null = skip. */
export interface Persona {
  key: string;
  context: StudentContext;
  answers: Record<string, OptionId | null>;
}

const context = (over: Partial<StudentContext>): StudentContext => ({
  demoName: "Demo Student",
  grade: 10,
  educationBoard: "State Board",
  stream: null,
  preferredSubjects: ["mathematics"],
  challengingSubjects: [],
  careerInterests: [],
  unsureAboutCareer: true,
  preferredLanguage: "en",
  ...over,
});

/** Correct options for the four objective items, for readable fixtures. */
const ALL_CORRECT = { LOG_001: "C", LOG_002: "B", NUM_001: "C", NUM_002: "C" } as const;

export const PERSONAS = {
  techNoCoding: {
    key: "techNoCoding",
    context: context({ demoName: "Arun Demo", preferredSubjects: ["mathematics", "computer_science"] }),
    answers: {
      ...ALL_CORRECT,
      INT_001: "A", INT_002: "A", INT_003: "D", INT_004: "A",
      PER_001: "A", PER_002: "D", SKL_001: "A",
      LRN_001: "A", LRN_002: "D", LRN_003: "D", ACA_001: "C", VAL_001: "C",
    },
  },
  creativeDesign: {
    key: "creativeDesign",
    context: context({ demoName: "Meera Demo", grade: 9, preferredSubjects: ["art", "english"], challengingSubjects: ["mathematics"] }),
    answers: {
      LOG_001: "C", LOG_002: "A", NUM_001: "B", NUM_002: "C",
      INT_001: "B", INT_002: "D", INT_003: "C", INT_004: "C",
      PER_001: "D", PER_002: "A", SKL_001: "B",
      LRN_001: "C", LRN_002: "A", LRN_003: "A", ACA_001: "C", VAL_001: "A",
    },
  },
  businessMarketing: {
    key: "businessMarketing",
    context: context({ demoName: "Kavin Demo", grade: 11, stream: "commerce", educationBoard: "CBSE", preferredSubjects: ["commerce", "economics", "english"] }),
    answers: {
      ...ALL_CORRECT, LOG_002: "D",
      INT_001: "D", INT_002: "C", INT_003: "A", INT_004: "C",
      PER_001: "C", PER_002: "C", SKL_001: "A",
      LRN_001: "D", LRN_002: "C", LRN_003: "A", ACA_001: "D", VAL_001: "A",
    },
  },
  healthcareScience: {
    key: "healthcareScience",
    context: context({ demoName: "Divya Demo", grade: 11, stream: "science_biology", preferredSubjects: ["biology", "chemistry"] }),
    answers: {
      ...ALL_CORRECT, NUM_002: "B",
      INT_001: "C", INT_002: "B", INT_003: "B", INT_004: "B",
      PER_001: "A", PER_002: "B", SKL_001: "A",
      LRN_001: "C", LRN_002: "B", LRN_003: "C", ACA_001: "A", VAL_001: "B",
    },
  },
  practicalEngineering: {
    key: "practicalEngineering",
    context: context({ demoName: "Surya Demo", grade: 10, preferredSubjects: ["physics", "mathematics"] }),
    answers: {
      ...ALL_CORRECT, LOG_001: "A",
      INT_001: "A", INT_002: null, INT_003: "C", INT_004: "D",
      PER_001: "B", PER_002: "D", SKL_001: "B",
      LRN_001: "C", LRN_002: "D", LRN_003: "B", ACA_001: "A", VAL_001: "D",
    },
  },
  skilledButUninterested: {
    key: "skilledButUninterested",
    context: context({ demoName: "Nila Demo", grade: 12, stream: "humanities", preferredSubjects: ["social_science", "english", "history"] }),
    answers: {
      ...ALL_CORRECT,
      INT_001: "D", INT_002: "D", INT_003: "B", INT_004: "B",
      PER_001: "C", PER_002: "B", SKL_001: "D",
      LRN_001: "D", LRN_002: "C", LRN_003: "A", ACA_001: "B", VAL_001: "B",
    },
  },
  undecided: {
    key: "undecided",
    context: context({ demoName: "Ravi Demo", grade: 9, preferredSubjects: ["science", "social_science"] }),
    answers: {
      LOG_001: "D", LOG_002: "A", NUM_001: "A", NUM_002: "D",
      INT_001: "C", INT_002: "D", INT_003: "A", INT_004: "D",
      PER_001: "D", PER_002: "B", SKL_001: "B",
      LRN_001: "C", LRN_002: "B", LRN_003: "C", ACA_001: "C", VAL_001: "D",
    },
  },
  incomplete: {
    key: "incomplete",
    context: context({ demoName: "Tara Demo", grade: 9, preferredSubjects: ["english"] }),
    answers: {
      LOG_001: null, LOG_002: null, NUM_001: "C", NUM_002: null,
      INT_001: "A", INT_002: null, INT_003: null, INT_004: null,
      PER_001: null, PER_002: null, SKL_001: "A",
      LRN_001: "D", LRN_002: null, LRN_003: null, ACA_001: null, VAL_001: null,
    },
  },
} satisfies Record<string, Persona>;

export function answersFor(persona: Persona): SubmittedAnswer[] {
  return getFirstSet().map((q) => {
    const selectedOptionId = persona.answers[q.id] ?? null;
    return { questionId: q.id, selectedOptionId, skipped: selectedOptionId === null };
  });
}
