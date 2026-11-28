import type { Evidence } from "@/contracts/profile";

/** Shows exactly which answers support a statement. */
export function EvidenceList({ evidence }: { evidence: Evidence[] }) {
  if (evidence.length === 0) return null;
  return (
    <details className="text-sm print:hidden">
      <summary className="cursor-pointer rounded text-primary-hover">Why? See {evidence.length === 1 ? "the answer" : `${evidence.length} answers`}</summary>
      <ul className="mt-2 space-y-2 border-l-2 border-border pl-3">
        {evidence.map((item, index) => (
          <li key={`${item.questionId}-${index}`}>
            <p className="text-muted-foreground">{item.question}</p>
            <p>You chose: {item.answer}</p>
          </li>
        ))}
      </ul>
    </details>
  );
}
