import { BookOpen, Brain, Compass, Heart, Lightbulb, ListChecks, Map, Puzzle, Wrench } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui/card";

const wrapper = "mx-auto max-w-6xl space-y-8 px-4 py-14 sm:px-6";

function Heading({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="max-w-2xl space-y-2">
      <h2 className="text-2xl font-semibold sm:text-3xl">{title}</h2>
      <p className="text-muted-foreground">{subtitle}</p>
    </div>
  );
}

export function HowItWorks({ questionCount }: { questionCount: number }) {
  const steps = [
    { icon: ListChecks, title: "Tell us a little", text: "Pick your class, board and favourite subjects using a made-up demo name." },
    { icon: Puzzle, title: `Answer ${questionCount} questions`, text: "School situations, activity choices and a few reasoning puzzles. One at a time, saved as you go." },
    { icon: Compass, title: "See your results", text: "Interests, preferences and careers to explore, each linked to the answers behind it." },
    { icon: Map, title: "Follow a roadmap", text: "Choose any career and get a staged plan with milestones you can tick off." },
  ];
  return (
    <section id="how-it-works" className={wrapper}>
      <Heading title="How it works" subtitle="One connected journey, from first question to a plan you can act on." />
      <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((step, i) => (
          <li key={step.title}>
            <Card className="h-full space-y-3 p-5">
              <div className="flex items-center justify-between">
                <step.icon aria-hidden className="size-6 text-primary" />
                <span className="text-sm text-muted-foreground">Step {i + 1}</span>
              </div>
              <h3 className="font-semibold">{step.title}</h3>
              <p className="text-sm text-muted-foreground">{step.text}</p>
            </Card>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Dimensions() {
  const items = [
    { icon: Lightbulb, title: "Interests", text: "Activities you are drawn to, organised with the RIASEC framework." },
    { icon: Brain, title: "Aptitude", text: "Right-or-wrong reasoning questions, shown only when there are enough of them." },
    { icon: BookOpen, title: "Willingness to learn", text: "What you want to learn counts, even if you have never tried it." },
    { icon: Puzzle, title: "Working preferences", text: "How you like to solve problems and work with others. Never a fixed label." },
    { icon: Wrench, title: "Skills", text: "What you have tried. Unknown is shown as unknown, not as weak." },
    { icon: Heart, title: "Subjects and values", text: "What you enjoy studying and what you would value in future work." },
  ];
  return (
    <section className="border-y border-border bg-surface">
      <div className={wrapper}>
        <Heading title="What the assessment looks at" subtitle="Several kinds of evidence, kept separate so one never stands in for another." />
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <li key={item.title} className="flex gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary-soft">
                <item.icon aria-hidden className="size-5 text-secondary-strong" />
              </span>
              <div>
                <h3 className="font-semibold">{item.title}</h3>
                <p className="text-sm text-muted-foreground">{item.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function CareerCategories({ categories }: { categories: { industry: string; careers: { id: string; name: string }[] }[] }) {
  const total = categories.reduce((n, c) => n + c.careers.length, 0);
  return (
    <section className={wrapper}>
      <Heading title="Career categories" subtitle={`${total} starter career profiles. They are provisional and awaiting expert review.`} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((category) => (
          <Card key={category.industry} className="space-y-3 p-5">
            <h3 className="font-semibold">{category.industry}</h3>
            <ul className="flex flex-wrap gap-2">
              {category.careers.map((career) => (
                <li key={career.id}>
                  <Link href={`/careers/${career.id}`} className="block rounded-full border border-border px-3 py-1.5 text-sm hover:border-primary hover:text-primary-hover">
                    {career.name}
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
    </section>
  );
}
