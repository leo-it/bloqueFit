"use client";

import { Card } from "@/components/ui/card";
import { groupExercises } from "@/lib/exercise-groups";
import { exercisePrescription } from "@/lib/exercise-label";
import { Feedback, Routine } from "@/lib/types";
import { weekdayLabel } from "@/lib/weekdays";
import { useEffect } from "react";

export function RoutineDetail({
  routine,
  logs,
  focusDate,
}: {
  routine: Routine;
  logs: Feedback[];
  focusDate?: string | null;
}) {
  const dayLogs = focusDate
    ? logs.filter((item) => item.completedAt.slice(0, 10) === focusDate)
    : [];

  useEffect(() => {
    if (!focusDate) {
      return;
    }
    document.getElementById(`feedback-${focusDate}`)?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }, [focusDate, logs]);

  return (
    <div className="space-y-4">
      <Card>
        <h1 className="text-3xl font-bold">{routine.name}</h1>
        <p className="mt-2 text-muted">
          {routine.startsOn.slice(0, 10)} → {routine.endsOn.slice(0, 10)}
          {routine.archivedAt ? " · archivada" : " · actual"}
        </p>
        {focusDate ? (
          <p className="mt-2 font-semibold">Entrenamiento del {focusDate}</p>
        ) : null}
      </Card>
      {[...routine.days]
        .sort((left, right) => left.weekday - right.weekday)
        .map((day) => (
        <Card key={day.id} className="space-y-3">
          <h2 className="text-xl font-bold">{weekdayLabel(day.weekday)}</h2>
          {day.notes ? <p>{day.notes}</p> : null}
          {groupExercises(day.exercises).map((group) => (
            <div key={group.name ?? group.exercises[0]?.id} className="space-y-2">
              {group.name ? <h3 className="text-lg font-semibold">{group.name}</h3> : null}
              <ul className="space-y-3">
                {group.exercises.map((exercise) => (
                  <li key={exercise.id} className="rounded-xl bg-raised p-3">
                    <p className="font-semibold">
                      {exercise.orderLabel}. {exercise.name}
                    </p>
                    <p className="text-sm text-muted">{exercisePrescription(exercise)}</p>
                    {exercise.coachNotes ? <p className="mt-1">{exercise.coachNotes}</p> : null}
                    {exercise.videoUrl ? (
                      <a
                        href={exercise.videoUrl}
                        className="mt-1 inline-block text-sm text-accent underline"
                        target="_blank"
                        rel="noreferrer"
                      >
                        Ver video
                      </a>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </Card>
      ))}
      <Card id={focusDate ? `feedback-${focusDate}` : undefined}>
        <h2 className="text-xl font-bold">Feedback de esta rutina</h2>
        {focusDate && dayLogs.length === 0 ? (
          <p className="mt-3 text-muted">No hay feedback de ese día en esta rutina.</p>
        ) : null}
        {logs.length === 0 ? (
          <p className="mt-3 text-muted">No hay feedback registrado en esta rutina.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {logs.map((item) => {
              const matchesDate = Boolean(focusDate && item.completedAt.slice(0, 10) === focusDate);
              return (
                <li
                  key={item.id}
                  className={`rounded-xl p-3 ${
                    matchesDate ? "border border-accent bg-raised" : "bg-raised"
                  }`}
                >
                  <p className="font-semibold">
                    {item.exerciseName ?? "Ejercicio"}
                    {item.dayName ? ` · ${item.dayName}` : ""}
                  </p>
                  <p className="text-muted">
                    RPE {item.rpe}
                    {item.weightKg !== null ? ` · ${item.weightKg} kg` : ""}
                    {` · ${item.completedAt.slice(0, 10)}`}
                  </p>
                  {item.notes ? <p>{item.notes}</p> : null}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
