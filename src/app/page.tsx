import { FaqSection } from "@/components/landing/faq";
import { Hero } from "@/components/landing/hero";
import { CareerCategories, Dimensions, HowItWorks } from "@/components/landing/overview";
import { SamplePreviews } from "@/components/landing/previews";
import { CAREERS } from "@/content/careers";
import { getFirstSet } from "@/content/questionnaires/first-set";
import { CAREER_INDUSTRIES } from "@/contracts/career";

export default function LandingPage() {
  const categories = CAREER_INDUSTRIES.map((industry) => ({
    industry,
    careers: CAREERS.filter((c) => c.industry === industry).map(({ id, name }) => ({ id, name })),
  }));
  const questionCount = getFirstSet().length;
  return (
    <>
      <Hero questionCount={questionCount} />
      <HowItWorks questionCount={questionCount} />
      <Dimensions />
      <CareerCategories categories={categories} />
      <SamplePreviews />
      <FaqSection questionCount={questionCount} />
    </>
  );
}
