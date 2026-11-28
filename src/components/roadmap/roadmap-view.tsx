"use client";

import { LoaderCircle, Printer } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { BulletList, PageContainer } from "@/components/layout/page";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Label, Select } from "@/components/ui/field";
import type { PublicRoadmap, RoadmapPhase } from "@/contracts/roadmap";
import { apiRequest, ApiError } from "@/lib/client/api";

type Option = { id: string; name: string };

interface Props {
  sessionId: string;
  career: Option;
  initial: PublicRoadmap | null;
  recommended: Option[];
  others: Option[];
}

function CareerSwitcher({ sessionId, career, recommended, others }: Omit<Props, "initial">) {
  const router = useRouter();
  return (
    <div className="space-y-2 sm:w-72">
      <Label htmlFor="career-switch">Explore another career (no need to retake)</Label>
      <Select id="career-switch" value={career.id} onChange={(e) => router.push(`/roadmap/${sessionId}/${e.target.value}`)}>
        {recommended.length > 0 && <optgroup label="Suggested for you">{recommended.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>}
        <optgroup label="All other careers">{others.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>
      </Select>
    </div>
  );
}

function Block({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return <div className="space-y-2"><h4 className="font-semibold">{title}</h4><BulletList items={items} /></div>;
}

export function RoadmapView({ initial, ...props }: Props) {
  const { sessionId, career } = props;
  const [roadmap, setRoadmap] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [progressError, setProgressError] = useState<string | null>(null);
  const [open, setOpen] = useState<string[]>(["explore"]);
  const requested = useRef(false);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const generate = useCallback(() => {
    return apiRequest<{ roadmap: PublicRoadmap }>("/api/roadmaps/generate", { method: "POST", body: { sessionId, careerId: career.id } }).then(
      (data) => setRoadmap(data.roadmap),
      (caught) => setError(caught instanceof ApiError ? caught.message : "Could not prepare the roadmap."),
    );
  }, [sessionId, career.id]);

  useEffect(() => {
    // The ref stops a second request when effects run twice in development.
    if (initial || requested.current) return;
    requested.current = true;
    void generate();
  }, [initial, generate]);

  function toggle(milestoneId: string, completed: boolean) {
    if (!roadmap) return;
    setProgressError(null);
    setRoadmap((current) => {
      if (!current) return current;
      const progress = { ...current.progress };
      if (completed) progress[milestoneId] = new Date().toISOString();
      else delete progress[milestoneId];
      return { ...current, progress };
    });
    queue.current = queue.current.then(() =>
      apiRequest<{ roadmap: PublicRoadmap }>(`/api/roadmaps/${roadmap.id}/progress`, { method: "PATCH", body: { milestoneId, completed } }).then(
        () => {},
        async () => {
          setProgressError("That change could not be saved.");
          // Show what is really stored.
          const stored = await apiRequest<{ roadmap: PublicRoadmap }>(`/api/roadmaps/${roadmap.id}`).catch(() => null);
          if (stored) setRoadmap(stored.roadmap);
        },
      ),
    );
  }

  if (!roadmap) {
    return (
      <PageContainer className="max-w-xl py-24 text-center">
        {error ? (
          <div role="alert" className="space-y-4">
            <h1 className="text-xl font-semibold">Roadmap not ready</h1>
            <p className="text-sm text-muted-foreground">{error}</p>
            <div className="flex justify-center gap-2">
              <Button onClick={() => { setError(null); void generate(); }}>Retry</Button>
              <Link href={`/results/${sessionId}`} className={buttonVariants({ variant: "outline" })}>Back to results</Link>
            </div>
          </div>
        ) : (
          <div role="status" className="space-y-4">
            <LoaderCircle aria-hidden className="mx-auto size-10 animate-spin text-primary" />
            <h1 className="text-xl font-semibold">Preparing your {career.name} roadmap.</h1>
          </div>
        )}
      </PageContainer>
    );
  }

  const milestones = roadmap.phases.flatMap((p) => p.milestones);
  const done = milestones.filter((m) => roadmap.progress[m.id]).length;
  const phaseDone = (phase: RoadmapPhase) => phase.milestones.filter((m) => roadmap.progress[m.id]).length;

  return (
    <PageContainer className="max-w-4xl space-y-8">
      <header className="space-y-4">
        <nav aria-label="Breadcrumb" className="flex flex-wrap gap-4 text-sm">
          <Link href={`/results/${sessionId}`} className="text-primary-hover underline">Back to results</Link>
          <Link href={`/careers/${career.id}?session=${sessionId}`} className="text-primary-hover underline">About this career</Link>
        </nav>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <Badge variant="primary">Class {roadmap.grade}</Badge>
            <h1 className="text-3xl font-semibold">{roadmap.careerName} roadmap</h1>
          </div>
          <CareerSwitcher {...props} />
        </div>
        <p className="text-sm text-muted-foreground">
          {roadmap.source === "ai" ? "Written with AI assistance and checked against the required format." : "Built from approved career templates and your answers (demo mode, no external AI)."}
        </p>
        <Link href={`/report/${sessionId}?career=${career.id}`} className={buttonVariants({ variant: "outline" })}><Printer aria-hidden /> Printable report</Link>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <Card><CardContent className="space-y-4 text-sm">
          <CardTitle>Your starting point</CardTitle>
          <p>{roadmap.startingPoint.summary}</p>
          <Block title="What you already have" items={roadmap.startingPoint.strengths} />
          <Block title="To develop" items={roadmap.startingPoint.toDevelop} />
          <Block title="Planning around you" items={roadmap.startingPoint.learningNotes} />
        </CardContent></Card>
        <Card><CardContent className="space-y-4 text-sm">
          <CardTitle>Your next four weeks</CardTitle>
          <BulletList items={roadmap.shortTermPlan} />
          <div className="space-y-2 border-t border-border pt-4">
            <p className="font-semibold" aria-live="polite">{done} of {milestones.length} milestones complete</p>
            <div role="progressbar" aria-label="Milestones complete" aria-valuemin={0} aria-valuemax={milestones.length} aria-valuenow={done} className="h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-secondary" style={{ width: `${(100 * done) / milestones.length}%` }} />
            </div>
          </div>
        </CardContent></Card>
      </div>

      {progressError && <p role="alert" className="rounded-xl bg-danger-soft p-3 text-sm text-danger">{progressError}</p>}

      <section aria-label="Roadmap timeline" className="space-y-3">
        <div className="flex justify-end">
          <Button variant="ghost" size="sm" onClick={() => setOpen(open.length === roadmap.phases.length ? [] : roadmap.phases.map((p) => p.key))}>
            {open.length === roadmap.phases.length ? "Collapse all" : "Expand all"}
          </Button>
        </div>
        <Accordion type="multiple" value={open} onValueChange={setOpen} asChild>
          <ol className="relative space-y-4 before:absolute before:bottom-6 before:left-[15px] before:top-6 before:w-0.5 before:bg-border">
            {roadmap.phases.map((phase) => {
              const complete = phaseDone(phase) === phase.milestones.length;
              return (
                <li key={phase.key} className="relative pl-12">
                  <span aria-hidden className={`absolute left-0 top-4 grid size-8 place-items-center rounded-full border-2 text-sm font-semibold ${complete ? "border-secondary-strong bg-secondary-strong text-white" : "border-primary bg-surface text-primary"}`}>
                    {complete ? "✓" : phase.order}
                  </span>
                  <Card className="px-4 sm:px-5">
                    <AccordionItem value={phase.key}>
                      <AccordionTrigger>
                        <span className="space-y-1">
                          <span className="block text-base font-semibold">{phase.title}</span>
                          <span className="block font-normal text-muted-foreground">{phase.duration} · {phaseDone(phase)}/{phase.milestones.length} milestones</span>
                        </span>
                      </AccordionTrigger>
                      <AccordionContent className="space-y-5">
                        <p>{phase.objective}</p>
                        <fieldset className="space-y-2">
                          <legend className="mb-2 font-semibold">Milestones</legend>
                          {phase.milestones.map((m) => (
                            <label key={m.id} className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-border p-3 has-[:checked]:bg-secondary-soft">
                              <input type="checkbox" className="mt-0.5 size-5 accent-secondary" checked={Boolean(roadmap.progress[m.id])} onChange={(e) => toggle(m.id, e.target.checked)} />
                              <span>{m.text}</span>
                            </label>
                          ))}
                        </fieldset>
                        <div className="grid gap-5 sm:grid-cols-2">
                          <Block title="Skills to learn" items={phase.skills} />
                          <Block title="Activities" items={phase.activities} />
                          <Block title="Practical projects" items={phase.projects} />
                          <Block title="Alternative pathways" items={phase.alternatives} />
                        </div>
                        {phase.resources.length > 0 && (
                          <div className="space-y-2">
                            <h4 className="font-semibold">Resources</h4>
                            <ul className="space-y-1">
                              {phase.resources.map((r) => (
                                <li key={r.id}><a href={r.url} target="_blank" rel="noopener noreferrer" className="text-primary-hover underline">{r.title}</a> <span className="text-muted-foreground">· {r.provider}{r.linkCheckedOn ? "" : " · link not checked"}</span></li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </AccordionContent>
                    </AccordionItem>
                  </Card>
                </li>
              );
            })}
          </ol>
        </Accordion>
      </section>

      <Card><CardContent className="space-y-2"><CardTitle>Keep in mind</CardTitle><BulletList items={roadmap.limitations} /></CardContent></Card>
    </PageContainer>
  );
}
