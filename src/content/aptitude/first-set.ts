import "server-only";
import { QUESTION_VERSION } from "@/content/questionnaires/builders";
import type { AptitudeCompetency } from "@/content/competencies/vocabulary";
import { OPTION_IDS, questionDefinitionSchema, type OptionId } from "@/contracts/question";

/**
 * Reviewed objective items with server-side answer keys.
 * Add an item only after a second person has checked its key.
 * The AI never writes scored questions.
 */
function item(
  id: string,
  competency: AptitudeCompetency,
  difficulty: 1 | 2 | 3,
  question: string,
  options: [string, string, string, string],
  correctOption: OptionId,
  explanation: string,
) {
  return questionDefinitionSchema.parse({
    id,
    domain: "aptitude",
    dimension: competency,
    type: "objective",
    question,
    options: options.map((label, i) => ({ id: OPTION_IDS[i], label })),
    source: "approved_bank",
    required: false,
    version: QUESTION_VERSION,
    signals: { A: [], B: [], C: [], D: [] },
    answerKey: { correctOption, explanation, difficulty, competency, skillId: null },
    grades: [9, 10, 11, 12],
  });
}

export const APTITUDE_QUESTIONS = [
  item("LOG_001", "logical", 1, "Riya is taller than Sam. Sam is taller than Meena. Who is the shortest?",
    ["Riya", "Sam", "Meena", "It cannot be worked out"], "C", "Riya > Sam > Meena, so Meena is shortest."),
  item("LOG_002", "logical", 2, "If it rains, the match is cancelled. The match was not cancelled. What follows?",
    ["It rained", "It did not rain", "The match was moved indoors", "Nothing can be concluded"], "B",
    "Rain would have caused cancellation, so it did not rain."),
  item("NUM_001", "numerical", 1, "A notebook costs ₹40. With a 25% discount, what do you pay?",
    ["₹15", "₹25", "₹30", "₹35"], "C", "25% of 40 is 10, so you pay 30."),
  item("NUM_002", "numerical", 2, "A club has boys and girls in the ratio 3 : 5, with 40 members in total. How many are girls?",
    ["15", "24", "25", "30"], "C", "40 ÷ 8 = 5 per part, and 5 × 5 = 25."),
];
