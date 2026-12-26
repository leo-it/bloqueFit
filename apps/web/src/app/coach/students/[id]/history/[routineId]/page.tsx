"use client";

import { AppShell } from "@/components/app-shell";
import { CoachStudentNav } from "@/components/coach-student-nav";
import { RoutineDetail } from "@/components/routine-detail";
import { Spinner } from "@/components/ui/spinner";
import { useSession } from "@/components/session-provider";
import { api } from "@/lib/api";
import { Feedback, Routine } from "@/lib/types";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

export default function CoachRoutineHistoryDetailPage() {
  const params = useParams<{ id: string; routineId: string }>();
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
        <CoachStudentNav studentId={params.id} />
        <Link href={`/coach/students/${params.id}/history`} className="text-sm text-accent underline">
          Volver al historial
        </Link>
        {error ? <p role="alert">{error}</p> : null}
        {routine ? (
          <RoutineDetail routine={routine} logs={logs} />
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
