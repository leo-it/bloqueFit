"use client";

import { AppShell } from "@/components/app-shell";
import { CoachStudentNav } from "@/components/coach-student-nav";
import { useSession } from "@/components/session-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { WeekPager } from "@/components/week-pager";
import { Feedback, Progress, Routine, WeekPlan } from "@/lib/types";
import { shiftWeek } from "@/lib/week";
import { nextFreeWeekday, weekdayLabel } from "@/lib/weekdays";
import { upsertRoutineSchema, WEEKDAY_LABELS } from "@bloquefit/shared";
import { useParams } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

const ORDER_LABELS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function nextOrderLabel(exercises: Array<{ orderLabel: string }>): string {
  return ORDER_LABELS.split("").find((label) => !exercises.some((item) => item.orderLabel === label)) ?? "A";
}

function emptyExercise(orderLabel: string) {
  return {
    id: crypto.randomUUID(),
    orderLabel,
    name: "Ejercicio",
    groupName: null,
    prescriptionText: null,
    sets: 3,
    reps: 8,
    targetWeight: null,
    restSeconds: 90,
    coachNotes: null,
    videoUrl: null,
    embedUrl: null,
  };
}

function emptyRoutine(): Routine {
  return {
    id: "new",
    name: "Nueva rutina",
    startsOn: new Date().toISOString().slice(0, 10),
    endsOn: new Date().toISOString().slice(0, 10),
    days: [
      {
        id: crypto.randomUUID(),
        sortOrder: 1,
        weekday: 1,
        name: "Lunes",
        notes: null,
        exercises: [emptyExercise("A")],
      },
    ],
  };
}

export default function CoachStudentPage() {
  const params = useParams<{ id: string }>();
  const { token } = useSession();
  const [routine, setRoutine] = useState<Routine | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [logs, setLogs] = useState<Feedback[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [plan, setPlan] = useState<WeekPlan | null>(null);
  const [copyExercises, setCopyExercises] = useState(false);

  async function load(week?: string | null) {
    if (!token) {
      return;
    }
    const query = week ? `?week=${week}` : "";
    const [nextPlan, nextProgress, nextLogs] = await Promise.all([
      api<WeekPlan>(`/students/${params.id}/routine${query}`, token),
      api<Progress>(`/students/${params.id}/progress`, token),
      api<Feedback[]>(`/students/${params.id}/logs`, token),
    ]);
    setPlan(nextPlan);
    setRoutine(nextPlan.routine);
    setCopyExercises(false);
    setProgress(nextProgress);
    setLogs(nextLogs);
  }

  useEffect(() => {
    void load().catch(() => setMessage("No pudimos cargar la planilla."));
  }, [token, params.id]);

  function createWeek() {
    if (!plan) {
      return;
    }
    const source = copyExercises ? plan.copySource : null;
    if (source) {
      setRoutine({
        ...source,
        id: "new",
        name: source.name,
        startsOn: plan.weekStart,
        endsOn: plan.weekEnd,
        days: source.days.map((day) => ({
          ...day,
          id: crypto.randomUUID(),
          exercises: day.exercises.map((exercise) => ({
            ...exercise,
            id: crypto.randomUUID(),
          })),
        })),
      });
      return;
    }
    const created = emptyRoutine();
    setRoutine({ ...created, name: "Semana", startsOn: plan.weekStart, endsOn: plan.weekEnd });
  }

  async function onSave(event: FormEvent) {
    event.preventDefault();
    if (!token || !routine) {
      return;
    }
    const payload = {
      name: routine.name,
      startsOn: plan?.weekStart ?? routine.startsOn.slice(0, 10),
      endsOn: plan?.weekEnd ?? routine.endsOn.slice(0, 10),
      days: routine.days.map((day) => ({
        sortOrder: day.sortOrder,
        weekday: day.weekday,
        name: weekdayLabel(day.weekday),
        notes: day.notes,
        exercises: day.exercises.map((exercise) => ({
          orderLabel: exercise.orderLabel,
          name: exercise.name,
          groupName: exercise.groupName?.trim() || null,
          prescriptionText: exercise.prescriptionText?.trim() || null,
          sets: exercise.prescriptionText ? null : exercise.sets,
          reps: exercise.prescriptionText ? null : exercise.reps,
          targetWeight: exercise.prescriptionText ? null : exercise.targetWeight,
          restSeconds: exercise.prescriptionText ? null : exercise.restSeconds,
          coachNotes: exercise.coachNotes,
          videoUrl: exercise.videoUrl,
        })),
      })),
    };
    const weekdays = new Set(payload.days.map((day) => day.weekday));
    if (weekdays.size !== payload.days.length) {
      setMessage("Cada día de la semana se puede usar una sola vez.");
      return;
    }
    const parsed = upsertRoutineSchema.safeParse(payload);
    if (!parsed.success) {
      setMessage("La rutina tiene datos inválidos. Revisá días, series, textos y links.");
      return;
    }
    setSaving(true);
    try {
      const saved = await api<Routine>(`/students/${params.id}/routine`, token, {
        method: "PUT",
        body: JSON.stringify(parsed.data),
      });
      setRoutine(saved);
      setPlan((current) =>
        current
          ? {
              ...current,
              routine: saved,
              previousWeekStart: current.previousWeekStart,
              nextWeekStart: current.nextWeekStart,
            }
          : current,
      );
      setMessage("Rutina guardada y alumno notificado.");
      await load(plan?.weekStart);
    } catch {
      setMessage("No pudimos guardar la rutina.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell>
      <div className="space-y-4">
        <h1 className="text-3xl font-bold">Planilla del alumno</h1>
        <CoachStudentNav studentId={params.id} />
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <p className="text-sm text-muted">Adherencia</p>
            <p className="text-3xl font-bold">{progress?.adherence ?? 0}%</p>
          </Card>
          <Card>
            <p className="text-sm text-muted">Racha</p>
            <p className="text-3xl font-bold">{progress?.streakDays ?? 0}</p>
          </Card>
          <Card>
            <p className="text-sm text-muted">Feedbacks</p>
            <p className="text-3xl font-bold">{logs.length}</p>
          </Card>
        </div>
        {routine ? (
          <form className="space-y-4" onSubmit={(event) => void onSave(event)}>
            {plan ? (
              <WeekPager
                weekStart={plan.weekStart}
                weekEnd={plan.weekEnd}
                canPrevious
                canNext
                onPrevious={() => void load(shiftWeek(plan.weekStart, -1))}
                onNext={() => void load(shiftWeek(plan.weekStart, 1))}
              />
            ) : null}
            <Input
              label="Nombre de la semana"
              name="routineName"
              value={routine.name}
              onChange={(event) => setRoutine({ ...routine, name: event.target.value })}
            />
            {routine.days.map((day, dayIndex) => (
              <Card key={day.id} className="space-y-3">
                <label className="flex flex-col gap-2 text-sm font-medium">
                  Día de la semana
                  <select
                    className="min-h-touch rounded-xl border border-line bg-bg px-3 text-base"
                    value={day.weekday}
                    onChange={(event) => {
                      const weekday = Number(event.target.value);
                      const days = [...routine.days];
                      days[dayIndex] = { ...day, weekday, name: weekdayLabel(weekday) };
                      setRoutine({ ...routine, days });
                    }}
                  >
                    {WEEKDAY_LABELS.slice(1).map((label, index) => {
                      const weekday = index + 1;
                      const taken = routine.days.some(
                        (item) => item.id !== day.id && item.weekday === weekday,
                      );
                      return (
                        <option key={label} value={weekday} disabled={taken}>
                          {label}
                        </option>
                      );
                    })}
                  </select>
                </label>
                {day.exercises.map((exercise, exerciseIndex) => (
                  <div key={exercise.id} className="grid gap-3 rounded-xl bg-raised p-3 md:grid-cols-2">
                    <Input
                      label="Categoría"
                      name={`group-${exercise.id}`}
                      value={exercise.groupName ?? ""}
                      onChange={(event) => {
                        const days = [...routine.days];
                        const exercises = [...day.exercises];
                        exercises[exerciseIndex] = {
                          ...exercise,
                          groupName: event.target.value || null,
                        };
                        days[dayIndex] = { ...day, exercises };
                        setRoutine({ ...routine, days });
                      }}
                    />
                    <Input
                      label="Ejercicio"
                      name={`ex-${exercise.id}`}
                      value={exercise.name}
                      onChange={(event) => {
                        const days = [...routine.days];
                        const exercises = [...day.exercises];
                        exercises[exerciseIndex] = { ...exercise, name: event.target.value };
                        days[dayIndex] = { ...day, exercises };
                        setRoutine({ ...routine, days });
                      }}
                    />
                    <Input
                      label="Video YouTube o Drive"
                      name={`video-${exercise.id}`}
                      value={exercise.videoUrl ?? ""}
                      onChange={(event) => {
                        const days = [...routine.days];
                        const exercises = [...day.exercises];
                        exercises[exerciseIndex] = {
                          ...exercise,
                          videoUrl: event.target.value || null,
                        };
                        days[dayIndex] = { ...day, exercises };
                        setRoutine({ ...routine, days });
                      }}
                    />
                    <label className="flex min-h-touch items-center gap-3 text-sm font-medium">
                      <input
                        type="checkbox"
                        checked={Boolean(exercise.prescriptionText)}
                        onChange={(event) => {
                          const days = [...routine.days];
                          const exercises = [...day.exercises];
                          exercises[exerciseIndex] = {
                            ...exercise,
                            prescriptionText: event.target.checked ? "Indicación" : null,
                            sets: event.target.checked ? null : 3,
                            reps: event.target.checked ? null : 8,
                            targetWeight: event.target.checked ? null : exercise.targetWeight,
                            restSeconds: event.target.checked ? null : 90,
                          };
                          days[dayIndex] = { ...day, exercises };
                          setRoutine({ ...routine, days });
                        }}
                        className="h-5 w-5 accent-accent"
                      />
                      Usar texto libre
                    </label>
                    {exercise.prescriptionText !== null ? (
                      <label className="flex flex-col gap-2 text-sm font-medium md:col-span-2">
                        Indicación
                        <textarea
                          className="min-h-20 rounded-xl border border-line bg-bg p-3 text-base"
                          maxLength={500}
                          value={exercise.prescriptionText}
                          onChange={(event) => {
                            const days = [...routine.days];
                            const exercises = [...day.exercises];
                            exercises[exerciseIndex] = {
                              ...exercise,
                              prescriptionText: event.target.value,
                            };
                            days[dayIndex] = { ...day, exercises };
                            setRoutine({ ...routine, days });
                          }}
                        />
                      </label>
                    ) : (
                      <>
                        <Input
                          label="Series"
                          name={`sets-${exercise.id}`}
                          type="number"
                          value={exercise.sets ?? ""}
                          onChange={(event) => {
                            const days = [...routine.days];
                            const exercises = [...day.exercises];
                            exercises[exerciseIndex] = { ...exercise, sets: Number(event.target.value) };
                            days[dayIndex] = { ...day, exercises };
                            setRoutine({ ...routine, days });
                          }}
                        />
                        <Input
                          label="Reps"
                          name={`reps-${exercise.id}`}
                          type="number"
                          value={exercise.reps ?? ""}
                          onChange={(event) => {
                            const days = [...routine.days];
                            const exercises = [...day.exercises];
                            exercises[exerciseIndex] = { ...exercise, reps: Number(event.target.value) };
                            days[dayIndex] = { ...day, exercises };
                            setRoutine({ ...routine, days });
                          }}
                        />
                        <Input
                          label="Peso (kg)"
                          name={`weight-${exercise.id}`}
                          type="number"
                          min={0}
                          step="0.5"
                          value={exercise.targetWeight ?? ""}
                          onChange={(event) => {
                            const days = [...routine.days];
                            const exercises = [...day.exercises];
                            exercises[exerciseIndex] = {
                              ...exercise,
                              targetWeight:
                                event.target.value === "" ? null : Number(event.target.value),
                            };
                            days[dayIndex] = { ...day, exercises };
                            setRoutine({ ...routine, days });
                          }}
                        />
                        <Input
                          label="Pausa (segundos)"
                          name={`rest-${exercise.id}`}
                          type="number"
                          min={0}
                          max={600}
                          value={exercise.restSeconds ?? ""}
                          onChange={(event) => {
                            const days = [...routine.days];
                            const exercises = [...day.exercises];
                            exercises[exerciseIndex] = {
                              ...exercise,
                              restSeconds:
                                event.target.value === "" ? null : Number(event.target.value),
                            };
                            days[dayIndex] = { ...day, exercises };
                            setRoutine({ ...routine, days });
                          }}
                        />
                      </>
                    )}
                    {day.exercises.length > 1 ? (
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => {
                          const days = [...routine.days];
                          days[dayIndex] = {
                            ...day,
                            exercises: day.exercises.filter((item) => item.id !== exercise.id),
                          };
                          setRoutine({ ...routine, days });
                        }}
                      >
                        Quitar ejercicio
                      </Button>
                    ) : null}
                  </div>
                ))}
                <div className="flex flex-wrap gap-2">
                  {day.exercises.length < 20 ? (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        const days = [...routine.days];
                        days[dayIndex] = {
                          ...day,
                          exercises: [...day.exercises, emptyExercise(nextOrderLabel(day.exercises))],
                        };
                        setRoutine({ ...routine, days });
                      }}
                    >
                      Agregar ejercicio
                    </Button>
                  ) : null}
                  {routine.days.length > 1 ? (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() =>
                        setRoutine({
                          ...routine,
                          days: routine.days
                            .filter((item) => item.id !== day.id)
                            .map((item, index) => ({ ...item, sortOrder: index + 1 })),
                        })
                      }
                    >
                      Quitar día
                    </Button>
                  ) : null}
                </div>
              </Card>
            ))}
            {routine.days.length < 7 ? (
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  const weekday = nextFreeWeekday(routine.days.map((day) => day.weekday));
                  setRoutine({
                    ...routine,
                    days: [
                      ...routine.days,
                      {
                        id: crypto.randomUUID(),
                        sortOrder: routine.days.length + 1,
                        weekday,
                        name: weekdayLabel(weekday),
                        notes: null,
                        exercises: [emptyExercise("A")],
                      },
                    ],
                  });
                }}
              >
                Agregar día
              </Button>
            ) : null}
            {message ? <p role="status">{message}</p> : null}
            <Button type="submit" loading={saving}>
              Guardar y avisar al alumno
            </Button>
          </form>
        ) : (
          <Card className="space-y-3">
            {plan ? (
              <WeekPager
                weekStart={plan.weekStart}
                weekEnd={plan.weekEnd}
                canPrevious
                canNext
                onPrevious={() => void load(shiftWeek(plan.weekStart, -1))}
                onNext={() => void load(shiftWeek(plan.weekStart, 1))}
              />
            ) : null}
            <p>Esta semana no tiene rutina.</p>
            {plan?.copySource ? (
              <label className="flex min-h-touch items-center gap-3 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={copyExercises}
                  onChange={(event) => setCopyExercises(event.target.checked)}
                  className="h-5 w-5 accent-accent"
                />
                Copiar ejercicios de una semana anterior
              </label>
            ) : null}
            <Button type="button" onClick={createWeek}>
              Crear semana
            </Button>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
