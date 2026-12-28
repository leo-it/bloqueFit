"use client";

import { AppShell } from "@/components/app-shell";
import { useSession } from "@/components/session-provider";
import { Card } from "@/components/ui/card";
import { api } from "@/lib/api";
import { withCoachQuery } from "@/lib/coach-selection";
import { Progress, Routine, WeekPlan } from "@/lib/types";
import { withWeekQuery } from "@/lib/week";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function StudentHomePage() {
  const { me, token, selectedCoachId } = useSession();
  const [progress, setProgress] = useState<Progress | null>(null);
  const [routine, setRoutine] = useState<Routine | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token || !me) {
      return;
    }
    if (me.trialExpired) {
      return;
    }
    void Promise.all([
      api<Progress>(withCoachQuery("/progress/me", selectedCoachId), token),
      api<WeekPlan>(withWeekQuery("/me/routine", selectedCoachId), token).then((plan) => plan.routine),
    ])
      .then(([nextProgress, nextRoutine]) => {
        setProgress(nextProgress);
        setRoutine(nextRoutine);
      })
      .catch(() => setError("No pudimos cargar tu inicio."));
  }, [token, me, selectedCoachId]);

  return (
    <AppShell>
      {me?.trialExpired ? (
        <Card>
          <h1 className="text-2xl font-bold">Tu prueba terminó</h1>
          <p className="mt-2 text-muted">
            Para seguir entrenando, pedile a un coach que te dé de alta con este email.
          </p>
        </Card>
      ) : me?.hasCoachLink && me.coaches.length === 0 ? (
        <Card>
          <h1 className="text-2xl font-bold">Sin coach activo</h1>
          <p className="mt-2 text-muted">
            Tus coaches te dieron de baja. Cuando alguno te reactive, vas a poder entrenar de nuevo.
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          <h1 className="text-3xl font-bold">Hola, {me?.displayName}</h1>
          {!me?.hasCoachLink ? (
            <p className="rounded-xl border border-warn/40 bg-raised p-3 text-warn">
              Estás en modo prueba. Un coach puede vincularte cuando quiera.
            </p>
          ) : null}
          {error ? <p role="alert">{error}</p> : null}
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <p className="text-sm text-muted">Progreso semanal</p>
              <p className="text-3xl font-bold">{progress?.adherence ?? 0}%</p>
            </Card>
            <Card>
              <p className="text-sm text-muted">Racha</p>
              <p className="text-3xl font-bold">{progress?.streakDays ?? 0} días</p>
            </Card>
            <Card>
              <p className="text-sm text-muted">Rutina</p>
              <p className="text-xl font-semibold">{routine?.name ?? "Sin rutina"}</p>
            </Card>
          </div>
          <Link
            href="/student/train"
            className="inline-flex min-h-touch items-center rounded-xl bg-accent px-5 font-semibold text-accentText"
          >
            Entrenar ahora
          </Link>
        </div>
      )}
    </AppShell>
  );
}
