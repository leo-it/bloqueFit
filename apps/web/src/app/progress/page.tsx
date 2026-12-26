"use client";

import { AppShell } from "@/components/app-shell";
import { useSession } from "@/components/session-provider";
import { Card } from "@/components/ui/card";
import { api } from "@/lib/api";
import { withCoachQuery } from "@/lib/coach-selection";
import { Feedback, Progress, RoutineHistoryItem } from "@/lib/types";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

function routineIdForDate(
  date: string,
  logs: Feedback[],
  history: RoutineHistoryItem[],
): string | null {
  const logged = logs
    .filter((log) => log.completedAt.slice(0, 10) === date && log.routineId)
    .sort((left, right) => right.completedAt.localeCompare(left.completedAt))[0];
  if (logged?.routineId) {
    return logged.routineId;
  }
  const covering = history
    .filter((item) => {
      const started = item.startsOn.slice(0, 10) <= date;
      const inRange = item.endsOn.slice(0, 10) >= date;
      const stillOpen = !item.archivedAt || item.archivedAt.slice(0, 10) >= date;
      return started && inRange && stillOpen;
    })
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
  return covering[0]?.id ?? null;
}

export default function ProgressPage() {
  const { me, token, selectedCoachId } = useSession();
  const router = useRouter();
  const [progress, setProgress] = useState<Progress | null>(null);
  const [history, setHistory] = useState<RoutineHistoryItem[]>([]);
  const [logs, setLogs] = useState<Feedback[]>([]);

  useEffect(() => {
    if (!token || !me || me.role !== "STUDENT" || me.trialExpired) {
      return;
    }
    void Promise.all([
      api<Progress>(withCoachQuery("/progress/me", selectedCoachId), token),
      api<RoutineHistoryItem[]>(withCoachQuery("/me/routines", selectedCoachId), token),
      api<Feedback[]>(withCoachQuery(`/students/${me.id}/logs`, selectedCoachId), token),
    ]).then(([nextProgress, nextHistory, nextLogs]) => {
      setProgress(nextProgress);
      setHistory(nextHistory);
      setLogs(nextLogs);
    });
  }, [token, me, selectedCoachId]);

  const monthDays = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const last = new Date(year, month + 1, 0).getDate();
    return Array.from({ length: last }, (_, index) => {
      const day = String(index + 1).padStart(2, "0");
      const key = `${year}-${String(month + 1).padStart(2, "0")}-${day}`;
      return {
        key,
        active: progress?.activeDays.includes(key) ?? false,
        label: index + 1,
        routineId: routineIdForDate(key, logs, history),
      };
    });
  }, [progress, logs, history]);

  return (
    <AppShell>
      {me?.trialExpired ? (
        <Card>
          <h1 className="text-2xl font-bold">Tu prueba terminó</h1>
        </Card>
      ) : (
        <div className="space-y-4">
          <h1 className="text-3xl font-bold">Progreso</h1>
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <p className="text-sm text-muted">Adherencia semanal</p>
              <p className="text-3xl font-bold">{progress?.adherence ?? 0}%</p>
            </Card>
            <Card>
              <p className="text-sm text-muted">Racha</p>
              <p className="text-3xl font-bold">{progress?.streakDays ?? 0} días</p>
            </Card>
            <Card>
              <p className="text-sm text-muted">Días activos del mes</p>
              <p className="text-3xl font-bold">
                {progress?.activeDays.filter((day) => day.startsWith(new Date().toISOString().slice(0, 7))).length ?? 0}
              </p>
            </Card>
          </div>
          <Card>
            <h2 className="text-xl font-bold">Calendario de adherencia</h2>
            <ol className="mt-3 grid grid-cols-7 gap-2">
              {monthDays.map((day) => {
                const className = `flex min-h-touch items-center justify-center rounded-lg text-sm font-semibold ${
                  day.active ? "bg-accent text-accentText" : "bg-raised text-muted"
                }`;
                const label = day.active
                  ? `Día ${day.label}, activo, abrir historial`
                  : `Día ${day.label}, abrir historial`;
                return (
                  <li key={day.key}>
                    {day.routineId ? (
                      <Link
                        href={`/student/history/${day.routineId}?fecha=${day.key}`}
                        className={className}
                        aria-label={label}
                      >
                        {day.label}
                      </Link>
                    ) : (
                      <span className={className} aria-label={`Día ${day.label}, sin historial`}>
                        {day.label}
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          </Card>
          <Card className="h-72">
            <h2 className="mb-3 text-xl font-bold">Carga y RPE</h2>
            <ResponsiveContainer width="100%" height="85%">
              <LineChart
                data={progress?.rpeSeries ?? []}
                onClick={(state) => {
                  const date = state?.activeLabel;
                  if (typeof date !== "string") {
                    return;
                  }
                  const routineId = routineIdForDate(date, logs, history);
                  if (routineId) {
                    router.push(`/student/history/${routineId}?fecha=${date}`);
                  }
                }}
              >
                <CartesianGrid stroke="#2c3848" />
                <XAxis dataKey="date" stroke="#b7c2d0" />
                <YAxis stroke="#b7c2d0" domain={[0, 10]} />
                <Tooltip />
                <Line type="monotone" dataKey="rpe" stroke="#3ecf8e" strokeWidth={3} dot />
              </LineChart>
            </ResponsiveContainer>
          </Card>
          <Card>
            <h2 className="text-xl font-bold">Constancia</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {(progress?.badges ?? []).map((badge) => (
                <li key={badge.id} className="rounded-full border border-line px-3 py-2 text-sm font-semibold">
                  {badge.label}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
