import * as React from "react";
import { cn } from "@/lib/utils";

const control = "h-11 w-full rounded-xl border border-border bg-surface px-3 text-base sm:text-sm aria-[invalid=true]:border-danger";

export function Label({ className, ...props }: React.ComponentProps<"label">) {
  return <label className={cn("text-sm font-medium", className)} {...props} />;
}
export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return <input className={cn(control, className)} {...props} />;
}
/** Native select: dependable on phones and with assistive technology. */
export function Select({ className, ...props }: React.ComponentProps<"select">) {
  return <select className={cn(control, className)} {...props} />;
}

/** A large tappable checkbox "chip". */
export function CheckChip({ className, children, ...props }: Omit<React.ComponentProps<"input">, "type">) {
  return (
    <label
      className={cn(
        "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-surface px-3 py-2 text-sm",
        "has-[:checked]:border-primary has-[:checked]:bg-primary-soft has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50",
        "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary",
        className,
      )}
    >
      <input type="checkbox" className="size-4 shrink-0 accent-primary" {...props} />
      <span>{children}</span>
    </label>
  );
}
