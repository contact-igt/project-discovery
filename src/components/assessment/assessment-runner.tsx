"use client";

import { AlertCircle, ArrowLeft, ArrowRight, Check, LoaderCircle, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DOMAIN_LABELS } from "@/content/competencies/domain-labels";
import type { OptionId, SubmittedAnswer } from "@/contracts/question";
import type { SessionView } from "@/contracts/session";
import { apiRequest, ApiError } from "@/lib/client/api";
import { useHydrated } from "@/lib/client/use-hydrated";
import { cn } from "@/lib/utils";

/** questionId -> chosen option, or "skip". */
type Answers = Record<string, OptionId | "skip">;
type SaveState = "idle" | "saving" | "saved" | "failed";

const toSubmitted = (answers: Answers): SubmittedAnswer[] =>
  Object.entries(answers).map(([questionId, value]) =>
    value === "skip"
      ? { questionId, selectedOptionId: null, skipped: true }
      : { questionId, selectedOptionId: value, skipped: false },
  );

const fromDraft = (draft: SubmittedAnswer[]): Answers =>
  Object.fromEntries(draft.map((a) => [a.questionId, a.selectedOptionId ?? "skip"]));

export function AssessmentRunner({ initial }: { initial: SessionView }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const batch = initial.batch!;
  const { questions } = batch;
  const base = `/api/assessment/${initial.sessionId}`;

  const [answers, setAnswers] = useState<Answers>(() => fromDraft(batch.draft));
  const [index, setIndex] = useState(() => {
    const first = questions.findIndex((q) => !fromDraft(batch.draft)[q.id]);
    return first === -1 ? questions.length : first;
  });
  // A committed batch can no longer be edited; it only needs to finish processing.
  const [committed, setCommitted] = useState(batch.status === "SUBMITTED");
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [save, setSave] = useState<SaveState>("idle");
  const saveQueue = useRef<Promise<unknown>>(Promise.resolve());
  const heading = useRef<HTMLHeadingElement>(null);
  const navigated = useRef(false);

  useEffect(() => {
    if (navigated.current) heading.current?.focus();
  }, [index]);

  const saveDraft = useCallback(
    (next: Answers) => {
      setSave("saving");
      // Saves run in order, so an older draft can never overwrite a newer one.
      saveQueue.current = saveQueue.current.then(() =>
        apiRequest<SessionView>(`${base}/answers`, {
          method: "POST",
          body: { mode: "draft", batchId: batch.id, revision: initial.revision, answers: toSubmitted(next) },
        }).then(
          () => setSave("saved"),
          () => setSave("failed"),
        ),
      );
    },
    [base, batch.id, initial.revision],
  );

  function choose(questionId: string, value: OptionId | "skip") {
    const next = { ...answers, [questionId]: value };
    setAnswers(next);
    saveDraft(next);
  }

  function goTo(next: number) {
    navigated.current = true;
    setIndex(next);
  }

  async function submit() {
    setProcessing(true);
    setError(null);
    await saveQueue.current;
    try {
      // Retrying sends the same batch id and answers, so nothing is recorded twice.
      const view = await apiRequest<SessionView>(`${base}/answers`, {
        method: "POST",
        body: { mode: "submit", batchId: batch.id, revision: initial.revision, answers: toSubmitted(answers) },
      });
      if (view.status === "COMPLETED") router.push(`/results/${initial.sessionId}`);
    } catch (caught) {
      const failure = caught instanceof ApiError ? caught : new ApiError("INTERNAL_ERROR", "Something went wrong.", true);
      // The answers may already be stored; ask the server which state we are in.
      const view = await apiRequest<SessionView>(base).catch(() => null);
      if (view?.status === "COMPLETED") return router.push(`/results/${initial.sessionId}`);
      if (view?.stage === "processing") setCommitted(true);
      setError(failure);
      setProcessing(false);
    }
  }

  async function startOver() {
    if (!window.confirm("Start over? Your answers for this assessment will be cleared.")) return;
    setError(null);
    try {
      await saveQueue.current;
      await apiRequest(`${base}/reset`, { method: "POST", body: {} });
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught : new ApiError("INTERNAL_ERROR", "Could not reset.", true));
    }
  }

  const errorBox = error && (
    <div role="alert" className="space-y-3 rounded-xl bg-danger-soft p-4 text-sm text-danger">
      <p className="flex gap-2"><AlertCircle aria-hidden className="size-5 shrink-0" />{error.message}</p>
      {error.code === "STALE_REVISION" ? (
        <Button variant="outline" size="sm" onClick={() => window.location.reload()}>Reload page</Button>
      ) : null}
    </div>
  );

  if (processing) {
    return (
      <div role="status" className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-28 text-center">
        <LoaderCircle aria-hidden className="size-10 animate-spin text-primary" />
        <h1 className="text-xl font-semibold">Preparing your results based on your responses.</h1>
        <p className="text-sm text-muted-foreground">Your answers are saved.</p>
      </div>
    );
  }

  const answeredCount = Object.values(answers).filter((v) => v !== "skip").length;
  const skippedCount = Object.values(answers).length - answeredCount;
  const review = committed || index >= questions.length;
  const question = questions[Math.min(index, questions.length - 1)]!;
  const selected = answers[question.id];
  const missing = questions.length - answeredCount - skippedCount;

  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 py-6 sm:px-6 sm:py-10">
      <ol aria-label="Stages" className="grid grid-cols-3 gap-2 text-xs sm:text-sm">
        {["Your answers", "Review", "Results"].map((stage, i) => (
          <li key={stage} aria-current={i === (review ? 1 : 0) ? "step" : undefined} className="space-y-1.5">
            <div className={cn("h-1.5 rounded-full", i <= (review ? 1 : 0) ? "bg-primary" : "bg-border")} />
            <span className={i === (review ? 1 : 0) ? "font-semibold" : "text-muted-foreground"}>{stage}</span>
          </li>
        ))}
      </ol>

      {review ? (
        <Card>
          <CardContent className="space-y-5">
            <h1 ref={heading} tabIndex={-1} className="text-2xl font-semibold outline-none">
              {committed ? "Your answers are saved" : "Ready to see your results?"}
            </h1>
            <p className="text-muted-foreground">
              {committed
                ? "They were submitted but results are not ready yet. Finish preparing them below."
                : `${answeredCount} answered, ${skippedCount} skipped${missing > 0 ? `, ${missing} not yet seen` : ""}. After you submit, answers can't be edited.`}
            </p>
            {!committed && (
              <ul className="grid grid-cols-8 gap-2" aria-label="Go to a question">
                {questions.map((q, i) => {
                  const state = !answers[q.id] ? "not answered" : answers[q.id] === "skip" ? "skipped" : "answered";
                  return (
                    <li key={q.id}>
                      <button type="button" onClick={() => goTo(i)} aria-label={`Question ${i + 1}, ${state}`}
                        className={cn("h-10 w-full rounded-lg border text-sm", state === "answered" ? "border-primary bg-primary-soft text-primary-hover" : state === "skipped" ? "border-border bg-muted text-muted-foreground" : "border-dashed border-slate-400")}>
                        {i + 1}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            {errorBox}
            <div className="flex flex-wrap justify-between gap-3">
              {!committed ? (
                <Button variant="outline" onClick={() => goTo(questions.length - 1)}><ArrowLeft aria-hidden /> Previous</Button>
              ) : <span />}
              <Button onClick={submit} disabled={!hydrated || (!committed && missing > 0)}>
                {error ? "Retry" : committed ? "Finish preparing results" : "Submit answers"}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant="secondary">{DOMAIN_LABELS[question.domain]}</Badge>
              <span className="text-sm text-muted-foreground">Question {index + 1} of {questions.length}</span>
            </div>
            <fieldset disabled={!hydrated} className="space-y-3">
              <legend className="mb-4">
                <h1 ref={heading} tabIndex={-1} className="text-xl font-semibold leading-snug outline-none sm:text-2xl">{question.question}</h1>
              </legend>
              {question.options.map((option) => (
                <label key={option.id}
                  className={cn(
                    "flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border-2 p-3 transition-colors sm:p-4",
                    "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary",
                    selected === option.id ? "border-primary bg-primary-soft" : "border-border bg-surface hover:border-slate-300",
                  )}>
                  <input type="radio" name={question.id} value={option.id} className="sr-only"
                    checked={selected === option.id} onChange={() => choose(question.id, option.id)} />
                  <span aria-hidden className={cn("grid size-8 shrink-0 place-items-center rounded-lg text-sm font-semibold", selected === option.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                    {selected === option.id ? <Check className="size-4" /> : option.id}
                  </span>
                  <span className="text-sm sm:text-base">{option.label}</span>
                </label>
              ))}
            </fieldset>
            {!question.required && (
              <button type="button" disabled={!hydrated} aria-pressed={selected === "skip"}
                onClick={() => { choose(question.id, "skip"); goTo(index + 1); }}
                className="rounded-lg text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">
                {selected === "skip" ? "Skipped — tap to continue" : "Skip / prefer not to answer"}
              </button>
            )}
            {errorBox}
            <div className="flex justify-between gap-3 border-t border-border pt-5">
              <Button variant="outline" disabled={index === 0} onClick={() => goTo(index - 1)}><ArrowLeft aria-hidden /> Previous</Button>
              <Button disabled={!selected} onClick={() => goTo(index + 1)}>
                {index === questions.length - 1 ? "Review" : "Next"} <ArrowRight aria-hidden />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <p aria-live="polite">
          {save === "saving" ? "Saving…" : save === "saved" ? "Draft saved. You can close this page and resume later." : save === "failed" ? (
            <button type="button" className="text-danger underline" onClick={() => saveDraft(answers)}>Draft not saved. Retry</button>
          ) : "Answers save automatically."}
        </p>
        <button type="button" onClick={startOver} disabled={!hydrated} className="inline-flex items-center gap-1.5 rounded-lg hover:text-foreground">
          <RotateCcw aria-hidden className="size-4" /> Start over
        </button>
      </div>
    </div>
  );
}
