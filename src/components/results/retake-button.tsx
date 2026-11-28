"use client";

import { RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { apiRequest, ApiError } from "@/lib/client/api";

export function RetakeButton({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function retake() {
    if (!window.confirm("Retake the assessment? These results and any roadmaps will be cleared.")) return;
    setBusy(true);
    setError(null);
    try {
      await apiRequest(`/api/assessment/${sessionId}/reset`, { method: "POST", body: {} });
      router.push(`/assessment/${sessionId}`);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not reset.");
      setBusy(false);
    }
  }

  return (
    <div className="space-y-1">
      <Button variant="ghost" onClick={retake} disabled={busy}><RotateCcw aria-hidden /> Retake</Button>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </div>
  );
}
