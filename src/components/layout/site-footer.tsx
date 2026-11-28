import Link from "next/link";
import { Logo } from "./logo";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-border bg-surface print:hidden">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:px-6 md:flex-row md:items-start md:justify-between">
        <div className="space-y-2">
          <Logo />
          <p className="max-w-md text-sm text-muted-foreground">
            A prototype for exploring careers. It is not a validated psychometric assessment and does not promise any outcome.
            Use made-up student details only.
          </p>
        </div>
        <nav aria-label="Footer" className="flex gap-5 text-sm text-muted-foreground">
          <Link href="/onboarding" className="hover:text-foreground">Assessment</Link>
          <Link href="/careers" className="hover:text-foreground">Careers</Link>
          <Link href="/privacy" className="hover:text-foreground">Privacy</Link>
        </nav>
      </div>
    </footer>
  );
}
