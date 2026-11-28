import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Logo } from "./logo";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur print:hidden">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Logo />
        <nav aria-label="Main" className="flex items-center gap-1 sm:gap-2">
          <Link href="/#how-it-works" className="hidden rounded-lg px-3 py-2 text-sm text-muted-foreground hover:text-foreground md:block">
            How it works
          </Link>
          <Link href="/careers" className="rounded-lg px-3 py-2 text-sm text-muted-foreground hover:text-foreground">
            Careers
          </Link>
          <Link href="/privacy" className="hidden rounded-lg px-3 py-2 text-sm text-muted-foreground hover:text-foreground sm:block">
            Privacy
          </Link>
          <Link href="/onboarding" className={buttonVariants({ size: "sm" })}>
            Start
          </Link>
        </nav>
      </div>
    </header>
  );
}
