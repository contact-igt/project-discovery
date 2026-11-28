import type { Metadata } from "next";
import Link from "next/link";
import { BulletList, PageContainer } from "@/components/layout/page";
import { AppErrorState } from "@/components/layout/state-panel";
import { CareerReport } from "@/components/roadmap/career-report";
import { PrintButton } from "@/components/roadmap/print-button";
import { buttonVariants } from "@/components/ui/button";
import { getCareer } from "@/content/careers";
import { toPublicRoadmap } from "@/contracts/roadmap";
import { getContainer } from "@/lib/server/container";
import { loadForOwner } from "@/lib/server/page-data";

export const metadata: Metadata = { title: "Career report" };

type Props = { params: Promise<{ sessionId: string }>; searchParams: Promise<{ career?: string | string[] }> };

export default async function ReportPage({ params, searchParams }: Props) {
  const { sessionId } = await params;
  const requested = (await searchParams).career;
  const loaded = await loadForOwner(async (owner) => {
    const { explorer, roadmaps } = getContainer();
    const results = await explorer.getResults(owner, sessionId);
    const careerId = (typeof requested === "string" && getCareer(requested)?.id) || results.recommendations.items[0]?.careerId || null;
    const roadmap = careerId ? await roadmaps.find(owner, sessionId, careerId) : null;
    return { ...results, careerId, roadmap: roadmap ? toPublicRoadmap(roadmap) : null };
  });
  if (!loaded.ok) return <AppErrorState error={loaded.error} sessionId={sessionId} />;
  const { profile, recommendations, careerId, roadmap } = loaded.data;

  return (
    <PageContainer className="max-w-4xl space-y-6 print:max-w-none print:p-0">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={`/results/${sessionId}`} className={buttonVariants({ variant: "outline" })}>Back to results</Link>
        <PrintButton />
      </div>
      {recommendations.items.length > 0 && (
        <nav aria-label="Choose the roadmap in this report" className="space-y-2 print:hidden">
          <p className="text-sm text-muted-foreground">Roadmap included for:</p>
          <ul className="flex flex-wrap gap-2">
            {recommendations.items.map((r) => (
              <li key={r.careerId}>
                <Link aria-current={r.careerId === careerId ? "true" : undefined} href={`/report/${sessionId}?career=${r.careerId}`}
                  className={buttonVariants({ size: "sm", variant: r.careerId === careerId ? "default" : "outline" })}>{r.careerName}</Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
      {careerId && !roadmap && (
        <div className="space-y-2 rounded-card bg-warning-soft p-4 text-sm text-warning print:hidden">
          <BulletList items={["The roadmap for this career has not been generated yet, so it is not in the report."]} />
          <Link href={`/roadmap/${sessionId}/${careerId}`} className={buttonVariants({ size: "sm" })}>Generate roadmap first</Link>
        </div>
      )}
      <CareerReport profile={profile} recommendations={recommendations} roadmap={roadmap} />
    </PageContainer>
  );
}
