"use client";

import { AppShell } from "@/components/app-shell";
import { CoachStudentNav } from "@/components/coach-student-nav";
import { RoutineHistoryList } from "@/components/routine-history-list";
import { useSession } from "@/components/session-provider";
import { api } from "@/lib/api";
import { RoutineHistoryItem } from "@/lib/types";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

export default function CoachStudentHistoryPage() {
  const params = useParams<{ id: string }>();
  const { token } = useSession();
  const [history, setHistory] = useState<RoutineHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      return;
    }
    setLoading(true);
    void api<RoutineHistoryItem[]>(`/students/${params.id}/routines`, token)
      .then(setHistory)
      .catch(() => setError("No pudimos cargar el historial."))
      .finally(() => setLoading(false));
  }, [token, params.id]);

  return (
    <AppShell>
      <div className="space-y-4">
        <h1 className="text-3xl font-bold">Historial del alumno</h1>
        <CoachStudentNav studentId={params.id} />
        {error ? <p role="alert">{error}</p> : null}
        <RoutineHistoryList
          items={history}
          loading={loading}
          hrefFor={(item) => `/coach/students/${params.id}/history/${item.id}`}
        />
      </div>
    </AppShell>
  );
}
