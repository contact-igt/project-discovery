"use client";

import { ArrowLeft, ArrowRight, Info, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CheckChip, Input, Label, Select } from "@/components/ui/field";
import {
  EDUCATION_BOARDS,
  STREAM_IDS,
  STREAM_LABELS,
  SUBJECT_IDS,
  SUBJECT_LABELS,
  type StreamId,
  type SubjectId,
} from "@/content/competencies/vocabulary";
import type { SessionView } from "@/contracts/session";
import { studentContextSchema } from "@/contracts/student";
import { apiRequest, ApiError } from "@/lib/client/api";
import { useHydrated } from "@/lib/client/use-hydrated";

const STEPS = ["About you", "Subjects", "Career ideas"] as const;
const STEP_FIELDS: string[][] = [["demoName", "grade", "educationBoard", "stream"], ["preferredSubjects", "challengingSubjects"], ["careerInterests"]];
const MAX = { preferred: 6, challenging: 4, careers: 5 };

interface FormState {
  demoName: string;
  grade: string;
  educationBoard: string;
  stream: string;
  preferredSubjects: SubjectId[];
  challengingSubjects: SubjectId[];
  careerInterests: string[];
  unsureAboutCareer: boolean;
}

const EMPTY: FormState = {
  demoName: "",
  grade: "10",
  educationBoard: "State Board",
  stream: "",
  preferredSubjects: [],
  challengingSubjects: [],
  careerInterests: [],
  unsureAboutCareer: false,
};

function toContext(form: FormState) {
  return {
    demoName: form.demoName,
    grade: Number(form.grade),
    educationBoard: form.educationBoard,
    stream: Number(form.grade) >= 11 && form.stream ? (form.stream as StreamId) : null,
    preferredSubjects: form.preferredSubjects,
    challengingSubjects: form.challengingSubjects,
    careerInterests: form.unsureAboutCareer ? [] : form.careerInterests,
    unsureAboutCareer: form.unsureAboutCareer,
    preferredLanguage: "en" as const,
  };
}

const toggle = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

export function OnboardingForm({ careers }: { careers: { id: string; name: string; industry: string }[] }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const ready = useHydrated();
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    if (moved.current) heading.current?.focus();
  }, [step]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  function validate(fields: string[]): boolean {
    const result = studentContextSchema.safeParse(toContext(form));
    const found: Record<string, string> = {};
    if (!result.success) {
      for (const issue of result.error.issues) {
        const key = String(issue.path[0]);
        if (fields.includes(key)) found[key] ??= issue.message;
      }
    }
    setErrors(found);
    return Object.keys(found).length === 0;
  }

  const go = (next: number) => {
    moved.current = true;
    setStep(next);
  };

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!validate(STEP_FIELDS[step]!)) return;
    if (step < STEPS.length - 1) return go(step + 1);
    setSubmitting(true);
    setServerError(null);
    try {
      const view = await apiRequest<SessionView>("/api/assessment/start", { method: "POST", body: toContext(form) });
      router.push(`/assessment/${view.sessionId}`);
    } catch (error) {
      setServerError(error instanceof ApiError ? error.message : "Could not start the assessment.");
      setSubmitting(false);
    }
  }

  const errorText = (key: string) =>
    errors[key] ? <p id={`${key}-error`} role="alert" className="text-sm text-danger">{errors[key]}</p> : null;

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex gap-3 rounded-card bg-warning-soft p-4 text-sm text-warning">
        <Info aria-hidden className="mt-0.5 size-5 shrink-0" />
        <p><strong>Prototype notice:</strong> use a made-up student profile. Do not enter a real name or contact details.</p>
      </div>

      <ol className="grid grid-cols-3 gap-2" aria-label="Progress">
        {STEPS.map((name, i) => (
          <li key={name} aria-current={i === step ? "step" : undefined} className="space-y-2">
            <div className={`h-1.5 rounded-full ${i <= step ? "bg-primary" : "bg-border"}`} />
            <p className={`text-xs sm:text-sm ${i === step ? "font-semibold" : "text-muted-foreground"}`}>{i + 1}. {name}</p>
          </li>
        ))}
      </ol>

      <Card>
        <CardContent>
          <form onSubmit={submit} noValidate>
            {/* Disabled until interactive, so nothing typed early is lost. */}
            <fieldset disabled={!ready || submitting} className="space-y-6">
              <h1 ref={heading} tabIndex={-1} className="text-2xl font-semibold outline-none">
                {["Tell us about the demo student", "Which subjects stand out?", "Any career ideas yet?"][step]}
              </h1>

              {step === 0 && (
                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="demoName">Demo student name</Label>
                    <Input id="demoName" value={form.demoName} maxLength={40} autoComplete="off" placeholder="For example, Demo Student"
                      aria-invalid={!!errors.demoName} aria-describedby={errors.demoName ? "demoName-error" : undefined}
                      onChange={(e) => set("demoName", e.target.value)} />
                    {errorText("demoName")}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="grade">Current class</Label>
                    <Select id="grade" value={form.grade} onChange={(e) => set("grade", e.target.value)}>
                      {[9, 10, 11, 12].map((g) => <option key={g} value={g}>Class {g}</option>)}
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="board">Education board</Label>
                    <Select id="board" value={form.educationBoard} onChange={(e) => set("educationBoard", e.target.value)}>
                      {EDUCATION_BOARDS.map((b) => <option key={b}>{b}</option>)}
                    </Select>
                  </div>
                  {Number(form.grade) >= 11 && (
                    <div className="space-y-2">
                      <Label htmlFor="stream">Academic stream</Label>
                      <Select id="stream" value={form.stream} onChange={(e) => set("stream", e.target.value)}>
                        <option value="">Prefer not to say</option>
                        {STREAM_IDS.map((s) => <option key={s} value={s}>{STREAM_LABELS[s]}</option>)}
                      </Select>
                    </div>
                  )}
                  <div className="space-y-2">
                    <Label htmlFor="language">Preferred language</Label>
                    <Select id="language" defaultValue="en">
                      <option value="en">English</option>
                      <option value="ta" disabled>Tamil (planned)</option>
                    </Select>
                  </div>
                </div>
              )}

              {step === 1 && (
                <div className="space-y-6">
                  <fieldset className="space-y-3">
                    <legend className="mb-3 text-sm font-medium">Favourite subjects (choose 1 to {MAX.preferred})</legend>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {SUBJECT_IDS.map((s) => (
                        <CheckChip key={s} checked={form.preferredSubjects.includes(s)}
                          disabled={!form.preferredSubjects.includes(s) && form.preferredSubjects.length >= MAX.preferred}
                          onChange={() => set("preferredSubjects", toggle(form.preferredSubjects, s))}>
                          {SUBJECT_LABELS[s]}
                        </CheckChip>
                      ))}
                    </div>
                    {errorText("preferredSubjects")}
                  </fieldset>
                  <details className="rounded-xl border border-border p-4">
                    <summary className="cursor-pointer text-sm font-medium">Subjects that feel challenging (optional)</summary>
                    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {SUBJECT_IDS.map((s) => (
                        <CheckChip key={s} aria-label={`${SUBJECT_LABELS[s]} is challenging`} checked={form.challengingSubjects.includes(s)}
                          disabled={!form.challengingSubjects.includes(s) && form.challengingSubjects.length >= MAX.challenging}
                          onChange={() => set("challengingSubjects", toggle(form.challengingSubjects, s))}>
                          {SUBJECT_LABELS[s]}
                        </CheckChip>
                      ))}
                    </div>
                  </details>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  <CheckChip checked={form.unsureAboutCareer} onChange={() => set("unsureAboutCareer", !form.unsureAboutCareer)}>
                    I am not sure what career I want to pursue.
                  </CheckChip>
                  <fieldset disabled={form.unsureAboutCareer} className="space-y-3">
                    <legend className="mb-3 text-sm text-muted-foreground">
                      Or pick up to {MAX.careers} you are curious about. This does not change your scores.
                    </legend>
                    <div className="grid max-h-80 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                      {careers.map((c) => (
                        <CheckChip key={c.id} checked={!form.unsureAboutCareer && form.careerInterests.includes(c.id)}
                          disabled={form.unsureAboutCareer || (!form.careerInterests.includes(c.id) && form.careerInterests.length >= MAX.careers)}
                          onChange={() => set("careerInterests", toggle(form.careerInterests, c.id))}>
                          {c.name}
                        </CheckChip>
                      ))}
                    </div>
                  </fieldset>
                  {errorText("careerInterests")}
                </div>
              )}

              {serverError && <p role="alert" className="rounded-xl bg-danger-soft p-3 text-sm text-danger">{serverError}</p>}

              <div className="flex justify-between gap-3">
                <Button variant="outline" onClick={() => go(step - 1)} className={step === 0 ? "invisible" : undefined}>
                  <ArrowLeft aria-hidden /> Back
                </Button>
                <Button type="submit">
                  {submitting ? <><LoaderCircle aria-hidden className="animate-spin" /> Starting…</>
                    : step === STEPS.length - 1 ? "Start assessment" : <>Continue <ArrowRight aria-hidden /></>}
                </Button>
              </div>
            </fieldset>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
