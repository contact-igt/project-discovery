import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Card } from "@/components/ui/card";

export function FaqSection({ questionCount }: { questionCount: number }) {
  const faqs = [
    ["Is this a scientific test?", "No. It is an exploratory prototype. It has not been validated as a psychometric, aptitude or intelligence test."],
    ["How long does it take?", `There are ${questionCount} short questions. Take your time; your answers are saved as you go.`],
    ["I have never tried coding. Will that count against me?", "Not heavily. Willingness to learn is weighted far more than existing skill, and never-tried skills are treated as unknown rather than zero."],
    ["Does an AI decide my career?", "No. Scores come from fixed rules you can read in the documentation. This version uses a built-in demo provider and calls no external AI service."],
    ["What information do you collect?", "A made-up demo name, class, board, subjects and your answers, stored on the computer running this prototype. Do not enter real student details."],
  ];
  return (
    <section id="faq" className="mx-auto max-w-3xl space-y-6 px-4 py-14 sm:px-6">
      <h2 className="text-2xl font-semibold sm:text-3xl">Frequently asked questions</h2>
      <Card className="px-5">
        <Accordion type="single" collapsible>
          {faqs.map(([question, answer]) => (
            <AccordionItem key={question} value={question!}>
              <AccordionTrigger>{question}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">{answer}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </Card>
    </section>
  );
}
