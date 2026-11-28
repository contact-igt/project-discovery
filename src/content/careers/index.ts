import type { CareerProfile } from "@/contracts/career";
import { BUSINESS_CAREERS } from "./business";
import { CREATIVE_CAREERS } from "./creative";
import { ENGINEERING_CAREERS } from "./engineering";
import { HEALTHCARE_CAREERS } from "./healthcare";
import { OTHER_CAREERS } from "./other";
import { TECHNOLOGY_CAREERS } from "./technology";

export const CAREERS: CareerProfile[] = [
  ...TECHNOLOGY_CAREERS,
  ...ENGINEERING_CAREERS,
  ...CREATIVE_CAREERS,
  ...BUSINESS_CAREERS,
  ...HEALTHCARE_CAREERS,
  ...OTHER_CAREERS,
];

const BY_ID = new Map(CAREERS.map((career) => [career.id, career]));

/** The id doubles as the URL slug. */
export function getCareer(idOrSlug: string): CareerProfile | null {
  return BY_ID.get(idOrSlug) ?? null;
}
