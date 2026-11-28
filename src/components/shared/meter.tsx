import { cn } from "@/lib/utils";

/** A labelled 0–100 bar. `value: null` is shown as unknown, never as zero. */
export function Meter({
  label,
  value,
  detail,
  unknownText = "Not enough evidence",
  tone = "primary",
}: {
  label: string;
  value: number | null;
  detail?: string;
  unknownText?: string;
  tone?: "primary" | "secondary";
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-right text-muted-foreground">
          {value === null ? unknownText : <span className="tabular-nums text-foreground">{value}</span>}
          {detail ? <span className="ml-2 text-xs">{detail}</span> : null}
        </span>
      </div>
      {value === null ? (
        <div aria-hidden className="h-2 rounded-full border border-dashed border-slate-300" />
      ) : (
        <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} className="h-2 overflow-hidden rounded-full bg-muted">
          <div className={cn("h-full rounded-full", tone === "primary" ? "bg-primary" : "bg-secondary")} style={{ width: `${value}%` }} />
        </div>
      )}
    </div>
  );
}
