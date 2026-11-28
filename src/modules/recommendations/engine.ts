import { RECOMMENDATION_RULES as RULES, SCORE_LABELS, SCORE_WEIGHTS, SCORING_VERSION } from "@/content/scoring/config";
import {
  APTITUDE_COMPETENCIES,
  APTITUDE_LABELS,
  INTEREST_META,
  LEARNING_DOMAIN_LABELS,
  SKILL_META,
  STREAM_LABELS,
  SUBJECT_LABELS,
  TRAITS,
  VALUE_LABELS,
  type AptitudeCompetency,
  type InterestId,
  type LearningDomainId,
  type SkillId,
} from "@/content/competencies/vocabulary";
import type { CareerProfile } from "@/contracts/career";
import type { SkillRecord, UnifiedStudentProfile } from "@/contracts/profile";
import {
  SCORE_COMPONENTS,
  type Recommendation,
  type RecommendationSet,
  type ScoreComponentKey,
} from "@/contracts/recommendation";
import { clamp, mean, unique, weightedMean } from "@/lib/math";
import { formatList } from "@/lib/text";

/**
 * Deterministic compatibility scoring. Same profile and career data, same result.
 * Unknown evidence lowers coverage; it is never turned into a zero.
 * See docs/SCORING_ENGINE.md.
 */

interface Component {
  /** 0..1, or null when nothing relevant is known. */
  score: number | null;
  /** 0..1 share of what this career needs that has evidence. */
  coverage: number;
  explanation: string;
}

const entries = <K extends string>(record: Partial<Record<K, number>>) => Object.entries(record) as [K, number][];
const total = (values: number[]) => values.reduce((a, b) => a + b, 0);
const unknown = (explanation: string): Component => ({ score: null, coverage: 0, explanation });

const PROFICIENCY_VALUE = { BEGINNER: 0.25, DEVELOPING: 0.5, INTERMEDIATE: 0.75, ADVANCED: 1 } as const;
const EXPOSURE_VALUE = { LIMITED_EXPOSURE: 0.35, REGULAR_EXPOSURE: 0.65, PROJECT_EXPERIENCE: 0.8 } as const;

function skillMap(profile: UnifiedStudentProfile): Map<SkillId, SkillRecord> {
  return new Map([...profile.skills.technicalSkills, ...profile.skills.nonTechnicalSkills].map((r) => [r.skillId, r]));
}

/** Current level of a skill, or null if it is unknown or never tried. */
function currentLevel(record: SkillRecord): number | null {
  if (record.proficiency !== "NOT_ASSESSED") return PROFICIENCY_VALUE[record.proficiency];
  if (record.exposure !== "UNKNOWN" && record.exposure !== "NEVER_TRIED") return EXPOSURE_VALUE[record.exposure];
  return null;
}

function interestComponent(profile: UnifiedStudentProfile, career: CareerProfile): Component {
  const byId = new Map(profile.interests.domainInterests.map((i) => [i.interestId, i]));
  let scored = 0;
  let reliable = 0;
  let possible = 0;
  for (const [id, importance] of entries<InterestId>(career.interests)) {
    // Squared so that a career's main interests count most.
    const weight = importance ** 2;
    possible += weight;
    const interest = byId.get(id);
    if (!interest || interest.strength === null) continue;
    const reliability = Math.min(1, 0.4 + 0.3 * interest.opportunities);
    scored += weight * reliability * (interest.strength / 100);
    reliable += weight * reliability;
  }
  if (reliable === 0) return unknown("The interests this career draws on were not explored.");
  return { score: scored / reliable, coverage: reliable / possible, explanation: "Compares explored interests with this career's interest profile." };
}

function aptitudeComponent(profile: UnifiedStudentProfile, career: CareerProfile): Component {
  const items: { value: number; weight: number }[] = [];
  let possible = 0;
  for (const [competency, importance] of entries<AptitudeCompetency>(career.aptitudes)) {
    possible += importance;
    const result = profile.aptitude[competency];
    if (!result) continue;
    // Smoothed, because a handful of items cannot show a true 0% or 100%.
    items.push({ value: ((result.score / 100) * result.answered + 0.5) / (result.answered + 1), weight: importance });
  }
  const score = weightedMean(items);
  if (score === null) return unknown("The aptitude areas this career uses were not sufficiently assessed.");
  return { score, coverage: total(items.map((i) => i.weight)) / possible, explanation: "Uses only right and wrong answers in relevant reasoning areas." };
}

function willingnessComponent(profile: UnifiedStudentProfile, career: CareerProfile): Component {
  const willingness = new Map(profile.learningWillingness.domains.map((d) => [d.domain, d.willingness / 100]));
  const items: { value: number; weight: number }[] = [];
  let possible = 0;
  let known = 0;
  for (const [domain, importance] of entries<LearningDomainId>(career.learningDomains)) {
    possible += importance;
    const value = willingness.get(domain);
    if (value === undefined) continue;
    items.push({ value, weight: importance });
    known += importance;
  }
  // How the student feels about this career's key technical skills also counts.
  const skills = skillMap(profile);
  for (const [skillId, importance] of entries<SkillId>(career.technicalSkills)) {
    const relation = skills.get(skillId)!.relationship;
    const value = relation === "HAS_AND_ENJOYS" ? 0.95 : relation === "HAS_NOT_ENJOYS" ? 0.3 : relation === "NOT_PURSUING" ? 0.15 : null;
    if (value !== null) items.push({ value, weight: importance * 0.5 });
  }
  const score = weightedMean(items);
  if (score === null) return unknown("Willingness to learn this career's key areas was not asked.");
  return { score, coverage: clamp(known / possible), explanation: "Reflects stated willingness to learn what this path needs." };
}

function personalityComponent(profile: UnifiedStudentProfile, career: CareerProfile): Component {
  const wanted = new Map<string, Set<string>>();
  for (const trait of career.personalityPreferences) {
    const dimension = TRAITS[trait].dimension;
    wanted.set(dimension, (wanted.get(dimension) ?? new Set()).add(trait));
  }
  const values: number[] = [];
  for (const [dimension, traits] of wanted) {
    const observed = profile.personality.observations.filter((o) => o.dimension === dimension);
    const all = total(observed.map((o) => o.evidence.length));
    if (all === 0) continue;
    const matching = total(observed.filter((o) => traits.has(o.trait)).map((o) => o.evidence.length));
    // A different preference is not incompatibility, so the floor is above zero.
    values.push(0.35 + 0.65 * (matching / all));
  }
  const score = mean(values);
  if (score === null) return unknown("The working preferences relevant here were not explored.");
  return { score, coverage: values.length / wanted.size, explanation: "Compares observed working preferences; different styles can still thrive." };
}

function skillsComponent(profile: UnifiedStudentProfile, career: CareerProfile): Component {
  const skills = skillMap(profile);
  const required = [...entries<SkillId>(career.technicalSkills), ...entries<SkillId>(career.nonTechnicalSkills)];
  const items = required.flatMap(([id, weight]) => {
    const value = currentLevel(skills.get(id)!);
    return value === null ? [] : [{ value, weight }];
  });
  const score = weightedMean(items);
  if (score === null) return unknown("No existing skill evidence yet. Skills can be learned, so this is not held against the match.");
  return {
    score,
    coverage: total(items.map((i) => i.weight)) / total(required.map(([, w]) => w)),
    explanation: "Current experience only. It carries a small weight.",
  };
}

function academicsComponent(profile: UnifiedStudentProfile, career: CareerProfile): Component {
  const { preferredSubjects, challengingSubjects, currentStream } = profile.academics;
  if (preferredSubjects.length === 0) return unknown("No subject preferences recorded.");
  const matched = career.academicSubjects.filter((s) => preferredSubjects.includes(s));
  const hard = career.academicSubjects.filter((s) => challengingSubjects.includes(s)).length;
  let score = matched.length === 0 ? 0.25 : Math.min(1, 0.6 + 0.2 * (matched.length - 1));
  score = Math.max(0.15, score - 0.1 * hard);
  if (currentStream && !career.suitableStreams.includes(currentStream)) score *= 0.6;
  return { score, coverage: 1, explanation: "Compares favourite subjects and current stream with this path." };
}

function valuesComponent(profile: UnifiedStudentProfile, career: CareerProfile): Component {
  const strengths = new Map(profile.careerValues.map((v) => [v.valueId, v.strength / 100]));
  const known = career.values.flatMap((v) => (strengths.has(v) ? [strengths.get(v)!] : []));
  const score = mean(known);
  if (score === null) return unknown("The values this career offers were not explored.");
  return { score, coverage: known.length / career.values.length, explanation: "Compares what the student valued with what this work tends to offer." };
}

const COMPONENTS: Record<ScoreComponentKey, (p: UnifiedStudentProfile, c: CareerProfile) => Component> = {
  interest: interestComponent,
  aptitude: aptitudeComponent,
  willingness: willingnessComponent,
  personality: personalityComponent,
  skills: skillsComponent,
  academics: academicsComponent,
  values: valuesComponent,
};

function readiness(profile: UnifiedStudentProfile, career: CareerProfile): Recommendation["readiness"] {
  const skills = skillMap(profile);
  const required = entries<SkillId>(career.technicalSkills);
  const items = required.flatMap(([id, weight]) => {
    const record = skills.get(id)!;
    // For readiness (not suitability) "never tried" honestly means not yet started.
    const value = record.exposure === "NEVER_TRIED" ? 0.05 : currentLevel(record);
    return value === null ? [] : [{ value, weight }];
  });
  const coverage = total(items.map((i) => i.weight)) / total(required.map(([, w]) => w));
  const value = weightedMean(items);
  if (value === null || coverage < 0.3) {
    return { level: "not_enough_evidence", index: null, explanation: "Too few of this path's technical skills were explored to judge current readiness." };
  }
  const index = Math.round(value * 100);
  const level = index < 35 ? "starting_out" : index < 65 ? "building" : "well_placed";
  const explanation = {
    starting_out: "You are at the start with the technical skills explored so far. That is normal at school and can change with practice.",
    building: "You have a base in some of the technical skills explored. Further projects would strengthen it.",
    well_placed: "You already report solid experience in the technical skills explored.",
  }[level];
  return { level, index, explanation };
}

function describe(profile: UnifiedStudentProfile, career: CareerProfile) {
  const skills = skillMap(profile);
  const interests = profile.interests.domainInterests.filter(
    (i) => career.interests[i.interestId] !== undefined && profile.interests.dominantInterests.includes(i.interestId),
  );
  const abilities = APTITUDE_COMPETENCIES.filter(
    (c) => career.aptitudes[c] !== undefined && profile.aptitude[c] && profile.aptitude[c]!.score >= 60,
  );
  const required = unique([...entries<SkillId>(career.technicalSkills), ...entries<SkillId>(career.nonTechnicalSkills)]
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id));
  const existing = required.filter((id) => (currentLevel(skills.get(id)!) ?? 0) >= 0.65);
  const toDevelop = required
    .filter((id) => !existing.includes(id))
    .map((id) => {
      const record = skills.get(id)!;
      const status =
        record.exposure === "NEVER_TRIED" ? ("never_tried" as const)
        : currentLevel(record) === null ? ("not_yet_assessed" as const)
        : ("building" as const);
      return { skillId: id, label: SKILL_META[id].label, status, willingness: record.learningWillingness };
    });
  const willingness = profile.learningWillingness.domains
    .filter((d) => career.learningDomains[d.domain] !== undefined)
    .map((d) => ({ domain: d.domain, label: LEARNING_DOMAIN_LABELS[d.domain], willingness: d.willingness }));
  const subjects = career.academicSubjects.filter((s) => profile.academics.preferredSubjects.includes(s));
  const traits = profile.personality.observations.filter((o) => career.personalityPreferences.includes(o.trait));
  const values = profile.careerValues.filter((v) => v.evidenceCount > 0 && career.values.includes(v.valueId));

  const reasons: string[] = [];
  if (interests.length) reasons.push(`You chose activities linked to ${formatList(interests.slice(0, 3).map((i) => INTEREST_META[i.interestId].label.toLowerCase()))}.`);
  const keen = willingness.filter((w) => w.willingness >= 60);
  if (keen.length) reasons.push(`You said you are willing to learn ${formatList(keen.slice(0, 3).map((w) => w.label.toLowerCase()))}.`);
  if (abilities.length) {
    reasons.push(`Your answers were strong on the ${formatList(abilities.map((c) => APTITUDE_LABELS[c].toLowerCase()))} questions asked.`);
  }
  if (traits.length) reasons.push(`Your preference for ${formatList(traits.slice(0, 2).map((t) => TRAITS[t.trait].phrase))} is useful in this work.`);
  if (subjects.length) reasons.push(`You enjoy ${formatList(subjects.map((s) => SUBJECT_LABELS[s]))}, which connects to this path.`);
  if (values.length) reasons.push(`It can offer something you valued: ${formatList(values.slice(0, 2).map((v) => VALUE_LABELS[v.valueId].toLowerCase()))}.`);

  const development = toDevelop.slice(0, 4).map((s) => {
    const keenToLearn = (s.willingness ?? 0) >= 60;
    if (s.status === "never_tried") return keenToLearn ? `${s.label}: new to you, and you are keen to start.` : `${s.label}: new to you. A short taster would show whether it suits you.`;
    if (s.status === "building") return `${s.label}: build on what you have started.`;
    return `${s.label}: not explored yet.`;
  });

  return {
    matchingInterests: interests.map((i) => i.label),
    relevantAbilities: abilities.map((c) => APTITUDE_LABELS[c]),
    existingSkills: existing.map((id) => SKILL_META[id].label),
    skillsToDevelop: toDevelop,
    learningWillingness: willingness,
    reasons,
    developmentOpportunities: development,
  };
}

export function scoreCareer(profile: UnifiedStudentProfile, career: CareerProfile, careers: CareerProfile[]): Recommendation {
  const breakdown = SCORE_COMPONENTS.map((key) => {
    const component = COMPONENTS[key](profile, career);
    const usable = component.score !== null && component.coverage >= RULES.minComponentCoverage;
    return {
      key,
      label: SCORE_LABELS[key],
      weight: SCORE_WEIGHTS[key],
      score: usable ? Math.round(component.score! * 100) : null,
      coverage: usable ? Math.round(clamp(component.coverage) * 100) : 0,
      explanation: component.explanation,
      raw: usable ? { score: component.score!, coverage: clamp(component.coverage) } : null,
    };
  });

  const used = breakdown.filter((b) => b.raw);
  const evidenceCoverage = total(used.map((b) => b.weight * b.raw!.coverage));
  const interestCoverage = breakdown.find((b) => b.key === "interest")!.raw?.coverage ?? 0;
  const sufficient = evidenceCoverage >= RULES.minOverallCoverage && interestCoverage >= RULES.minInterestCoverage;
  // Thin evidence is pulled toward neutral so one lucky answer cannot dominate.
  const index = sufficient
    ? weightedMean(
        used.map((b) => ({
          weight: b.weight,
          value: RULES.neutralScore + (b.raw!.score - RULES.neutralScore) * Math.min(1, b.raw!.coverage / RULES.fullTrustCoverage),
        })),
      )
    : null;
  const compatibilityIndex = index === null ? null : Math.round(index * 100);

  const limitations: string[] = [];
  if (!sufficient) limitations.push("There is not enough evidence to show a match index for this career.");
  const missing = breakdown.filter((b) => !b.raw).map((b) => b.label.toLowerCase());
  if (missing.length) limitations.push(`No usable evidence for ${formatList(missing)}.`);
  const stream = profile.academics.currentStream;
  if (stream && !career.suitableStreams.includes(stream)) {
    limitations.push(`Your current stream (${STREAM_LABELS[stream]}) may not lead directly here. Check eligibility with official sources.`);
  }
  limitations.push("Career requirements are provisional and have not been reviewed by a careers expert.");

  return {
    careerId: career.id,
    careerName: career.name,
    industry: career.industry,
    compatibilityIndex,
    evidenceCoverage: Math.round(evidenceCoverage * 100),
    confidence: evidenceCoverage >= RULES.confidence.good ? "good" : evidenceCoverage >= RULES.confidence.moderate ? "moderate" : "limited",
    breakdown: breakdown.map(({ key, label, weight, score, coverage, explanation }) => ({ key, label, weight, score, coverage, explanation })),
    ...describe(profile, career),
    alternatives: career.relatedCareers.flatMap((id) => {
      const related = careers.find((c) => c.id === id);
      return related ? [{ careerId: related.id, careerName: related.name }] : [];
    }),
    limitations,
    readiness: readiness(profile, career),
    explorationSuitability:
      compatibilityIndex === null ? "insufficient"
      : compatibilityIndex >= RULES.suitability.strong ? "strong"
      : compatibilityIndex >= RULES.suitability.promising ? "promising"
      : "worth_a_look",
    explanationSource: "rules",
  };
}

/** At most this many of the top results may come from one industry. */
const MAX_PER_INDUSTRY = 3;

export function recommendCareers(profile: UnifiedStudentProfile, careers: CareerProfile[], now: Date): RecommendationSet {
  const ranked = careers
    .map((career) => scoreCareer(profile, career, careers))
    .filter((r) => r.compatibilityIndex !== null && r.matchingInterests.length > 0)
    .sort(
      (a, b) =>
        b.compatibilityIndex! - a.compatibilityIndex! ||
        b.evidenceCoverage - a.evidenceCoverage ||
        a.careerId.localeCompare(b.careerId),
    );

  const items: Recommendation[] = [];
  const perIndustry = new Map<string, number>();
  for (const candidate of ranked) {
    const count = perIndustry.get(candidate.industry) ?? 0;
    if (count >= MAX_PER_INDUSTRY) continue;
    items.push(candidate);
    perIndustry.set(candidate.industry, count + 1);
    if (items.length === RULES.topCount) break;
  }

  const notes = ["A compatibility index compares your answers with a provisional career profile. It is not a probability of success."];
  if (items.length === 0) {
    notes.push("There was not enough evidence to suggest careers. Retake the assessment and answer more questions, or explore the career catalogue.");
  } else if (items.length < RULES.topCount) {
    notes.push(`Only ${items.length} career${items.length === 1 ? "" : "s"} had enough evidence to show.`);
  }

  return {
    status: items.length > 0 ? "ok" : "insufficient_evidence",
    items,
    consideredCount: careers.length,
    generatedAt: now.toISOString(),
    scoringVersion: SCORING_VERSION,
    notes,
  };
}
