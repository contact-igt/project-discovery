import type { Metadata } from "next";
import { CareerCatalogue } from "@/components/careers/career-catalogue";
import { PageContainer } from "@/components/layout/page";
import { CAREERS } from "@/content/careers";
import { CAREER_INDUSTRIES } from "@/contracts/career";

export const metadata: Metadata = { title: "Careers" };

export default function CareersPage() {
  return (
    <PageContainer className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold">Career catalogue</h1>
        <p className="max-w-2xl text-muted-foreground">
          {CAREERS.length} starter profiles. All are provisional: verify courses and eligibility with official sources.
        </p>
      </div>
      <CareerCatalogue
        industries={[...CAREER_INDUSTRIES]}
        careers={CAREERS.map(({ id, name, industry, description }) => ({ id, name, industry, description }))}
      />
    </PageContainer>
  );
}
