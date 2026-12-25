import { Exercise } from "@/lib/types";

export function exercisePrescription(exercise: Exercise): string {
  if (exercise.prescriptionText) {
    return exercise.prescriptionText;
  }
  const parts = [
    exercise.sets !== null ? `${exercise.sets} series` : null,
    exercise.reps !== null ? `${exercise.reps} reps` : null,
    exercise.targetWeight !== null ? `${exercise.targetWeight} kg` : null,
    exercise.restSeconds !== null ? `pausa ${exercise.restSeconds}s` : null,
  ].filter(Boolean);
  return parts.join(" · ");
}
