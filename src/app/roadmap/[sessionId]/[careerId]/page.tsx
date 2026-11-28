import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AppErrorState } from "@/components/layout/state-panel";
import { RoadmapView } from "@/components/roadmap/roadmap-view";
import { CAREERS, getCareer } from "@/content/careers";
import { toPublicRoadmap } from "@/contracts/roadmap";
import { getContainer } from "@/lib/server/container";
import { loadForOwner } from "@/lib/server/page-data";

export const metadata: Metadata = { title: "Your roadmap" };

export default async function RoadmapPage({ params }: { params: Promise<{ sessionId: string; careerId: string }> }) {
  const { sessionId, careerId } = await params;
  const career = getCareer(careerId);
  if (!career) notFound();
  const loaded = await loadForOwner(async (owner) => {
    const { explorer, roadmaps } = getContainer();
    const { recommendations } = await explorer.getResults(owner, sessionId);
    const saved = await roadmaps.find(owner, sessionId, careerId);
    return { saved: saved ? toPublicRoadmap(saved) : null, recommendations };
  });
  if (!loaded.ok) return <AppErrorState error={loaded.error} sessionId={sessionId} />;

  const recommended = loaded.data.recommendations.items.map((r) => ({ id: r.careerId, name: r.careerName }));
  const others = CAREERS.filter((c) => !recommended.some((r) => r.id === c.id)).map(({ id, name }) => ({ id, name }));
  return (
    <RoadmapView
      key={`${sessionId}-${careerId}`}
      sessionId={sessionId}
      career={{ id: career.id, name: career.name }}
      initial={loaded.data.saved}
      recommended={recommended}
      others={others}
    />
  );
}
