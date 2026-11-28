import { ArrowRight, Map } from "lucide-react";
import Link from "next/link";
import { Meter } from "@/components/shared/meter";
import { BulletList } from "@/components/layout/page";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { Recommendation } from "@/contracts/recommendation";

export const SUITABILITY_TEXT: Record<Recommendation["explorationSuitability"], string> = {
  strong: "Strong option to explore",
  promising: "Promising to explore",
  worth_a_look: "Worth a look",
  insufficient: "Not enough evidence",
};

export const READINESS_TEXT: Record<Recommendation["readiness"]["level"], string> = {
  not_enough_evidence: "Not enough evidence",
  starting_out: "Just starting out",
  building: "Building",
  well_placed: "Good base already",
};

export function ScoreBreakdown({ recommendation }: { recommendation: Recommendation }) {
  return (
    <details className="text-sm">
      <summary className="cursor-pointer rounded font-medium text-primary-hover">How this was calculated</summary>
      <div className="mt-3 space-y-4">
        {recommendation.breakdown.map((part) => (
          <div key={part.key} className="space-y-1">
            <Meter label={`${part.label} (weight ${Math.round(part.weight * 100)}%)`} value={part.score} detail={part.score === null ? undefined : `${part.coverage}% covered`} />
            <p className="text-xs text-muted-foreground">{part.explanation}</p>
          </div>
        ))}
      </div>
    </details>
  );
}

export function RecommendationCard({ recommendation: r, sessionId, rank }: { recommendation: Recommendation; sessionId: string; rank: number }) {
  const strengths = [...r.relevantAbilities, ...r.existingSkills];
  return (
    <Card data-testid="recommendation">
      <CardContent className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">#{rank}</Badge>
              <Badge variant="secondary">{r.industry}</Badge>
              <Badge variant="primary">{SUITABILITY_TEXT[r.explorationSuitability]}</Badge>
            </div>
            <h3 className="text-xl font-semibold">{r.careerName}</h3>
          </div>
          <div className="text-right">
            <p className="text-4xl font-semibold text-primary">{r.compatibilityIndex}</p>
            <p className="text-xs text-muted-foreground">compatibility index of 100</p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Meter label="Evidence coverage" value={r.evidenceCoverage} detail={`${r.confidence} evidence`} tone="secondary" />
          <Meter label="Current readiness" value={r.readiness.index} unknownText={READINESS_TEXT[r.readiness.level]} detail={r.readiness.index === null ? undefined : READINESS_TEXT[r.readiness.level]} />
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          <div className="space-y-2">
            <h4 className="text-sm font-semibold">Why it may suit you</h4>
            <BulletList items={r.reasons} />
          </div>
          <div className="space-y-2">
            <h4 className="text-sm font-semibold">Relevant strengths so far</h4>
            {strengths.length ? <BulletList items={strengths} /> : <p className="text-sm text-muted-foreground">None confirmed yet. That is expected early on.</p>}
          </div>
          <div className="space-y-2">
            <h4 className="text-sm font-semibold">Skills to develop</h4>
            <BulletList items={r.developmentOpportunities} />
          </div>
        </div>
        <ScoreBreakdown recommendation={r} />
        <details className="text-sm">
          <summary className="cursor-pointer rounded font-medium text-primary-hover">Limitations and alternatives</summary>
          <div className="mt-3 space-y-3">
            <BulletList items={r.limitations} />
            <p>Related careers: {r.alternatives.map((a, i) => (
              <span key={a.careerId}>{i > 0 ? ", " : ""}<Link className="text-primary-hover underline" href={`/careers/${a.careerId}?session=${sessionId}`}>{a.careerName}</Link></span>
            ))}</p>
          </div>
        </details>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Link href={`/careers/${r.careerId}?session=${sessionId}`} className={buttonVariants({ variant: "outline" })}>
            Explore Career <ArrowRight aria-hidden />
          </Link>
          <Link href={`/roadmap/${sessionId}/${r.careerId}`} className={buttonVariants()}>
            <Map aria-hidden /> Generate Roadmap
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
