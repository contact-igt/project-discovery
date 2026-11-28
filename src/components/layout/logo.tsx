import { Compass } from "lucide-react";
import Link from "next/link";

/** Placeholder logo. Replace the icon and name when a brand exists. */
export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 rounded-lg font-semibold">
      <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
        <Compass aria-hidden className="size-5" />
      </span>
      <span>CareerExplorer</span>
    </Link>
  );
}
