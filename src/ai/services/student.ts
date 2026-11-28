import type { AnonymousStudent } from "@/ai/schemas";
import type { StudentContext } from "@/contracts/student";

/** Deliberately picks fields one by one so the demo name can never be forwarded. */
export function anonymise(context: StudentContext): AnonymousStudent {
  return {
    grade: context.grade,
    educationBoard: context.educationBoard,
    stream: context.stream,
    preferredSubjects: [...context.preferredSubjects],
  };
}
