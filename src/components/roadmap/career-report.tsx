import { BulletList } from "@/components/layout/page";
import { READINESS_TEXT } from "@/components/results/recommendation-card";
import {
  APTITUDE_COMPETENCIES,
  APTITUDE_LABELS,
  RIASEC_CODES,
  RIASEC_LABELS,
  STREAM_LABELS,
  SUBJECT_LABELS,
} from "@/content/competencies/vocabulary";
import type { UnifiedStudentProfile } from "@/contracts/profile";
import type { RecommendationSet } from "@/contracts/recommendation";
import type { PublicRoadmap } from "@/contracts/roadmap";

function Part({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 border-t border-border pt-5">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

/** Plain tables and lists only, so it prints reliably. */
function Table({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <table className="w-full text-left text-sm">
      <thead><tr className="border-b border-border">{head.map((h) => <th key={h} className="py-1 pr-3 font-medium text-muted-foreground">{h}</th>)}</tr></thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.join("|")} className="print-avoid-break border-b border-border last:border-0">
            {row.map((cell, i) => <td key={i} className="py-1 pr-3 align-top">{cell}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function CareerReport({ profile, recommendations, roadmap }: { profile: UnifiedStudentProfile; recommendations: RecommendationSet; roadmap: PublicRoadmap | null }) {
  const s = profile.studentContext;
  const skills = [...profile.skills.technicalSkills, ...profile.skills.nonTechnicalSkills].filter(
    (k) => k.validationStatus !== "NOT_ASSESSED" || k.learningWillingness !== null,
  );
  return (
    <article className="space-y-6 rounded-card border border-border bg-surface p-5 sm:p-8 print:border-0 print:p-0">
      <header className="space-y-1">
        <p className="text-sm font-medium text-primary">CareerExplorer · Exploratory career report</p>
        <h1 className="text-2xl font-semibold">{s.demoName}</h1>
        <p className="text-sm text-muted-foreground">
          Class {s.grade} · {s.educationBoard}{s.stream ? ` · ${STREAM_LABELS[s.stream]}` : ""} · Favourite subjects: {s.preferredSubjects.map((x) => SUBJECT_LABELS[x]).join(", ")}
        </p>
        <p className="text-sm text-muted-foreground">Prepared {new Date(profile.generatedAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })} · synthetic prototype data</p>
      </header>

      <Part title="Student overview">
        <p className="text-sm">{profile.aiInterpretation.summary ?? profile.personality.summary}</p>
        <p className="text-sm text-muted-foreground">{profile.answeredCount} questions answered, {profile.skippedCount} skipped.</p>
      </Part>

      <Part title="Personality observations">
        {profile.personality.observations.length ? <BulletList items={profile.personality.observations.map((o) => `${o.label}: ${o.description}`)} /> : <p className="text-sm">Not enough evidence.</p>}
      </Part>

      <Part title="Interest profile">
        <Table head={["Interest type", "Provisional strength"]} rows={RIASEC_CODES.map((c) => [RIASEC_LABELS[c], profile.interests.riasec[c].strength ?? "Not explored"])} />
        <p className="text-sm">Strongest explored: {profile.interests.domainInterests.filter((i) => profile.interests.dominantInterests.includes(i.interestId)).map((i) => i.label).join(", ") || "none yet"}.</p>
      </Part>

      <Part title="Skill profile">
        {skills.length ? (
          <Table head={["Skill", "Exposure", "Level", "Willingness"]} rows={skills.map((k) => [k.label, k.exposure.replace(/_/g, " ").toLowerCase(), k.proficiency.replace(/_/g, " ").toLowerCase(), k.learningWillingness ?? "Unknown"])} />
        ) : <p className="text-sm">No skills explored.</p>}
        <p className="text-sm text-muted-foreground">Skills not listed were not explored. Unknown does not mean weak.</p>
      </Part>

      <Part title="Aptitude results">
        <Table head={["Area", "Score", "Items"]} rows={APTITUDE_COMPETENCIES.map((c) => {
          const r = profile.aptitude[c];
          return [APTITUDE_LABELS[c], r ? `${r.score} of 100` : "Insufficiently assessed", r ? `${r.correct} of ${r.answered} correct` : "—"];
        })} />
      </Part>

      <Part title="Learning willingness">
        {profile.learningWillingness.domains.length ? <Table head={["Area", "Willingness"]} rows={profile.learningWillingness.domains.map((d) => [d.label, d.willingness])} /> : <p className="text-sm">Not enough evidence.</p>}
      </Part>

      <Part title="Top career recommendations">
        {recommendations.items.length === 0 ? <p className="text-sm">There was not enough evidence to recommend careers.</p> : (
          <ol className="space-y-4">
            {recommendations.items.map((r, i) => (
              <li key={r.careerId} className="print-avoid-break space-y-1">
                <h3 className="font-semibold">{i + 1}. {r.careerName}</h3>
                <p className="text-sm text-muted-foreground">Compatibility index {r.compatibilityIndex} of 100 · evidence coverage {r.evidenceCoverage} of 100 · readiness: {READINESS_TEXT[r.readiness.level].toLowerCase()}</p>
                <BulletList items={r.reasons} />
              </li>
            ))}
          </ol>
        )}
      </Part>

      {roadmap && (
        <Part title={`Roadmap: ${roadmap.careerName}`}>
          <p className="text-sm">{roadmap.startingPoint.summary}</p>
          {roadmap.phases.map((phase) => (
            <div key={phase.key} className="print-avoid-break space-y-1">
              <h3 className="font-semibold">Phase {phase.order}: {phase.title} <span className="font-normal text-muted-foreground">({phase.duration})</span></h3>
              <p className="text-sm">{phase.objective}</p>
              <p className="text-sm"><strong>Skills:</strong> {phase.skills.join("; ")}</p>
              <p className="text-sm"><strong>Activities:</strong> {phase.activities.join("; ")}</p>
              {phase.projects.length > 0 && <p className="text-sm"><strong>Projects:</strong> {phase.projects.join("; ")}</p>}
              <ul className="text-sm">{phase.milestones.map((m) => <li key={m.id}>{roadmap.progress[m.id] ? "☑" : "☐"} {m.text}</li>)}</ul>
              {phase.alternatives.length > 0 && <p className="text-sm"><strong>Alternatives:</strong> {phase.alternatives.join("; ")}</p>}
              {phase.resources.length > 0 && <p className="text-sm"><strong>Resources:</strong> {phase.resources.map((r) => `${r.title} (${r.url})`).join("; ")}</p>}
            </div>
          ))}
        </Part>
      )}

      <Part title="Important limitations">
        <BulletList items={[...new Set([...profile.limitations, ...recommendations.notes, ...(roadmap?.limitations ?? [])])]} />
      </Part>
    </article>
  );
}
