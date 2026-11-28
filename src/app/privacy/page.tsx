import type { Metadata } from "next";
import { BulletList, PageContainer, Section } from "@/components/layout/page";

export const metadata: Metadata = { title: "Prototype privacy" };

export default function PrivacyPage() {
  return (
    <PageContainer className="max-w-3xl space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold">Prototype privacy information</h1>
        <p className="text-muted-foreground">
          This is a development prototype. Use synthetic (made-up) student profiles only. It is not ready to collect real
          information about children.
        </p>
      </div>
      <Section title="What is stored">
        <BulletList items={[
          "A demo name, class, education board, stream, subjects and optional career interests",
          "Your answers, the profile and recommendations built from them, and roadmap progress",
          "Kept in the app's database, or in files on the computer running it when no database is set up",
        ]} />
      </Section>
      <Section title="Cookies">
        <BulletList items={[
          "A signed, HttpOnly cookie that identifies this demo browser so others cannot open your assessment",
          "A cookie remembering your latest assessment, to personalise career pages",
          "No advertising or analytics cookies",
        ]} />
      </Section>
      <Section title="AI services">
        <BulletList items={[
          "This version uses a built-in demo provider. No answers are sent to any external AI service.",
          "The provider interface is designed so that demo names and direct identifiers are never included in requests.",
        ]} />
      </Section>
      <Section title="What is not asked">
        <BulletList items={[
          "Phone numbers, email addresses or home addresses",
          "Gender, caste, religion, family income, politics, health or relationships",
        ]} />
      </Section>
      <Section title="Required before real students use it">
        <BulletList items={[
          "Verifiable parent or guardian consent and an age-appropriate notice",
          "A review under applicable data protection law, including India's Digital Personal Data Protection Act",
          "Data retention and deletion controls, secure hosting and access control",
          "Expert review of the questions, scoring and career information",
        ]} />
      </Section>
    </PageContainer>
  );
}
