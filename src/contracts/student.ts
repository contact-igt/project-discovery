import { z } from "zod";
import { EDUCATION_BOARDS, STREAM_IDS, SUBJECT_IDS } from "@/content/competencies/vocabulary";

export const gradeSchema = z.union([z.literal(9), z.literal(10), z.literal(11), z.literal(12)]);
export type Grade = z.infer<typeof gradeSchema>;

export const studentContextSchema = z
  .strictObject({
    /** Synthetic demo name. Shown in the UI only; never sent to an AI provider. */
    demoName: z
      .string()
      .trim()
      .min(1, "Enter a demo name")
      .max(40)
      .regex(/^[\p{L}\p{M} .'-]+$/u, "Use letters and spaces only — no contact details"),
    grade: gradeSchema,
    educationBoard: z.enum(EDUCATION_BOARDS),
    stream: z.enum(STREAM_IDS).nullable(),
    preferredSubjects: z.array(z.enum(SUBJECT_IDS)).min(1, "Choose at least one subject").max(6),
    challengingSubjects: z.array(z.enum(SUBJECT_IDS)).max(4),
    careerInterests: z.array(z.string().max(64)).max(5),
    unsureAboutCareer: z.boolean(),
    preferredLanguage: z.literal("en"),
  })
  .refine((c) => !(c.unsureAboutCareer && c.careerInterests.length > 0), {
    message: "Choose career interests or 'not sure', not both",
    path: ["careerInterests"],
  })
  .refine((c) => c.grade >= 11 || c.stream === null, {
    message: "A stream applies to Class 11 and 12 only",
    path: ["stream"],
  });
export type StudentContext = z.infer<typeof studentContextSchema>;
