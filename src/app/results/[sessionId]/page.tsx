import { Printer } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageContainer, Section } from "@/components/layout/page";
import { AppErrorState } from "@/components/layout/state-panel";
import {
  AptitudeSectionView,
  CoverageCard,
  InterestSection,
  LearningSection,
  LimitationsSection,
  PersonalitySection,
  SkillSection,
} from "@/components/results/profile-sections";
import { RecommendationCard } from "@/components/results/recommendation-card";
import { RetakeButton } from "@/components/results/retake-button";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getContainer } from "@/lib/server/container";
import { loadForOwner } from "@/lib/server/page-data";

export const metadata: Metadata = { title: "Your results" };

const ANCHORS = [
  ["careers", "Careers"], ["interests", "Interests"], ["preferences", "Preferences"], ["skills", "Skills"],
  ["aptitude", "Aptitude"], ["learning", "Learning"], ["limitations", "Limitations"],
];

export default async function ResultsPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;
  const loaded = await loadForOwner((owner) => getContainer().explorer.getResults(owner, sessionId));
  if (!loaded.ok) return <AppErrorState error={loaded.error} sessionId={sessionId} />;
  const { profile, recommendations } = loaded.data;
  const { studentContext: student, aiInterpretation } = profile;

  return (
    <PageContainer className="space-y-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <Badge variant="primary">Class {student.grade}</Badge>
            <Badge variant="secondary">Assessment complete</Badge>
            <Badge variant="outline">{profile.answeredCount} answered · {profile.skippedCount} skipped</Badge>
          </div>
          <h1 className="text-3xl font-semibold">{student.demoName}&rsquo;s results</h1>
          <p className="text-sm text-muted-foreground">Early signals to explore, not a verdict.</p>
        </div>
        <div className="flex flex-wrap items-start gap-2">
          <Link href={`/report/${sessionId}`} className={buttonVariants({ variant: "outline" })}><Printer aria-hidden /> Printable report</Link>
          <RetakeButton sessionId={sessionId} />
        </div>
      </header>

      <nav aria-label="Results sections" className="-mt-4 flex gap-2 overflow-x-auto pb-1">
        {ANCHORS.map(([id, label]) => (
          <a key={id} href={`#${id}`} className="whitespace-nowrap rounded-full border border-border bg-surface px-3 py-1.5 text-sm hover:border-primary">{label}</a>
        ))}
      </nav>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-3">
            <h2 className="font-semibold">Profile summary</h2>
            <p>{aiInterpretation.summary ?? profile.personality.summary}</p>
            <p className="text-xs text-muted-foreground">
              {aiInterpretation.source === "mock"
                ? "Interpretation written by the built-in demo provider. No external AI service was called."
                : "Written by fixed rules from your answers."}
            </p>
          </CardContent>
        </Card>
        <CoverageCard profile={profile} />
      </div>

      <Section id="careers" title="Careers to explore" description={recommendations.notes.join(" ")}>
        {recommendations.status === "insufficient_evidence" ? (
          <Card><CardContent className="space-y-4">
            <p>There isn&rsquo;t enough evidence to recommend careers. Skipped questions are treated as unknown, so nothing is guessed.</p>
            <Link href="/careers" className={buttonVariants()}>Browse the career catalogue</Link>
          </CardContent></Card>
        ) : (
          <div className="space-y-4">
            {recommendations.items.map((r, i) => <RecommendationCard key={r.careerId} recommendation={r} sessionId={sessionId} rank={i + 1} />)}
          </div>
        )}
      </Section>

      <InterestSection profile={profile} />
      <PersonalitySection profile={profile} />
      <SkillSection profile={profile} />
      <AptitudeSectionView profile={profile} />
      <LearningSection profile={profile} />
      <LimitationsSection profile={profile} />
    </PageContainer>
  );
}
