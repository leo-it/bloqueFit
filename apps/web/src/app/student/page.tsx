"use client";

import { AppShell } from "@/components/app-shell";
import { useSession } from "@/components/session-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { withCoachQuery } from "@/lib/coach-selection";
import { Progress, Routine } from "@/lib/types";
import { profileSchema } from "@bloquefit/shared";
import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";

export default function StudentHomePage() {
  const { me, token, selectedCoachId } = useSession();
  const [progress, setProgress] = useState<Progress | null>(null);
  const [routine, setRoutine] = useState<Routine | null>(null);
  const [age, setAge] = useState("");
  const [heightCm, setHeightCm] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!token || !me) {
      return;
    }
    if (me.trialExpired) {
      return;
    }
    setAge(me.age?.toString() ?? "");
    setHeightCm(me.heightCm?.toString() ?? "");
    setWeightKg(me.weightKg?.toString() ?? "");
    void Promise.all([
      api<Progress>(withCoachQuery("/progress/me", selectedCoachId), token),
      api<Routine>(withCoachQuery("/me/routine", selectedCoachId), token),
    ])
      .then(([nextProgress, nextRoutine]) => {
        setProgress(nextProgress);
        setRoutine(nextRoutine);
      })
      .catch(() => setError("No pudimos cargar tu inicio."));
  }, [token, me, selectedCoachId]);

  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    if (!token) {
      return;
    }
    const payload = {
      age: age ? Number(age) : null,
      heightCm: heightCm ? Number(heightCm) : null,
      weightKg: weightKg ? Number(weightKg) : null,
    };
    const parsed = profileSchema.safeParse(payload);
    if (!parsed.success) {
      setProfileMessage("Revisá edad, altura o peso.");
      return;
    }
    setSaving(true);
    try {
      await api("/me/profile", token, {
        method: "PATCH",
        body: JSON.stringify(parsed.data),
      });
      setProfileMessage("Datos guardados.");
    } catch {
      setProfileMessage("No pudimos guardar tus datos.");
    } finally {
      setSaving(false);
    }
  }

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
          <Card>
            <h2 className="text-xl font-bold">Tus datos</h2>
            <p className="mt-1 text-sm text-muted">Opcionales. Sirven para que tu coach ajuste la carga.</p>
            <form className="mt-3 grid gap-3 md:grid-cols-3" onSubmit={(event) => void saveProfile(event)}>
              <Input label="Edad" name="age" inputMode="numeric" value={age} onChange={(e) => setAge(e.target.value)} />
              <Input
                label="Altura (cm)"
                name="heightCm"
                inputMode="numeric"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
              />
              <Input
                label="Peso (kg)"
                name="weightKg"
                inputMode="decimal"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
              />
              <Button type="submit" className="md:col-span-3" loading={saving}>
                Guardar datos
              </Button>
            </form>
            {profileMessage ? <p className="mt-2" role="status">{profileMessage}</p> : null}
          </Card>
        </div>
      )}
    </AppShell>
  );
}
