"use client";

import { AppShell } from "@/components/app-shell";
import { RoutineHistoryList } from "@/components/routine-history-list";
import { useSession } from "@/components/session-provider";
import { Card } from "@/components/ui/card";
import { api } from "@/lib/api";
import { withCoachQuery } from "@/lib/coach-selection";
import { RoutineHistoryItem } from "@/lib/types";
import { useEffect, useState } from "react";

export default function StudentHistoryPage() {
  const { me, token, selectedCoachId } = useSession();
  const [history, setHistory] = useState<RoutineHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token || me?.trialExpired) {
      return;
    }
    setLoading(true);
    void api<RoutineHistoryItem[]>(withCoachQuery("/me/routines", selectedCoachId), token)
      .then(setHistory)
      .catch(() => setError("No pudimos cargar el historial."))
      .finally(() => setLoading(false));
  }, [token, me, selectedCoachId]);

  if (me?.trialExpired) {
    return (
      <AppShell>
        <Card>
          <h1 className="text-2xl font-bold">Tu prueba terminó</h1>
          <p className="mt-2 text-muted">Pedile a un coach que te dé de alta para ver tu historial.</p>
        </Card>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-4">
        <h1 className="text-3xl font-bold">Historial</h1>
        {error ? <p role="alert">{error}</p> : null}
        <RoutineHistoryList
          items={history}
          loading={loading}
          hrefFor={(item) => `/student/history/${item.id}`}
        />
      </div>
    </AppShell>
  );
}
