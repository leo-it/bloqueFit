"use client";

import { AppShell } from "@/components/app-shell";
import { RpeSelector } from "@/components/rpe-selector";
import { useSession } from "@/components/session-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { api } from "@/lib/api";
import { groupExercises } from "@/lib/exercise-groups";
import { WeekPager } from "@/components/week-pager";
import { Exercise, Routine, WeekPlan } from "@/lib/types";
import { weekdayLabel } from "@/lib/weekdays";
import { withWeekQuery } from "@/lib/week";
import { saveExerciseLogSchema } from "@bloquefit/shared";
import { FormEvent, useEffect, useMemo, useState } from "react";

function restLabelFor(exercise: Exercise): string {
  if (!exercise.restSeconds) {
    return "";
  }
  const minutes = Math.round(exercise.restSeconds / 60);
  return minutes > 0 ? `${minutes} min` : `${exercise.restSeconds}s`;
}

export default function TrainPage() {
  const { me, token, selectedCoachId } = useSession();
  const [routine, setRoutine] = useState<Routine | null>(null);
  const [dayIndex, setDayIndex] = useState(0);
  const [openExerciseId, setOpenExerciseId] = useState<string | null>(null);
  const [rpe, setRpe] = useState(6);
  const [notes, setNotes] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [plan, setPlan] = useState<WeekPlan | null>(null);

  async function loadRoutine(week?: string | null) {
    if (!token || me?.trialExpired) {
      return;
    }
    try {
      const next = await api<WeekPlan>(withWeekQuery("/me/routine", selectedCoachId, week), token);
      setPlan(next);
      setRoutine(next.routine);
      setDayIndex(0);
      setMessage(next.routine ? null : "Esta semana no tiene rutina.");
    } catch {
      setPlan(null);
      setRoutine(null);
      setMessage("Todavía no hay una rutina para este coach.");
    }
  }

  useEffect(() => {
    void loadRoutine();
  }, [token, me, selectedCoachId]);

  const days = useMemo(
    () => [...(routine?.days ?? [])].sort((left, right) => left.weekday - right.weekday),
    [routine],
  );
  const day = days[dayIndex];
  const groups = groupExercises(day?.exercises ?? []);
  const completedIds = new Set(routine?.completedExerciseIds ?? []);
  const weekLogs = new Map((routine?.weekLogs ?? []).map((log) => [log.exerciseItemId, log]));
  const dayCompleted = Boolean(
    day && day.exercises.length > 0 && day.exercises.every((item) => completedIds.has(item.id)),
  );

  function fillExerciseForm(exerciseId: string | null) {
    const log = exerciseId ? weekLogs.get(exerciseId) : undefined;
    setMessage(null);
    setNotes(log?.notes ?? "");
    setWeightKg(log?.weightKg !== null && log?.weightKg !== undefined ? String(log.weightKg) : "");
    setVideoUrl(log?.videoUrl ?? "");
    setRpe(log?.rpe ?? 6);
  }

  useEffect(() => {
    const firstId = day?.exercises[0]?.id ?? null;
    setOpenExerciseId(firstId);
    fillExerciseForm(firstId);
  }, [day?.id]);

  function openExercise(exerciseId: string) {
    setOpenExerciseId(exerciseId);
    fillExerciseForm(exerciseId);
  }

  async function onSubmit(event: FormEvent, exercise: Exercise) {
    event.preventDefault();
    if (!token) {
      return;
    }
    const payload = {
      exerciseItemId: exercise.id,
      rpe,
      notes: notes || undefined,
      weightKg: weightKg ? Number(weightKg) : undefined,
      videoUrl: videoUrl || undefined,
    };
    const parsed = saveExerciseLogSchema.safeParse(payload);
    if (!parsed.success) {
      setMessage("Revisá RPE, peso, notas o el link de video.");
      return;
    }
    setSaving(true);
    try {
      await api("/exercise-logs", token, {
        method: "POST",
        body: JSON.stringify(parsed.data),
      });
      await loadRoutine(plan?.weekStart);
      setMessage(completedIds.has(exercise.id) ? "Cambios guardados." : "Ejercicio registrado.");
      if (!completedIds.has(exercise.id)) {
        const currentIndex = day?.exercises.findIndex((item) => item.id === exercise.id) ?? -1;
        const next = currentIndex >= 0 ? day?.exercises[currentIndex + 1] : undefined;
        if (next) {
          setOpenExerciseId(next.id);
        }
      }
    } catch {
      setMessage("No pudimos guardar el feedback.");
    } finally {
      setSaving(false);
    }
  }

  if (me?.trialExpired) {
    return (
      <AppShell>
        <Card>
          <h1 className="text-2xl font-bold">Tu prueba terminó</h1>
          <p className="mt-2 text-muted">No podés ejecutar la rutina hasta que un coach te vincule.</p>
        </Card>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-2xl space-y-4">
        <h1 className="text-3xl font-bold">Entrenamiento</h1>
        {plan ? (
          <WeekPager
            weekStart={plan.weekStart}
            weekEnd={plan.weekEnd}
            canPrevious={Boolean(plan.previousWeekStart)}
            canNext={Boolean(plan.nextWeekStart)}
            onPrevious={() => void loadRoutine(plan.previousWeekStart)}
            onNext={() => void loadRoutine(plan.nextWeekStart)}
          />
        ) : null}
        {routine ? (
          <div className="flex flex-wrap gap-2">
            {days.map((item, index) => {
              const done =
                item.exercises.length > 0 &&
                item.exercises.every((exerciseItem) => completedIds.has(exerciseItem.id));
              return (
                <Button
                  key={item.id}
                  type="button"
                  variant={index === dayIndex ? "primary" : "secondary"}
                  onClick={() => setDayIndex(index)}
                >
                  {weekdayLabel(item.weekday)}
                  {done ? " · listo" : ""}
                </Button>
              );
            })}
          </div>
        ) : plan ? (
          <p>{message ?? "Esta semana no tiene rutina."}</p>
        ) : (
          <div className="flex items-center gap-3 text-muted" role="status">
            <Spinner />
            <p>Cargando rutina…</p>
          </div>
        )}
        {plan?.isCurrentWeek && dayCompleted ? (
          <Card>
            <p>Este día ya está completo esta semana. Vas a poder repetirlo la semana que viene.</p>
          </Card>
        ) : null}
        {groups.map((group) => (
          <Card key={group.name ?? group.exercises[0]?.id} className="space-y-3">
            {group.name ? <h2 className="text-2xl font-bold">{group.name}</h2> : null}
            <div className="space-y-2">
              {group.exercises.map((exercise) => {
                const open = openExerciseId === exercise.id;
                const done = completedIds.has(exercise.id);
                const restLabel = restLabelFor(exercise);
                return (
                  <div key={exercise.id} className="overflow-hidden rounded-xl border border-line">
                    <button
                      type="button"
                      className="flex min-h-touch w-full items-center justify-between gap-3 bg-raised px-4 py-3 text-left"
                      aria-expanded={open}
                      onClick={() => {
                        if (open) {
                          setOpenExerciseId(null);
                          return;
                        }
                        openExercise(exercise.id);
                      }}
                    >
                      <span className="font-semibold">
                        {exercise.orderLabel}. {exercise.name}
                        {done ? " · listo" : ""}
                      </span>
                      <span className="text-sm text-muted">{open ? "Cerrar" : "Abrir"}</span>
                    </button>
                    {open ? (
                      <div className="space-y-4 p-4">
                        {exercise.coachNotes ? <p>{exercise.coachNotes}</p> : null}
                        {exercise.prescriptionText ? (
                          <p className="text-lg">{exercise.prescriptionText}</p>
                        ) : (
                          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                            <div>
                              <dt className="text-sm text-muted">Series</dt>
                              <dd className="text-xl font-semibold">{exercise.sets}</dd>
                            </div>
                            <div>
                              <dt className="text-sm text-muted">Reps</dt>
                              <dd className="text-xl font-semibold">{exercise.reps}</dd>
                            </div>
                            <div>
                              <dt className="text-sm text-muted">Peso</dt>
                              <dd className="text-xl font-semibold">{exercise.targetWeight ?? "-"} kg</dd>
                            </div>
                            <div>
                              <dt className="text-sm text-muted">Pausa</dt>
                              <dd className="text-xl font-semibold">{restLabel || "-"}</dd>
                            </div>
                          </dl>
                        )}
                        {exercise.embedUrl ? (
                          <iframe
                            title={`Video de ${exercise.name}`}
                            src={exercise.embedUrl}
                            className="aspect-video w-full rounded-xl"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                          />
                        ) : null}
                        {plan?.isCurrentWeek ? null : (
                          <p role="status">Estás mirando otra semana. Podés entrenar solo la semana actual.</p>
                        )}
                        {plan?.isCurrentWeek && done ? (
                          <p role="status">Este ejercicio ya está completo esta semana. Podés editar el registro.</p>
                        ) : null}
                        {plan?.isCurrentWeek ? (
                        <form
                          className="space-y-4"
                          onSubmit={(event) => void onSubmit(event, exercise)}
                        >
                          <RpeSelector value={rpe} onChange={setRpe} />
                          <Input
                            label="Peso usado (kg)"
                            name="weightKg"
                            inputMode="decimal"
                            value={weightKg}
                            onChange={(event) => setWeightKg(event.target.value)}
                          />
                          <label className="flex flex-col gap-2 text-sm font-medium">
                            Notas de la serie
                            <textarea
                              className="min-h-24 rounded-xl border border-line bg-bg p-3 text-base"
                              maxLength={500}
                              value={notes}
                              onChange={(event) => setNotes(event.target.value)}
                            />
                          </label>
                          <Input
                            label="Link de video opcional"
                            name="videoUrl"
                            value={videoUrl}
                            onChange={(event) => setVideoUrl(event.target.value)}
                          />
                          {message ? <p role="status">{message}</p> : null}
                          <Button type="submit" className="w-full" loading={saving}>
                            {done ? "Guardar cambios" : "Completar ejercicio"}
                          </Button>
                        </form>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </Card>
        ))}
      </div>
    </AppShell>
  );
}
