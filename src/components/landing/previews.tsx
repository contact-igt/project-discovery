import { CheckCircle2, Circle } from "lucide-react";
import { Meter } from "@/components/shared/meter";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

/** Hand-written examples to show the layout. They are not real or typical results. */
export function SamplePreviews() {
  return (
    <section className="border-y border-border bg-surface">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-semibold">Sample results</h2>
            <Badge variant="warning">Illustrative example</Badge>
          </div>
          <Card className="space-y-5 p-6">
            <div>
              <h3 className="font-semibold">Software Engineer</h3>
              <p className="text-sm text-muted-foreground">An example student who has never coded but is keen to learn.</p>
            </div>
            <Meter label="Compatibility index" value={78} detail="of 100" />
            <Meter label="Evidence coverage" value={62} detail="%" tone="secondary" />
            <Meter label="Current readiness" value={null} unknownText="Just starting out" />
            <p className="text-sm text-muted-foreground">An index compares answers with a career profile. It is not a chance of success.</p>
          </Card>
        </div>
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-semibold">Sample roadmap</h2>
            <Badge variant="warning">Illustrative example</Badge>
          </div>
          <Card className="p-6">
            <ol className="space-y-5">
              {[
                ["Next 30 days", "Try a block-coding project and note what you enjoy", true],
                ["Next 3–6 months", "Learn programming basics through two small projects", false],
                ["Through Class 12", "Compare streams and keep Mathematics in view", false],
                ["After Class 12", "Compare degree, diploma and other routes", false],
              ].map(([when, what, done]) => (
                <li key={String(when)} className="flex gap-3">
                  {done ? <CheckCircle2 aria-label="Completed" className="size-5 shrink-0 text-secondary-strong" /> : <Circle aria-label="Not started" className="size-5 shrink-0 text-slate-400" />}
                  <div>
                    <p className="text-sm font-semibold">{when}</p>
                    <p className="text-sm text-muted-foreground">{what}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </section>
  );
}
