import type { Metadata } from "next";
import { OnboardingForm } from "@/components/onboarding/onboarding-form";
import { CAREERS } from "@/content/careers";

export const metadata: Metadata = { title: "Get started" };

export default function OnboardingPage() {
  return <OnboardingForm careers={CAREERS.map(({ id, name, industry }) => ({ id, name, industry }))} />;
}
