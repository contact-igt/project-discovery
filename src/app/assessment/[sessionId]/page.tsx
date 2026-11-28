import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AssessmentRunner } from "@/components/assessment/assessment-runner";
import { AppErrorState } from "@/components/layout/state-panel";
import { getContainer } from "@/lib/server/container";
import { loadForOwner } from "@/lib/server/page-data";
import { toSessionView } from "@/modules/sessions/operations";

export const metadata: Metadata = { title: "Assessment" };

export default async function AssessmentPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;
  const loaded = await loadForOwner(async (owner) => toSessionView(await getContainer().explorer.getSession(owner, sessionId)));
  if (!loaded.ok) return <AppErrorState error={loaded.error} />;
  if (loaded.data.status === "COMPLETED") redirect(`/results/${sessionId}`);
  // A new revision (after "start over") remounts the runner with fresh state.
  return <AssessmentRunner key={loaded.data.batch!.id} initial={loaded.data} />;
}
