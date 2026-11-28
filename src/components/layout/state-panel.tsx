import { AlertCircle, Clock, FileQuestion, Lock } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { ErrorCode } from "@/lib/errors";

const ICONS = { lock: Lock, clock: Clock, missing: FileQuestion, error: AlertCircle };

export function StatePanel({
  icon = "error",
  title,
  message,
  actions = [{ href: "/onboarding", label: "Start an assessment" }],
}: {
  icon?: keyof typeof ICONS;
  title: string;
  message: string;
  actions?: { href: string; label: string }[];
}) {
  const Icon = ICONS[icon];
  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <Card className="space-y-4 p-8 text-center">
        <Icon aria-hidden className="mx-auto size-8 text-primary" />
        <h1 className="text-xl font-semibold">{title}</h1>
        <p className="text-sm text-muted-foreground">{message}</p>
        <div className="flex flex-wrap justify-center gap-2 pt-2">
          {actions.map((action, i) => (
            <Link key={action.href} href={action.href} className={buttonVariants({ variant: i === 0 ? "default" : "outline" })}>
              {action.label}
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}

/** Maps an expected application error to a friendly page. */
export function AppErrorState({ error, sessionId }: { error: { code: ErrorCode; message: string }; sessionId?: string }) {
  if (error.code === "UNAUTHORIZED" || error.code === "FORBIDDEN") {
    return <StatePanel icon="lock" title="You can't open this page" message={error.message} />;
  }
  if (error.code === "SESSION_EXPIRED") return <StatePanel icon="clock" title="This assessment expired" message={error.message} />;
  if (error.code === "NOT_FOUND") return <StatePanel icon="missing" title="Not found" message={error.message} />;
  if (error.code === "NOT_COMPLETE" && sessionId) {
    return (
      <StatePanel
        icon="clock"
        title="Your assessment isn't finished yet"
        message={error.message}
        actions={[{ href: `/assessment/${sessionId}`, label: "Resume assessment" }]}
      />
    );
  }
  return <StatePanel title="Something went wrong" message={error.message} />;
}
