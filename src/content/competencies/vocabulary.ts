/**
 * Controlled vocabularies used by questions, profiles, careers and AI output.
 * Teammates: add a new id here first, then reference it from questionnaires or careers.
 * TypeScript will point out every place that needs a label.
 */

export const RIASEC_CODES = [
  "realistic",
  "investigative",
  "artistic",
  "social",
  "enterprising",
  "conventional",
] as const;
export type RiasecCode = (typeof RIASEC_CODES)[number];

export const RIASEC_LABELS: Record<RiasecCode, string> = {
  realistic: "Realistic",
  investigative: "Investigative",
  artistic: "Artistic",
  social: "Social",
  enterprising: "Enterprising",
  conventional: "Conventional",
};

export const INTEREST_CLUSTERS = [
  "technology",
  "science",
  "creative",
  "business",
  "people",
  "practical",
] as const;
export type InterestCluster = (typeof INTEREST_CLUSTERS)[number];

export const INTEREST_IDS = [
  "technology",
  "programming",
  "artificial_intelligence",
  "data",
  "electronics",
  "robotics",
  "engineering",
  "science",
  "mathematics",
  "healthcare",
  "research",
  "business",
  "entrepreneurship",
  "marketing",
  "finance",
  "creative_design",
  "media",
  "writing",
  "architecture",
  "law",
  "teaching",
  "social_service",
  "practical_vocational",
] as const;
export type InterestId = (typeof INTEREST_IDS)[number];

export const INTEREST_META: Record<
  InterestId,
  { label: string; cluster: InterestCluster; riasec: Partial<Record<RiasecCode, number>> }
> = {
  technology: { label: "Technology", cluster: "technology", riasec: { investigative: 0.7, realistic: 0.5 } },
  programming: { label: "Programming", cluster: "technology", riasec: { investigative: 0.8, conventional: 0.4 } },
  artificial_intelligence: { label: "Artificial intelligence", cluster: "technology", riasec: { investigative: 1 } },
  data: { label: "Data and patterns", cluster: "technology", riasec: { investigative: 0.7, conventional: 0.6 } },
  electronics: { label: "Electronics", cluster: "practical", riasec: { realistic: 0.9, investigative: 0.4 } },
  robotics: { label: "Robotics", cluster: "technology", riasec: { realistic: 0.7, investigative: 0.6 } },
  engineering: { label: "Engineering", cluster: "practical", riasec: { realistic: 0.8, investigative: 0.6 } },
  science: { label: "Science", cluster: "science", riasec: { investigative: 1 } },
  mathematics: { label: "Mathematics", cluster: "science", riasec: { investigative: 0.8, conventional: 0.5 } },
  healthcare: { label: "Healthcare", cluster: "science", riasec: { social: 0.8, investigative: 0.6 } },
  research: { label: "Research", cluster: "science", riasec: { investigative: 1 } },
  business: { label: "Business", cluster: "business", riasec: { enterprising: 0.9, conventional: 0.4 } },
  entrepreneurship: { label: "Entrepreneurship", cluster: "business", riasec: { enterprising: 1 } },
  marketing: { label: "Marketing", cluster: "business", riasec: { enterprising: 0.8, artistic: 0.5 } },
  finance: { label: "Finance", cluster: "business", riasec: { conventional: 0.9, enterprising: 0.5 } },
  creative_design: { label: "Creative design", cluster: "creative", riasec: { artistic: 1 } },
  media: { label: "Media and storytelling", cluster: "creative", riasec: { artistic: 0.8, enterprising: 0.4 } },
  writing: { label: "Writing", cluster: "creative", riasec: { artistic: 0.8, investigative: 0.2 } },
  architecture: { label: "Architecture and spaces", cluster: "creative", riasec: { artistic: 0.7, realistic: 0.6 } },
  law: { label: "Law and debate", cluster: "people", riasec: { enterprising: 0.8, investigative: 0.4 } },
  teaching: { label: "Teaching", cluster: "people", riasec: { social: 1 } },
  social_service: { label: "Social service", cluster: "people", riasec: { social: 1 } },
  practical_vocational: { label: "Practical and vocational work", cluster: "practical", riasec: { realistic: 1 } },
};

export const PERSONALITY_DIMENSIONS = [
  "cognitive_style",
  "creativity",
  "communication_style",
  "teamwork",
  "leadership",
  "adaptability",
  "persistence",
  "curiosity",
  "problem_solving",
  "decision_making",
  "independent_working",
  "organization_detail",
] as const;
export type PersonalityDimension = (typeof PERSONALITY_DIMENSIONS)[number];

export const PERSONALITY_DIMENSION_LABELS: Record<PersonalityDimension, string> = {
  cognitive_style: "Thinking style",
  creativity: "Creativity",
  communication_style: "Communication",
  teamwork: "Teamwork",
  leadership: "Leadership preference",
  adaptability: "Adaptability",
  persistence: "Persistence",
  curiosity: "Curiosity",
  problem_solving: "Problem solving",
  decision_making: "Decision making",
  independent_working: "Working independently",
  organization_detail: "Organisation and detail",
};

/** Behavioural preference tags. Each belongs to exactly one dimension. */
export const TRAITS = {
  systematic: { dimension: "cognitive_style", label: "Systematic thinking", phrase: "working through things step by step" },
  exploratory: { dimension: "cognitive_style", label: "Exploratory thinking", phrase: "trying out new angles and ideas" },
  hands_on: { dimension: "cognitive_style", label: "Hands-on thinking", phrase: "understanding things by doing them" },
  big_picture: { dimension: "cognitive_style", label: "Big-picture thinking", phrase: "seeing how the parts fit together" },
  original_ideas: { dimension: "creativity", label: "Original ideas", phrase: "coming up with fresh ideas" },
  improving_ideas: { dimension: "creativity", label: "Improving ideas", phrase: "making an existing idea better" },
  aesthetic: { dimension: "creativity", label: "Visual sense", phrase: "making things look and feel right" },
  practical_creativity: { dimension: "creativity", label: "Practical creativity", phrase: "creating things that are useful" },
  expressive_speaker: { dimension: "communication_style", label: "Speaking up", phrase: "explaining ideas out loud" },
  written_communicator: { dimension: "communication_style", label: "Written expression", phrase: "putting ideas into writing" },
  listener: { dimension: "communication_style", label: "Attentive listening", phrase: "listening carefully before responding" },
  visual_communicator: { dimension: "communication_style", label: "Visual explanation", phrase: "using diagrams or visuals to explain" },
  collaborative: { dimension: "teamwork", label: "Collaboration", phrase: "building things together with others" },
  supportive: { dimension: "teamwork", label: "Supporting others", phrase: "helping teammates succeed" },
  coordinating: { dimension: "teamwork", label: "Coordinating", phrase: "keeping a group connected and on track" },
  solo_contributor: { dimension: "teamwork", label: "Focused own contribution", phrase: "owning a clear part of the work" },
  takes_initiative: { dimension: "leadership", label: "Taking initiative", phrase: "stepping forward to get things started" },
  facilitator: { dimension: "leadership", label: "Facilitating", phrase: "helping everyone contribute" },
  expert_contributor: { dimension: "leadership", label: "Leading through skill", phrase: "guiding others through what you know" },
  supportive_follower: { dimension: "leadership", label: "Supporting a lead", phrase: "backing a clear plan well" },
  embraces_change: { dimension: "adaptability", label: "Welcoming change", phrase: "adjusting quickly when plans change" },
  plans_then_adapts: { dimension: "adaptability", label: "Re-planning", phrase: "pausing to re-plan when things change" },
  prefers_routine: { dimension: "adaptability", label: "Steady routine", phrase: "doing well with a predictable routine" },
  learns_by_trying: { dimension: "adaptability", label: "Learning by trying", phrase: "adapting through trial and error" },
  persistent_solo: { dimension: "persistence", label: "Sticking with problems", phrase: "staying with a hard task on your own" },
  seeks_help_persists: { dimension: "persistence", label: "Asking and continuing", phrase: "asking for help and carrying on" },
  changes_approach: { dimension: "persistence", label: "Switching approach", phrase: "trying a different method when stuck" },
  breaks_into_steps: { dimension: "persistence", label: "Small steps", phrase: "splitting hard work into smaller steps" },
  deep_why: { dimension: "curiosity", label: "Asking why", phrase: "digging into why something happens" },
  broad_explorer: { dimension: "curiosity", label: "Broad curiosity", phrase: "exploring many different topics" },
  hands_on_discovery: { dimension: "curiosity", label: "Discovery by making", phrase: "discovering things by experimenting" },
  people_curious: { dimension: "curiosity", label: "Curiosity about people", phrase: "learning how people think and act" },
  analytical_breakdown: { dimension: "problem_solving", label: "Analysing", phrase: "analysing a problem before acting" },
  experimentation: { dimension: "problem_solving", label: "Experimenting", phrase: "testing ideas to find what works" },
  discussion_based: { dimension: "problem_solving", label: "Talking it through", phrase: "solving problems through discussion" },
  learns_from_examples: { dimension: "problem_solving", label: "Using examples", phrase: "learning from similar solved examples" },
  evidence_based: { dimension: "decision_making", label: "Evidence first", phrase: "checking facts before deciding" },
  consultative: { dimension: "decision_making", label: "Seeking views", phrase: "asking others before deciding" },
  intuitive: { dimension: "decision_making", label: "Trusting instinct", phrase: "deciding quickly from your sense of things" },
  careful_deliberate: { dimension: "decision_making", label: "Taking time", phrase: "weighing options carefully" },
  self_directed: { dimension: "independent_working", label: "Self-directed", phrase: "planning and doing work on your own" },
  structured_guidance: { dimension: "independent_working", label: "Guided start", phrase: "starting with clear guidance" },
  pair_work: { dimension: "independent_working", label: "Working in pairs", phrase: "working alongside one partner" },
  flexible_working: { dimension: "independent_working", label: "Flexible working", phrase: "switching between solo and group work" },
  detail_focused: { dimension: "organization_detail", label: "Attention to detail", phrase: "noticing and fixing small details" },
  planner: { dimension: "organization_detail", label: "Planning ahead", phrase: "planning tasks in advance" },
  flexible_organizer: { dimension: "organization_detail", label: "Flexible organising", phrase: "keeping plans loose and adjustable" },
  deadline_driven: { dimension: "organization_detail", label: "Deadline energy", phrase: "building momentum as deadlines near" },
} as const satisfies Record<string, { dimension: PersonalityDimension; label: string; phrase: string }>;
export type TraitId = keyof typeof TRAITS;
export const TRAIT_IDS = Object.keys(TRAITS) as [TraitId, ...TraitId[]];

export const TECHNICAL_SKILL_IDS = [
  "computer_fundamentals",
  "programming",
  "digital_literacy",
  "graphic_design",
  "data_interpretation",
  "mathematical_problem_solving",
  "scientific_reasoning",
  "electronics",
  "practical_engineering",
  "research",
  "digital_content",
] as const;

export const NON_TECHNICAL_SKILL_IDS = [
  "communication",
  "presentation",
  "creative_thinking",
  "organization",
  "collaboration",
  "leading_others",
  "time_management",
  "problem_solving_skill",
  "attention_to_detail",
  "decision_making_skill",
  "planning",
  "writing_skill",
] as const;

export const SKILL_IDS = [...TECHNICAL_SKILL_IDS, ...NON_TECHNICAL_SKILL_IDS] as const;
export type SkillId = (typeof SKILL_IDS)[number];

export const LEARNING_DOMAIN_IDS = [
  "technology",
  "programming",
  "mathematics",
  "science",
  "communication",
  "design",
  "business",
  "marketing",
  "finance",
  "research",
  "engineering",
  "practical",
  "creative",
] as const;
export type LearningDomainId = (typeof LEARNING_DOMAIN_IDS)[number];

export const LEARNING_DOMAIN_LABELS: Record<LearningDomainId, string> = {
  technology: "Technology",
  programming: "Programming",
  mathematics: "Mathematics",
  science: "Science",
  communication: "Communication",
  design: "Design",
  business: "Business",
  marketing: "Marketing",
  finance: "Financial skills",
  research: "Research",
  engineering: "Engineering",
  practical: "Practical skills",
  creative: "Creative skills",
};

interface SkillMeta {
  label: string;
  category: "technical" | "non_technical";
  /** Learning domain whose willingness evidence also applies to this skill. */
  learningDomain: LearningDomainId | null;
  /** Used to phrase adaptive questions, e.g. "Have you tried <activity>?" */
  activity: string;
}

export const SKILL_META: Record<SkillId, SkillMeta> = {
  computer_fundamentals: { label: "Computer fundamentals", category: "technical", learningDomain: "technology", activity: "working out how computers, files and settings work" },
  programming: { label: "Programming", category: "technical", learningDomain: "programming", activity: "writing code, including block coding such as Scratch" },
  digital_literacy: { label: "Digital literacy", category: "technical", learningDomain: "technology", activity: "using online tools safely to find and organise information" },
  graphic_design: { label: "Graphic design", category: "technical", learningDomain: "design", activity: "designing posters, logos or layouts" },
  data_interpretation: { label: "Data interpretation", category: "technical", learningDomain: "mathematics", activity: "reading charts and tables to draw conclusions" },
  mathematical_problem_solving: { label: "Mathematical problem solving", category: "technical", learningDomain: "mathematics", activity: "solving maths puzzles or multi-step problems" },
  scientific_reasoning: { label: "Scientific reasoning", category: "technical", learningDomain: "science", activity: "testing ideas with experiments and observations" },
  electronics: { label: "Electronics", category: "technical", learningDomain: "engineering", activity: "building simple circuits or electronic kits" },
  practical_engineering: { label: "Practical engineering", category: "technical", learningDomain: "practical", activity: "building, repairing or assembling physical things" },
  research: { label: "Research", category: "technical", learningDomain: "research", activity: "investigating a question using several sources" },
  digital_content: { label: "Digital content creation", category: "technical", learningDomain: "creative", activity: "making videos, audio or other digital content" },
  communication: { label: "Communication", category: "non_technical", learningDomain: "communication", activity: "explaining ideas clearly to other people" },
  presentation: { label: "Presentation", category: "non_technical", learningDomain: "communication", activity: "presenting to a class or audience" },
  creative_thinking: { label: "Creativity", category: "non_technical", learningDomain: "creative", activity: "inventing new ideas for a task" },
  organization: { label: "Organisation", category: "non_technical", learningDomain: null, activity: "keeping materials and tasks organised" },
  collaboration: { label: "Teamwork", category: "non_technical", learningDomain: null, activity: "working on a shared task in a team" },
  leading_others: { label: "Leadership", category: "non_technical", learningDomain: "business", activity: "leading a group activity" },
  time_management: { label: "Time management", category: "non_technical", learningDomain: null, activity: "balancing study and other activities on time" },
  problem_solving_skill: { label: "Problem solving", category: "non_technical", learningDomain: null, activity: "finding a way through an unfamiliar problem" },
  attention_to_detail: { label: "Attention to detail", category: "non_technical", learningDomain: null, activity: "checking work carefully for mistakes" },
  decision_making_skill: { label: "Decision making", category: "non_technical", learningDomain: null, activity: "choosing between options and explaining why" },
  planning: { label: "Planning", category: "non_technical", learningDomain: null, activity: "planning the steps of a project" },
  writing_skill: { label: "Writing", category: "non_technical", learningDomain: "communication", activity: "writing articles, stories or reports" },
};

export const APTITUDE_COMPETENCIES = [
  "logical",
  "numerical",
  "verbal",
  "spatial",
  "analytical",
  "pattern",
  "attention",
] as const;
export type AptitudeCompetency = (typeof APTITUDE_COMPETENCIES)[number];

export const APTITUDE_LABELS: Record<AptitudeCompetency, string> = {
  logical: "Logical reasoning",
  numerical: "Numerical reasoning",
  verbal: "Verbal reasoning",
  spatial: "Spatial reasoning",
  analytical: "Analytical thinking",
  pattern: "Pattern recognition",
  attention: "Attention to detail",
};

/** Competencies the assessment tries to cover first. */
export const CORE_APTITUDES: AptitudeCompetency[] = ["logical", "numerical", "verbal", "spatial", "analytical"];

export const VALUE_IDS = [
  "creativity",
  "financial_stability",
  "social_contribution",
  "independence",
  "innovation",
  "leadership",
  "research",
  "entrepreneurship",
  "structured_environment",
  "working_with_people",
  "practical_work",
] as const;
export type ValueId = (typeof VALUE_IDS)[number];

export const VALUE_LABELS: Record<ValueId, string> = {
  creativity: "Creativity",
  financial_stability: "Financial stability",
  social_contribution: "Social contribution",
  independence: "Independence",
  innovation: "Innovation",
  leadership: "Leadership",
  research: "Research and discovery",
  entrepreneurship: "Entrepreneurship",
  structured_environment: "Structured environment",
  working_with_people: "Working with people",
  practical_work: "Practical work",
};

export const SUBJECT_IDS = [
  "mathematics",
  "science",
  "physics",
  "chemistry",
  "biology",
  "computer_science",
  "english",
  "languages",
  "social_science",
  "history",
  "economics",
  "commerce",
  "accountancy",
  "art",
  "physical_education",
] as const;
export type SubjectId = (typeof SUBJECT_IDS)[number];

export const SUBJECT_LABELS: Record<SubjectId, string> = {
  mathematics: "Mathematics",
  science: "Science",
  physics: "Physics",
  chemistry: "Chemistry",
  biology: "Biology",
  computer_science: "Computer Science",
  english: "English",
  languages: "Tamil / other languages",
  social_science: "Social Science",
  history: "History",
  economics: "Economics",
  commerce: "Commerce",
  accountancy: "Accountancy",
  art: "Art and design",
  physical_education: "Physical Education",
};

export const LEARNING_METHOD_IDS = [
  "project_based",
  "videos",
  "reading",
  "hands_on",
  "group_study",
  "guided",
  "self_paced",
  "practice",
] as const;
export type LearningMethodId = (typeof LEARNING_METHOD_IDS)[number];

export const LEARNING_METHOD_LABELS: Record<LearningMethodId, string> = {
  project_based: "Project-based learning",
  videos: "Videos and demonstrations",
  reading: "Reading and notes",
  hands_on: "Hands-on practice",
  group_study: "Learning with a group",
  guided: "Guided lessons with a mentor",
  self_paced: "Independent, self-paced learning",
  practice: "Regular practice exercises",
};

export const CONSTRAINT_IDS = [
  "limited_time",
  "shared_device",
  "phone_only",
  "rare_device_access",
  "limited_internet",
  "limited_guidance",
] as const;
export type ConstraintId = (typeof CONSTRAINT_IDS)[number];

export const CONSTRAINT_LABELS: Record<ConstraintId, string> = {
  limited_time: "Limited weekly learning time",
  shared_device: "Computer access is shared",
  phone_only: "Mostly learns on a phone",
  rare_device_access: "Rare access to a computer",
  limited_internet: "Internet access is limited",
  limited_guidance: "Little access to guidance or coaching",
};

export const STUDY_TIME_IDS = ["under_2", "2_to_4", "4_to_7", "over_7"] as const;
export type StudyTimeId = (typeof STUDY_TIME_IDS)[number];

export const STUDY_TIME_LABELS: Record<StudyTimeId, string> = {
  under_2: "Under 2 hours a week",
  "2_to_4": "2–4 hours a week",
  "4_to_7": "4–7 hours a week",
  over_7: "More than 7 hours a week",
};

export const EDUCATION_BOARDS = ["CBSE", "ICSE / ISC", "State Board", "IB", "Cambridge", "Other"] as const;

export const STREAM_IDS = [
  "science_maths",
  "science_biology",
  "science_both",
  "commerce",
  "humanities",
  "vocational",
] as const;
export type StreamId = (typeof STREAM_IDS)[number];

export const STREAM_LABELS: Record<StreamId, string> = {
  science_maths: "Science with Mathematics",
  science_biology: "Science with Biology",
  science_both: "Science with Mathematics and Biology",
  commerce: "Commerce",
  humanities: "Arts / Humanities",
  vocational: "Vocational",
};
