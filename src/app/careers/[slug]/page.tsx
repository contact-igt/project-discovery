import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CareerFit } from "@/components/careers/career-fit";
import { BulletList, PageContainer, Section } from "@/components/layout/page";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { CAREERS, getCareer } from "@/content/careers";
import { RESOURCE_BY_ID } from "@/content/careers/resources";
import {
  APTITUDE_LABELS,
  INTEREST_META,
  SKILL_META,
  SUBJECT_LABELS,
  type AptitudeCompetency,
  type InterestId,
  type SkillId,
} from "@/content/competencies/vocabulary";
import { LATEST_SESSION_COOKIE } from "@/lib/server/auth";
import { getContainer } from "@/lib/server/container";
import { loadForOwner } from "@/lib/server/page-data";
import { scoreCareer } from "@/modules/recommendations/engine";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ session?: string | string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: getCareer((await params).slug)?.name ?? "Career" };
}

const byImportance = <K extends string>(record: Partial<Record<K, number>>) =>
  (Object.entries(record) as [K, number][]).sort((a, b) => b[1] - a[1]).map(([key]) => key);

function Tags({ items }: { items: string[] }) {
  return <ul className="flex flex-wrap gap-2">{items.map((i) => <li key={i}><Badge variant="outline">{i}</Badge></li>)}</ul>;
}

export default async function CareerPage({ params, searchParams }: Props) {
  const career = getCareer((await params).slug);
  if (!career) notFound();

  const requested = (await searchParams).session;
  const sessionId = (typeof requested === "string" ? requested : undefined) ?? (await cookies()).get(LATEST_SESSION_COOKIE)?.value;
  // Personal fit appears only for the owner of a completed assessment.
  const personal = sessionId ? await loadForOwner((owner) => getContainer().explorer.getResults(owner, sessionId)) : null;
  const fit = personal?.ok ? scoreCareer(personal.data.profile, career, CAREERS) : null;
  const suffix = fit ? `?session=${sessionId}` : "";
  const roadmapHref = fit ? `/roadmap/${sessionId}/${career.id}` : "/onboarding";

  return (
    <PageContainer className="space-y-10">
      <header className="space-y-4">
        <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
          <Link href="/careers" className="hover:text-foreground">Careers</Link> / {career.name}
          {fit && <> · <Link href={`/results/${sessionId}`} className="text-primary-hover underline">Back to results</Link></>}
        </nav>
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary">{career.industry}</Badge>
          <Badge variant="warning">{career.verificationStatus === "provisional" ? "Provisional information" : "Reviewed"}</Badge>
        </div>
        <h1 className="text-3xl font-semibold sm:text-4xl">{career.name}</h1>
        <p className="max-w-2xl text-lg text-muted-foreground">{career.description}</p>
        <Link href={roadmapHref} className={buttonVariants({ size: "lg" })}>Generate My Roadmap</Link>
        {!fit && <p className="text-sm text-muted-foreground">Complete the assessment first to get a personal roadmap.</p>}
      </header>

      {fit && <CareerFit recommendation={fit} />}

      <div className="grid gap-4 md:grid-cols-2">
        <Card><CardContent className="space-y-3"><CardTitle>Typical responsibilities</CardTitle><BulletList items={career.responsibilities} /></CardContent></Card>
        <Card><CardContent className="space-y-3">
          <CardTitle>Relevant interests</CardTitle>
          <Tags items={byImportance<InterestId>(career.interests).map((i) => INTEREST_META[i].label)} />
          <CardTitle className="pt-2">Reasoning areas used</CardTitle>
          <Tags items={byImportance<AptitudeCompetency>(career.aptitudes).map((i) => APTITUDE_LABELS[i])} />
          <CardTitle className="pt-2">Connected subjects</CardTitle>
          <Tags items={career.academicSubjects.map((s) => SUBJECT_LABELS[s])} />
        </CardContent></Card>
        <Card><CardContent className="space-y-3">
          <CardTitle>Technical skills</CardTitle>
          <Tags items={byImportance<SkillId>(career.technicalSkills).map((s) => SKILL_META[s].label)} />
          <CardTitle className="pt-2">Other skills</CardTitle>
          <Tags items={byImportance<SkillId>(career.nonTechnicalSkills).map((s) => SKILL_META[s].label)} />
        </CardContent></Card>
        <Card><CardContent className="space-y-3"><CardTitle>Skills you can learn</CardTitle><BulletList items={career.learnableSkills} /></CardContent></Card>
        <Card><CardContent className="space-y-3"><CardTitle>Academic pathways</CardTitle><BulletList items={career.educationPathways} />
          <p className="text-xs text-muted-foreground">Verify current eligibility with official sources before relying on any route.</p></CardContent></Card>
        <Card><CardContent className="space-y-3"><CardTitle>Beginner projects</CardTitle><BulletList items={career.beginnerActivities} /></CardContent></Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Section title="Learning resources" description="Links were checked for reachability only; content is not reviewed.">
          <ul className="space-y-2 text-sm">
            {career.resourceIds.flatMap((id) => RESOURCE_BY_ID.get(id) ?? []).map((r) => (
              <li key={r.id}><a href={r.url} target="_blank" rel="noopener noreferrer" className="text-primary-hover underline">{r.title}</a> <span className="text-muted-foreground">· {r.provider}</span></li>
            ))}
          </ul>
        </Section>
        <Section title="Sources to verify against" description="Not yet used to review this profile.">
          <ul className="space-y-2 text-sm">
            {career.sourceReferences.map((s) => (
              <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer" className="text-primary-hover underline">{s.title}</a></li>
            ))}
          </ul>
        </Section>
      </div>

      <Section title="Related careers">
        <ul className="flex flex-wrap gap-2">
          {career.relatedCareers.flatMap((id) => getCareer(id) ?? []).map((c) => (
            <li key={c.id}><Link href={`/careers/${c.id}${suffix}`} className={buttonVariants({ variant: "outline", size: "sm" })}>{c.name}</Link></li>
          ))}
        </ul>
      </Section>
    </PageContainer>
  );
}
