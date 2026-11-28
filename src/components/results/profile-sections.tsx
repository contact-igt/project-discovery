import { EvidenceList } from "@/components/shared/evidence";
import { Meter } from "@/components/shared/meter";
import { BulletList, Section } from "@/components/layout/page";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import {
  APTITUDE_COMPETENCIES,
  APTITUDE_LABELS,
  INTEREST_META,
  LEARNING_DOMAIN_IDS,
  LEARNING_DOMAIN_LABELS,
  RIASEC_CODES,
  RIASEC_LABELS,
  STUDY_TIME_LABELS,
  SUBJECT_LABELS,
} from "@/content/competencies/vocabulary";
import type { SkillRecord, UnifiedStudentProfile } from "@/contracts/profile";
import { RiasecChart } from "./riasec-chart";

type Props = { profile: UnifiedStudentProfile };

const COVERAGE_LABELS: [keyof UnifiedStudentProfile["coverage"], string][] = [
  ["interests", "Interests"],
  ["aptitude", "Aptitude"],
  ["learningWillingness", "Willingness to learn"],
  ["personality", "Working preferences"],
  ["skills", "Skills"],
  ["academics", "Studies"],
  ["careerValues", "Career values"],
];

export function CoverageCard({ profile }: Props) {
  return (
    <Card>
      <CardContent className="space-y-4">
        <div>
          <CardTitle>Evidence coverage</CardTitle>
          <p className="text-sm text-muted-foreground">How much was explored, out of 100. This is not a score of you.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {COVERAGE_LABELS.map(([key, label]) => (
            <Meter key={key} label={label} value={profile.coverage[key]} tone="secondary" />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export function PersonalitySection({ profile }: Props) {
  const { personality } = profile;
  return (
    <Section id="preferences" title="Personality and behavioural preferences" description="Provisional preferences from school situations. They can differ by situation and change over time.">
      <p className="max-w-3xl text-sm">{personality.summary}</p>
      <div className="grid gap-4 md:grid-cols-2">
        {personality.observations.map((o) => (
          <Card key={o.trait}>
            <CardContent className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle>{o.label}</CardTitle>
                <Badge variant={o.needsValidation ? "warning" : "secondary"}>{o.needsValidation ? "Needs more evidence" : "Seen more than once"}</Badge>
              </div>
              <p className="text-sm text-muted-foreground">{o.description}</p>
              <EvidenceList evidence={o.evidence} />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardContent className="space-y-3">
            <CardTitle>Strengths</CardTitle>
            {personality.strengths.length === 0 ? (
              <p className="text-sm text-muted-foreground">No preference has appeared often enough to call it a strength yet.</p>
            ) : (
              personality.strengths.map((s) => (
                <div key={s.id} className="space-y-1">
                  <p className="text-sm font-medium">{s.label}</p>
                  <p className="text-sm text-muted-foreground">{s.description}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-3">
            <CardTitle>Development opportunities</CardTitle>
            {personality.developmentAreas.length === 0 ? (
              <p className="text-sm text-muted-foreground">Answer more situation questions to get suggestions.</p>
            ) : (
              personality.developmentAreas.map((s) => (
                <div key={s.id} className="space-y-1">
                  <p className="text-sm font-medium">{s.label}</p>
                  <p className="text-sm text-muted-foreground">{s.description}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </Section>
  );
}

export function InterestSection({ profile }: Props) {
  const { interests } = profile;
  const explored = interests.domainInterests.filter((i) => i.opportunities > 0);
  const strongest = explored.filter((i) => interests.dominantInterests.includes(i.interestId));
  const alternatives = explored.filter((i) => !interests.dominantInterests.includes(i.interestId));
  return (
    <Section id="interests" title="Interest analysis" description="Based on the activities you picked. Strength is provisional.">
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-3">
            <CardTitle>RIASEC interest types</CardTitle>
            <RiasecChart data={RIASEC_CODES.map((code) => ({ name: RIASEC_LABELS[code], strength: interests.riasec[code].strength, answers: interests.riasec[code].opportunities }))} />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-4">
            <CardTitle>Strongest explored interests</CardTitle>
            {strongest.length === 0 && <p className="text-sm text-muted-foreground">No interest stood out clearly yet.</p>}
            {strongest.map((i) => (
              <div key={i.interestId} className="space-y-1.5">
                <Meter label={i.label} value={i.strength} detail={i.needsValidation ? "one answer so far" : `${i.evidenceCount} answers`} />
                <EvidenceList evidence={i.evidence} />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardContent className="space-y-3">
            <CardTitle>Alternatives worth exploring</CardTitle>
            <p className="text-sm text-muted-foreground">Offered but not often chosen. Short activities can still change your mind.</p>
            <ul className="flex flex-wrap gap-2">
              {alternatives.slice(0, 10).map((i) => <li key={i.interestId}><Badge variant="outline">{i.label}</Badge></li>)}
            </ul>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-3">
            <CardTitle>Not yet explored</CardTitle>
            {interests.unexploredInterests.length === 0 ? (
              <p className="text-sm text-muted-foreground">Every area was offered at least once.</p>
            ) : (
              <ul className="flex flex-wrap gap-2">
                {interests.unexploredInterests.map((id) => <li key={id}><Badge variant="outline">{INTEREST_META[id].label}</Badge></li>)}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </Section>
  );
}

const PROFICIENCY_TEXT = { NOT_ASSESSED: "Not assessed", BEGINNER: "Beginner", DEVELOPING: "Developing", INTERMEDIATE: "Intermediate", ADVANCED: "Advanced" } as const;
const EXPOSURE_TEXT = { NEVER_TRIED: "Never tried", LIMITED_EXPOSURE: "Tried a little", REGULAR_EXPOSURE: "Does it regularly", PROJECT_EXPERIENCE: "Has done a project", UNKNOWN: "Not asked" } as const;

function skillGroups(skills: SkillRecord[]) {
  return [
    { title: "Existing skills", empty: "None confirmed yet.", items: skills.filter((s) => s.relationship.startsWith("HAS_")) },
    { title: "Demonstrated in questions", empty: "No practical skill checks were included in this question set.", items: skills.filter((s) => s.demonstratedProficiency) },
    { title: "Self-reported", empty: "No skills reported yet.", items: skills.filter((s) => s.exposure !== "UNKNOWN" || s.selfReportedProficiency) },
    { title: "Willing to develop", empty: "No skill-linked willingness recorded.", items: skills.filter((s) => !s.relationship.startsWith("HAS_") && (s.learningWillingness ?? 0) >= 60) },
  ];
}

export function SkillSection({ profile }: Props) {
  const all = [...profile.skills.technicalSkills, ...profile.skills.nonTechnicalSkills];
  const unknown = all.filter((s) => s.validationStatus === "NOT_ASSESSED" && s.learningWillingness === null);
  return (
    <Section id="skills" title="Skills analysis" description="What you have tried and what you want to learn are recorded separately. Unknown is never counted as weak.">
      <div className="grid gap-4 md:grid-cols-2">
        {skillGroups(all).map((group) => (
          <Card key={group.title}>
            <CardContent className="space-y-3">
              <CardTitle>{group.title}</CardTitle>
              {group.items.length === 0 ? <p className="text-sm text-muted-foreground">{group.empty}</p> : (
                <ul className="space-y-3">
                  {group.items.map((s) => (
                    <li key={s.skillId} className="space-y-1 text-sm">
                      <p className="font-medium">{s.label}</p>
                      <p className="text-muted-foreground">
                        {EXPOSURE_TEXT[s.exposure]} · {PROFICIENCY_TEXT[s.proficiency]}
                        {s.learningWillingness !== null ? ` · willingness ${s.learningWillingness} of 100` : ""}
                      </p>
                      <EvidenceList evidence={s.evidence} />
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardContent className="space-y-3">
          <CardTitle>Not yet explored ({unknown.length})</CardTitle>
          <ul className="flex flex-wrap gap-2">{unknown.map((s) => <li key={s.skillId}><Badge variant="outline">{s.label}</Badge></li>)}</ul>
        </CardContent>
      </Card>
    </Section>
  );
}

export function AptitudeSectionView({ profile }: Props) {
  return (
    <Section id="aptitude" title="Aptitude" description="From right-or-wrong questions only. A few items give a rough signal; this is not an IQ score or a ranking against others.">
      <Card>
        <CardContent className="grid gap-5 sm:grid-cols-2">
          {APTITUDE_COMPETENCIES.map((c) => {
            const result = profile.aptitude[c];
            return (
              <Meter key={c} label={APTITUDE_LABELS[c]} value={result?.score ?? null}
                unknownText="Insufficiently assessed"
                detail={result ? `${result.correct} of ${result.answered} correct` : undefined} />
            );
          })}
        </CardContent>
      </Card>
    </Section>
  );
}

export function LearningSection({ profile }: Props) {
  const { learningWillingness: learning, academics } = profile;
  const known = new Set(learning.domains.map((d) => d.domain));
  return (
    <Section id="learning" title="Learning willingness" description="A provisional index of what you said you would like to learn, not a prediction of how well you will learn it.">
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-4">
            {learning.domains.length === 0 && <p className="text-sm text-muted-foreground">No willingness answers yet.</p>}
            {learning.domains.map((d) => (
              <div key={d.domain} className="space-y-1.5">
                <Meter label={d.label} value={d.willingness} tone="secondary" />
                <EvidenceList evidence={d.evidence} />
              </div>
            ))}
            <p className="text-sm text-muted-foreground">
              Not asked or not chosen: {LEARNING_DOMAIN_IDS.filter((d) => !known.has(d)).map((d) => LEARNING_DOMAIN_LABELS[d]).join(", ") || "none"}.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-4 text-sm">
            <div>
              <CardTitle>How you like to learn</CardTitle>
              {learning.preferredLearningMethods.length ? <BulletList className="mt-2" items={learning.preferredLearningMethods.map((m) => m.label)} /> : <p className="text-muted-foreground">Not yet known.</p>}
            </div>
            {learning.learningConstraints.length > 0 && (
              <div><CardTitle>Practical limits to plan around</CardTitle><BulletList className="mt-2" items={learning.learningConstraints.map((c) => c.label)} /></div>
            )}
            {learning.studyTime && <p>Time available: {STUDY_TIME_LABELS[learning.studyTime]}</p>}
            <div>
              <CardTitle>Studies</CardTitle>
              <p className="mt-2">Favourite subjects: {academics.preferredSubjects.map((s) => SUBJECT_LABELS[s]).join(", ")}</p>
              {academics.challengingSubjects.length > 0 && <p>Challenging subjects: {academics.challengingSubjects.map((s) => SUBJECT_LABELS[s]).join(", ")}</p>}
              {academics.learningStyle && <p>Study style: {academics.learningStyle}</p>}
            </div>
            <div>
              <CardTitle>Career values</CardTitle>
              {profile.careerValues.some((v) => v.evidenceCount > 0) ? (
                <ul className="mt-2 flex flex-wrap gap-2">{profile.careerValues.filter((v) => v.evidenceCount > 0).map((v) => <li key={v.valueId}><Badge variant="secondary">{v.label}</Badge></li>)}</ul>
              ) : <p className="text-muted-foreground">Not yet known.</p>}
            </div>
          </CardContent>
        </Card>
      </div>
    </Section>
  );
}

export function LimitationsSection({ profile }: Props) {
  return (
    <Section id="limitations" title="Things to keep in mind">
      {profile.contradictions.length > 0 && (
        <Card>
          <CardContent className="space-y-3">
            <CardTitle>Worth reflecting on</CardTitle>
            {profile.contradictions.map((c) => (
              <div key={c.id} className="space-y-1">
                <p className="text-sm">{c.description}</p>
                <EvidenceList evidence={c.evidence} />
              </div>
            ))}
          </CardContent>
        </Card>
      )}
      <Card><CardContent><BulletList items={profile.limitations} /></CardContent></Card>
    </Section>
  );
}
