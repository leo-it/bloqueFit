"use client";

import { AppShell } from "@/components/app-shell";
import { RoutineDetail } from "@/components/routine-detail";
import { Spinner } from "@/components/ui/spinner";
import { useSession } from "@/components/session-provider";
import { api } from "@/lib/api";
import { Feedback, Routine } from "@/lib/types";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

export default function StudentRoutineHistoryDetailPage() {
  const params = useParams<{ routineId: string }>();
  const searchParams = useSearchParams();
  const focusDate = searchParams.get("fecha");
  const { token } = useSession();
  const [routine, setRoutine] = useState<Routine | null>(null);
  const [logs, setLogs] = useState<Feedback[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      return;
    }
    void Promise.all([
      api<Routine>(`/routines/${params.routineId}`, token),
      api<Feedback[]>(`/routines/${params.routineId}/logs`, token),
    ])
      .then(([nextRoutine, nextLogs]) => {
        setRoutine(nextRoutine);
        setLogs(nextLogs);
      })
      .catch(() => setError("No pudimos cargar esta rutina."));
  }, [token, params.routineId]);

  return (
    <AppShell>
      <div className="space-y-4">
        <Link href="/student/history" className="text-sm text-accent underline">
          Volver al historial
        </Link>
        {error ? <p role="alert">{error}</p> : null}
        {routine ? (
          <RoutineDetail routine={routine} logs={logs} focusDate={focusDate} />
        ) : (
          <p className="flex items-center gap-3 text-muted" role="status">
            <Spinner />
            Cargando rutina…
          </p>
        )}
      </div>
    </AppShell>
  );
}
