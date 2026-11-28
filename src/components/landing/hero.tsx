import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function Hero({ questionCount }: { questionCount: number }) {
  return (
    <section className="border-b border-border bg-surface">
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-16 text-center sm:px-6 sm:py-24">
        <Badge variant="primary">For Classes 9 to 12 · Prototype</Badge>
        <h1 className="text-4xl font-semibold sm:text-6xl">Discover Your Potential. Build Your Future.</h1>
        <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
          Understand your strengths, discover your interests and explore a personalized roadmap towards your future career.
        </p>
        <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href="/onboarding" className={buttonVariants({ size: "lg" })}>
            Discover My Career <ArrowRight aria-hidden />
          </Link>
          <Link href="/careers" className={buttonVariants({ size: "lg", variant: "outline" })}>
            Browse careers
          </Link>
        </div>
        <p className="text-sm text-muted-foreground">{questionCount} short questions · No email or phone number · Skip anything you prefer not to answer</p>
      </div>
    </section>
  );
}
