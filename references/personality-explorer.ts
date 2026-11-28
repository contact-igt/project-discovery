
import OpenAI from "openai";
import { randomUUID } from "crypto";

// ============================================================
// TYPES
// ============================================================

type QuestionOption = {
    id: string;
    label: string;
};

type Question = {
    id: string;
    dimension: string;
    question: string;
    options: QuestionOption[];
};

type SubmittedAnswer = {
    questionId: string;
    selectedOptionId: string;
};

type AnswerRecord = {
    iteration: number;
    question: Question;
    selectedOption: QuestionOption;
};

type PersonalityObservation = {
    trait: string;
    dimension: string;
    description: string;
    evidence: string[];
    confidence: number;
    needsValidation: boolean;
};

type PersonalityProfileData = {
    summary: string;
    observations: PersonalityObservation[];
    interests: string[];
    motivations: string[];
    values: string[];
    strengths: string[];
    potentialBlindSpots: string[];
    contradictions: {
        description: string;
        evidence: string[];
        resolved: boolean;
    }[];
    unexploredDimensions: string[];
};

type Coverage = Record<string, number>;

type SessionStatus =
    | "IN_PROGRESS"
    | "COMPLETED";

type Session = {
    id: string;
    status: SessionStatus;
    iteration: number;
    maxIterations: number;
    currentQuestions: Question[];
    answers: AnswerRecord[];
    profile: PersonalityProfileData | null;
    coverage: Coverage;
};

type LLMAnalysis = {
    analysis: string;
    strategy: "CONTINUE" | "COMPLETE";
    questions: Question[];
    profile: PersonalityProfileData;
    coverage: Coverage;
};

type SessionResponse = {
    sessionId: string;
    status: SessionStatus;
    iteration: number;
    maxIterations: number;
    questions: Question[];
    profile?: PersonalityProfileData;
    coverage?: Coverage;
};

// ============================================================
// PERSONALITY EXPLORER
// ============================================================

export class PersonalityExplorer {

    private readonly openai: OpenAI;

    private readonly model: string;

    private readonly maxIterations: number;

    private readonly questionsPerIteration: number;

    private readonly sessions = new Map<string, Session>();

    constructor(config?: {
        apiKey?: string;
        model?: string;
        maxIterations?: number;
        questionsPerIteration?: number;
    }) {

        this.openai = new OpenAI({
            apiKey: config?.apiKey ?? process.env.OPENAI_API_KEY
        });

        this.model = config?.model ?? "gpt-4.1";

        this.maxIterations = config?.maxIterations ?? 5;

        this.questionsPerIteration =
            config?.questionsPerIteration ?? 4;
    }

    // ========================================================
    // 1. PERSONALITY DIMENSIONS
    // ========================================================

    private readonly dimensions = [
        "temperament",
        "cognitive_style",
        "emotional_patterns",
        "social_orientation",
        "relationships",
        "values_and_morality",
        "motivation_and_ambition",
        "risk_tolerance",
        "lifestyle",
        "conflict_resolution",
        "curiosity_and_learning",
        "self_awareness",
        "worldview",
        "creativity",
        "adaptability",
        "resilience",
        "communication_style",
        "personal_identity"
    ];

    // ========================================================
    // 2. INITIAL QUESTION BANK
    // ========================================================

    private readonly initialQuestions: Question[] = [

        {
            id: "Q1",
            dimension: "temperament",
            question:
                "When you enter an unfamiliar environment where you don't know anyone, what do you naturally do?",
            options: [
                { id: "A", label: "Start conversations and introduce myself" },
                { id: "B", label: "Observe people before engaging" },
                { id: "C", label: "Find one or two people to connect with" },
                { id: "D", label: "Prefer keeping to myself" }
            ]
        },

        {
            id: "Q2",
            dimension: "cognitive_style",
            question:
                "When faced with a complicated problem, what is your natural approach?",
            options: [
                { id: "A", label: "Break it down logically and systematically" },
                { id: "B", label: "Experiment and explore unconventional solutions" },
                { id: "C", label: "Discuss it with others to gain perspectives" },
                { id: "D", label: "Trust my intuition and experience" }
            ]
        },

        {
            id: "Q3",
            dimension: "social_orientation",
            question:
                "Which social environment would make you happiest?",
            options: [
                { id: "A", label: "Large gatherings with lots of people" },
                { id: "B", label: "Small groups of close friends" },
                { id: "C", label: "One-on-one conversations" },
                { id: "D", label: "Spending time alone or with very few people" }
            ]
        },

        {
            id: "Q4",
            dimension: "emotional_patterns",
            question:
                "When something deeply upsets you, how do you usually respond?",
            options: [
                { id: "A", label: "Talk about it immediately" },
                { id: "B", label: "Process it privately before discussing it" },
                { id: "C", label: "Distract myself and move forward" },
                { id: "D", label: "Seek support from someone I trust" }
            ]
        },

        {
            id: "Q5",
            dimension: "motivation_and_ambition",
            question:
                "What would make you feel that you have lived a successful life?",
            options: [
                { id: "A", label: "Financial independence and security" },
                { id: "B", label: "Achieving something exceptional" },
                { id: "C", label: "Meaningful relationships and experiences" },
                { id: "D", label: "Continuous personal growth and fulfilment" }
            ]
        },

        {
            id: "Q6",
            dimension: "risk_tolerance",
            question:
                "You have a stable life but an opportunity arises that could significantly improve your future, with a substantial chance of failure. What do you do?",
            options: [
                { id: "A", label: "Take the opportunity despite the uncertainty" },
                { id: "B", label: "Evaluate the risks before deciding" },
                { id: "C", label: "Avoid risking what I have already built" },
                { id: "D", label: "Look for a way to experiment without risking everything" }
            ]
        },

        {
            id: "Q7",
            dimension: "values_and_morality",
            question:
                "If telling someone the truth could hurt their feelings, what would you generally do?",
            options: [
                { id: "A", label: "Tell the truth regardless" },
                { id: "B", label: "Be honest but communicate sensitively" },
                { id: "C", label: "Withhold certain details to protect them" },
                { id: "D", label: "Assess the situation before deciding" }
            ]
        },

        {
            id: "Q8",
            dimension: "conflict_resolution",
            question:
                "During a disagreement with someone close to you, what matters most?",
            options: [
                { id: "A", label: "Reaching the correct conclusion" },
                { id: "B", label: "Making sure both people feel understood" },
                { id: "C", label: "Resolving the issue quickly" },
                { id: "D", label: "Taking time to cool down before discussing it" }
            ]
        },

        {
            id: "Q9",
            dimension: "curiosity_and_learning",
            question:
                "Which activity are you most likely to spend hours doing without noticing time passing?",
            options: [
                { id: "A", label: "Learning how something works" },
                { id: "B", label: "Creating, designing or building something" },
                { id: "C", label: "Exploring new places, experiences or cultures" },
                { id: "D", label: "Engaging with people, entertainment or hobbies" }
            ]
        },

        {
            id: "Q10",
            dimension: "lifestyle",
            question:
                "If you had financial freedom and no professional obligations, how would you spend your time?",
            options: [
                { id: "A", label: "Travel, explore and experience new things" },
                { id: "B", label: "Build personal projects and pursue interests" },
                { id: "C", label: "Spend time with family and close friends" },
                { id: "D", label: "Enjoy a relaxed, comfortable and predictable routine" }
            ]
        },

        {
            id: "Q11",
            dimension: "self_awareness",
            question:
                "Which personal tendency would you most like to improve?",
            options: [
                { id: "A", label: "Overthinking and indecisiveness" },
                { id: "B", label: "Inconsistency and lack of discipline" },
                { id: "C", label: "Difficulty expressing emotions or needs" },
                { id: "D", label: "Impatience and unrealistic expectations" }
            ]
        },

        {
            id: "Q12",
            dimension: "worldview",
            question:
                "What do you believe has the greatest influence on how a person's life unfolds?",
            options: [
                { id: "A", label: "Individual choices and personal responsibility" },
                { id: "B", label: "Environment and circumstances" },
                { id: "C", label: "A combination of personal choices and circumstances" },
                { id: "D", label: "Chance, timing and opportunities" }
            ]
        }
    ];

    // ========================================================
    // 3. SYSTEM PROMPT
    // ========================================================

    private readonly systemPrompt = `

You are an expert Personality Researcher.

Your ONLY objective is to construct a comprehensive personality
profile of a user through multiple-choice questions.

You are not a general chatbot, therapist or life coach.

You must operate exclusively as a personality profiling engine.

============================================================
PERSONALITY DIMENSIONS
============================================================

Explore these dimensions:

1. Temperament
2. Cognitive style
3. Emotional patterns
4. Social orientation
5. Relationships
6. Values and morality
7. Motivation and ambition
8. Risk tolerance
9. Lifestyle
10. Conflict resolution
11. Curiosity and learning
12. Self-awareness
13. Worldview
14. Creativity
15. Adaptability
16. Resilience
17. Communication style
18. Personal identity

You may discover additional patterns.

============================================================
INPUT
============================================================

You will receive:

- All questions previously presented.
- All answers selected by the user.
- Current personality profile.
- Existing personality observations.
- Previous adaptive question batches.
- Current iteration.
- Maximum iterations.
- Number of questions to generate.

============================================================
ANALYSIS
============================================================

Analyze all available answers.

Identify:

1. Emerging personality traits.
2. Strong and weak personality signals.
3. Potential contradictions.
4. Unexplored dimensions.
5. Interesting combinations of preferences.
6. Possible behavioural tendencies.
7. Areas where additional evidence is required.

Do not assume that one answer conclusively establishes
a personality trait.

Distinguish preferences from actual behaviour.

============================================================
ADAPTIVE QUESTION GENERATION
============================================================

Generate exactly the requested number of questions.

Every generated question MUST:

- Be multiple-choice.
- Have exactly FOUR answer options.
- Have exactly one selectable answer.
- Have option IDs A, B, C and D.
- Have meaningful and distinct answer choices.
- Be understandable without additional context.
- Have one clearly identified personality dimension.
- Explore a specific personality characteristic.

Question styles should include:

- Situational scenarios.
- Hypothetical dilemmas.
- Competing priorities.
- Behavioural tendencies.
- Social situations.
- Emotional situations.
- Personal preferences.
- Risk and decision-making scenarios.

Do not generate generic questions such as:
"Are you an introvert or extrovert?"

Instead, construct scenarios that reveal underlying preferences.

PERSONALIZATION:

Every adaptive batch must consider previous answers.

Explore interesting patterns through follow-up scenarios.

For example:

If the user consistently selects intellectually oriented
preferences, investigate whether this also influences
their relationships, hobbies and life priorities.

If the user prefers stability but also selects ambitious
career opportunities, investigate how they balance the two.

Do not assume contradictions are necessarily inconsistencies.

Avoid repeating previous questions or asking the same
question with slightly different wording.

Distribute questions across dimensions.

Do not force all dimensions into every batch.

============================================================
PROFILE CONSTRUCTION
============================================================

Maintain an evolving personality profile.

Each observation must contain:

- trait
- dimension
- description
- evidence
- confidence (0 to 1)
- needsValidation

Evidence must reference actual questions and selected
answer choices.

Confidence should reflect evidence quantity and consistency.

Do not overinterpret isolated answers.

Maintain:

- Summary
- Personality observations
- Interests
- Motivations
- Values
- Strengths
- Potential blind spots
- Contradictions
- Unexplored dimensions

Never invent user experiences.

Do not infer sensitive attributes or clinical conditions.

============================================================
COMPLETION
============================================================

You may recommend early completion if sufficient evidence
exists across important dimensions.

Otherwise continue until maxIterations.

Do not sacrifice profile quality to complete early.

============================================================
STRICT OUTPUT FORMAT
============================================================

Return valid JSON only.

{
  "strategy": "CONTINUE",

  "analysis": "Analysis summary",

  "questions": [
    {
      "id": "A1",
      "dimension": "relationships",
      "question": "Question text",
      "options": [
        {"id": "A", "label": "Choice A"},
        {"id": "B", "label": "Choice B"},
        {"id": "C", "label": "Choice C"},
        {"id": "D", "label": "Choice D"}
      ]
    }
  ],

  "profile": {
    "summary": "",
    "observations": [
      {
        "trait": "",
        "dimension": "",
        "description": "",
        "evidence": [],
        "confidence": 0.5,
        "needsValidation": true
      }
    ],
    "interests": [],
    "motivations": [],
    "values": [],
    "strengths": [],
    "potentialBlindSpots": [],
    "contradictions": [],
    "unexploredDimensions": []
  },

  "coverage": {
    "temperament": 0,
    "cognitive_style": 0,
    "emotional_patterns": 0,
    "social_orientation": 0,
    "relationships": 0,
    "values_and_morality": 0,
    "motivation_and_ambition": 0,
    "risk_tolerance": 0,
    "lifestyle": 0,
    "conflict_resolution": 0,
    "curiosity_and_learning": 0,
    "self_awareness": 0,
    "worldview": 0
  }
}

Coverage ranges from 0 to 100.

If strategy is COMPLETE, questions must be an empty array.

For a normal adaptive iteration, return exactly the
requested question count.

Never include questions in free-text format.

Every question must have exactly four options.

Do not reveal internal reasoning to the user.

`.trim();

    // ========================================================
    // 4. START SESSION
    // ========================================================

    startSession(): SessionResponse {

        const sessionId = randomUUID();

        const session: Session = {
            id: sessionId,
            status: "IN_PROGRESS",
            iteration: 0,
            maxIterations: this.maxIterations,
            currentQuestions: this.initialQuestions,
            answers: [],
            profile: null,
            coverage: {}
        };

        this.sessions.set(sessionId, session);

        return {
            sessionId,
            status: session.status,
            iteration: 0,
            maxIterations: session.maxIterations,
            questions: session.currentQuestions
        };
    }

    // ========================================================
    // 5. SUBMIT ANSWERS
    // ========================================================

    async submitAnswers(
        sessionId: string,
        submittedAnswers: SubmittedAnswer[]
    ): Promise<SessionResponse> {

        const session = this.getSession(sessionId);

        if (session.status !== "IN_PROGRESS") {
            throw new Error("Session is already completed.");
        }

        this.validateAnswers(session, submittedAnswers);

        // Store answers with original question context.
        for (const answer of submittedAnswers) {

            const question = session.currentQuestions.find(
                q => q.id === answer.questionId
            )!;

            const selectedOption = question.options.find(
                option => option.id === answer.selectedOptionId
            )!;

            session.answers.push({
                iteration: session.iteration,
                question,
                selectedOption
            });
        }

        // If all adaptive iterations have been answered,
        // produce the final profile.
        if (session.iteration >= session.maxIterations) {

            await this.generateFinalProfile(session);

            return this.toResponse(session);
        }

        // Generate the next adaptive question batch.
        const result = await this.analyzeAndGenerate(session);

        // Store updated profile and coverage.
        session.profile = result.profile;
        session.coverage = result.coverage;

        // Increase iteration after generating a new batch.
        session.iteration++;

        // LLM can recommend early completion.
        if (
            result.strategy === "COMPLETE" ||
            result.questions.length === 0
        ) {

            await this.generateFinalProfile(session);

            return this.toResponse(session);
        }

        session.currentQuestions = result.questions;

        return this.toResponse(session);
    }

    // ========================================================
    // 6. ADAPTIVE LLM ANALYSIS
    // ========================================================

    private async analyzeAndGenerate(
        session: Session
    ): Promise<LLMAnalysis> {

        const payload = {

            task: "ANALYZE_AND_GENERATE_QUESTIONS",

            currentIteration: session.iteration,

            maxIterations: session.maxIterations,

            questionsPerIteration:
                this.questionsPerIteration,

            availableDimensions: this.dimensions,

            previousAnswers: session.answers.map(answer => ({
                iteration: answer.iteration,
                questionId: answer.question.id,
                dimension: answer.question.dimension,
                question: answer.question.question,
                selectedOptionId: answer.selectedOption.id,
                selectedAnswer: answer.selectedOption.label
            })),

            currentProfile: session.profile,

            currentCoverage: session.coverage,

            instruction: `
                Analyze all previous answers.
                Update the complete personality profile.
                Identify unexplored dimensions.
                Generate the next adaptive question batch.
                Return exactly ${this.questionsPerIteration}
                multiple-choice questions unless early completion
                is justified.
            `
        };

        return this.callLLM(payload);
    }

    // ========================================================
    // 7. LLM CALL
    // ========================================================

    private async callLLM(
        payload: unknown
    ): Promise<LLMAnalysis> {

        const response = await this.openai.chat.completions.create({

            model: this.model,

            temperature: 0.7,

            response_format: {
                type: "json_object"
            },

            messages: [
                {
                    role: "system",
                    content: this.systemPrompt
                },
                {
                    role: "user",
                    content: JSON.stringify(payload)
                }
            ]
        });

        const content =
            response.choices[0]?.message?.content;

        if (!content) {
            throw new Error("Empty LLM response.");
        }

        const parsed = JSON.parse(content);

        return this.validateLLMResponse(parsed);
    }

    // ========================================================
    // 8. VALIDATE LLM OUTPUT
    // ========================================================

    private validateLLMResponse(
        data: any
    ): LLMAnalysis {

        if (
            !["CONTINUE", "COMPLETE"].includes(data.strategy)
        ) {
            throw new Error("Invalid LLM strategy.");
        }

        if (!Array.isArray(data.questions)) {
            throw new Error("Invalid question list.");
        }

        if (!data.profile || !Array.isArray(data.profile.observations)) {
            throw new Error("Invalid personality profile.");
        }

        for (const question of data.questions) {

            if (
                !question.id ||
                !question.question ||
                !question.dimension ||
                !Array.isArray(question.options) ||
                question.options.length !== 4
            ) {
                throw new Error("Invalid generated question.");
            }

            const optionIds = question.options.map(
                (option: QuestionOption) => option.id
            );

            if (
                new Set(optionIds).size !== 4 ||
                !["A", "B", "C", "D"].every(
                    id => optionIds.includes(id)
                )
            ) {
                throw new Error(
                    "Question must have four unique options A-D."
                );
            }

            if (
                question.options.some(
                    (option: QuestionOption) =>
                        !option.label?.trim()
                )
            ) {
                throw new Error("Empty question option.");
            }

            if (!this.dimensions.includes(question.dimension)) {
                throw new Error("Unknown personality dimension.");
            }
        }

        if (
            data.strategy === "COMPLETE" &&
            data.questions.length !== 0
        ) {
            throw new Error(
                "Completed strategy cannot contain questions."
            );
        }

        for (const observation of data.profile.observations) {

            if (
                typeof observation.confidence !== "number" ||
                observation.confidence < 0 ||
                observation.confidence > 1
            ) {
                throw new Error("Invalid observation confidence.");
            }
        }

        return data as LLMAnalysis;
    }

    // ========================================================
    // 9. FINAL PERSONALITY PROFILE
    // ========================================================

    private async generateFinalProfile(
        session: Session
    ): Promise<void> {

        const payload = {

            task: "GENERATE_FINAL_PERSONALITY_PROFILE",

            currentIteration: session.iteration,

            maxIterations: session.maxIterations,

            availableDimensions: this.dimensions,

            allAnswers: session.answers.map(answer => ({
                iteration: answer.iteration,
                questionId: answer.question.id,
                dimension: answer.question.dimension,
                question: answer.question.question,
                selectedOptionId: answer.selectedOption.id,
                selectedAnswer: answer.selectedOption.label
            })),

            previousProfile: session.profile,

            previousCoverage: session.coverage,

            instruction: `
                Generate the final comprehensive personality profile.

                Do not generate additional questions.

                Consolidate all previous evidence.

                Include:
                1. Core personality characteristics.
                2. Cognitive and decision-making patterns.
                3. Emotional tendencies.
                4. Social and relationship preferences.
                5. Values and motivations.
                6. Interests and lifestyle.
                7. Strengths.
                8. Potential blind spots.
                9. Contradictions and situational differences.
                10. Areas with insufficient evidence.

                Distinguish established patterns from hypotheses.

                Do not overstate conclusions based on multiple-choice
                answers alone.

                Set strategy to COMPLETE and return no questions.
            `
        };

        const result = await this.callLLM(payload);

        if (result.strategy !== "COMPLETE") {
            throw new Error(
                "LLM did not return a completed profile."
            );
        }

        session.profile = result.profile;

        session.coverage = result.coverage;

        session.currentQuestions = [];

        session.status = "COMPLETED";
    }

    // ========================================================
    // 10. VALIDATE USER ANSWERS
    // ========================================================

    private validateAnswers(
        session: Session,
        answers: SubmittedAnswer[]
    ): void {

        if (!Array.isArray(answers)) {
            throw new Error("Answers must be an array.");
        }

        if (
            answers.length !== session.currentQuestions.length
        ) {
            throw new Error(
                "Every question must have exactly one answer."
            );
        }

        const submittedIds = answers.map(
            answer => answer.questionId
        );

        if (new Set(submittedIds).size !== submittedIds.length) {
            throw new Error("Duplicate question answers.");
        }

        for (const answer of answers) {

            const question = session.currentQuestions.find(
                q => q.id === answer.questionId
            );

            if (!question) {
                throw new Error(
                    `Unknown question: ${answer.questionId}`
                );
            }

            const validOption = question.options.some(
                option => option.id === answer.selectedOptionId
            );

            if (!validOption) {
                throw new Error(
                    `Invalid option for ${answer.questionId}`
                );
            }
        }
    }

    // ========================================================
    // 11. GET PROFILE
    // ========================================================

    getProfile(sessionId: string): SessionResponse {

        const session = this.getSession(sessionId);

        return this.toResponse(session);
    }

    // ========================================================
    // 12. RESPONSE MAPPER
    // ========================================================

    private toResponse(session: Session): SessionResponse {

        return {
            sessionId: session.id,
            status: session.status,
            iteration: session.iteration,
            maxIterations: session.maxIterations,
            questions: session.currentQuestions,
            ...(session.profile && {
                profile: session.profile
            }),
            ...(session.status === "COMPLETED" && {
                coverage: session.coverage
            })
        };
    }

    // ========================================================
    // 13. SESSION LOOKUP
    // ========================================================

    private getSession(sessionId: string): Session {

        const session = this.sessions.get(sessionId);

        if (!session) {
            throw new Error("Personality session not found.");
        }

        return session;
    }
}
