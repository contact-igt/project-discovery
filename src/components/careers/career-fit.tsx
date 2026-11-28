import { BulletList, Section } from "@/components/layout/page";
import { READINESS_TEXT, ScoreBreakdown, SUITABILITY_TEXT } from "@/components/results/recommendation-card";
import { Meter } from "@/components/shared/meter";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import type { Recommendation } from "@/contracts/recommendation";

export function CareerFit({ recommendation: r }: { recommendation: Recommendation }) {
  return (
    <Section id="fit" title="How this matches you" description="Based only on your assessment answers. Not a probability of success.">
      <div className="grid gap-4 md:grid-cols-3">
        <Card><CardContent className="space-y-3">
          <CardTitle>Exploration suitability</CardTitle>
          <p className="text-2xl font-semibold text-primary">{SUITABILITY_TEXT[r.explorationSuitability]}</p>
          <Meter label="Compatibility index" value={r.compatibilityIndex} />
          <Meter label="Evidence coverage" value={r.evidenceCoverage} tone="secondary" />
        </CardContent></Card>
        <Card><CardContent className="space-y-3">
          <CardTitle>Current readiness</CardTitle>
          <p className="text-2xl font-semibold">{READINESS_TEXT[r.readiness.level]}</p>
          <p className="text-sm text-muted-foreground">{r.readiness.explanation}</p>
        </CardContent></Card>
        <Card><CardContent className="space-y-3">
          <CardTitle>Development opportunities</CardTitle>
          <BulletList items={r.developmentOpportunities} />
        </CardContent></Card>
      </div>
      <Card><CardContent className="space-y-4">
        <CardTitle>Why this career matches you</CardTitle>
        {r.reasons.length ? <BulletList items={r.reasons} /> : <p className="text-sm text-muted-foreground">Your answers do not yet point towards this career. That is fine; explore it if you are curious.</p>}
        <ScoreBreakdown recommendation={r} />
      </CardContent></Card>
    </Section>
  );
}
