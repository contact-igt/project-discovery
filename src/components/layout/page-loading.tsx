import { LoaderCircle } from "lucide-react";

export default function Loading() {
  return (
    <div role="status" className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
      <LoaderCircle aria-hidden className="size-5 animate-spin" /> Loading…
    </div>
  );
}
