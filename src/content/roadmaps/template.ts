import type { LearningMethodId, ConstraintId, StudyTimeId } from "@/content/competencies/vocabulary";
import type { PhaseKey } from "@/contracts/roadmap";

/** Wording used by the roadmap generator. Edit freely; no code changes needed. */
export const PHASE_COPY: Record<PhaseKey, { title: string; objective: string; duration: string }> = {
  explore: { title: "Career exploration", objective: "Find out what {career} work is really like before committing to it.", duration: "Next 30 days" },
  foundation: { title: "Foundational skill development", objective: "Build the first skills {career} relies on, through small projects.", duration: "Next 3–6 months" },
  school: { title: "School education and subject selection", objective: "Make school choices that keep this path, and its alternatives, open.", duration: "Through Class 12" },
  higher_education: { title: "Higher education or vocational pathway", objective: "Compare study routes into {career} using official, current information.", duration: "After Class 12" },
  professional: { title: "Professional skill development", objective: "Grow from school-level basics to skills used at work.", duration: "During further study" },
  career_entry: { title: "Career entry preparation", objective: "Prepare evidence of your work and look for a first opportunity.", duration: "Final year of study and after" },
};

export const FOUNDATION_DURATION: Record<StudyTimeId, string> = {
  under_2: "About 6 months at a gentle pace",
  "2_to_4": "About 4–6 months",
  "4_to_7": "About 3–5 months",
  over_7: "About 3 months, then go further",
};

export const METHOD_ACTIVITY: Record<LearningMethodId, string> = {
  project_based: "Pick one small project and learn each step as you need it.",
  videos: "Watch a short demonstration, then repeat it yourself the same day.",
  reading: "Read one short lesson at a time and keep notes in your own words.",
  hands_on: "Practise with real materials or a simulator after each new idea.",
  group_study: "Form a small study group that meets once a week.",
  guided: "Ask a teacher or mentor to check your progress every two weeks.",
  self_paced: "Set your own weekly goal and review it each weekend.",
  practice: "Do short practice tasks on fixed days each week.",
};

export const CONSTRAINT_ACTIVITY: Record<ConstraintId, string> = {
  limited_time: "Plan two short sessions a week rather than one long one.",
  shared_device: "Book fixed computer slots and prepare on paper beforehand.",
  phone_only: "Choose phone-friendly lessons, and use a school or library computer for projects.",
  rare_device_access: "Ask about the school computer lab or a library; practise ideas on paper in between.",
  limited_internet: "Download or borrow materials when you can, and use textbooks offline.",
  limited_guidance: "Ask a subject teacher or a senior student to be a check-in person.",
};
