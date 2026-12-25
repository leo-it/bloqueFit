import { Exercise } from "@/lib/types";

export type ExerciseGroup = {
  name: string | null;
  exercises: Exercise[];
};

export function groupExercises(exercises: Exercise[]): ExerciseGroup[] {
  const groups: ExerciseGroup[] = [];
  const indexByName = new Map<string, number>();
  for (const exercise of exercises) {
    const name = exercise.groupName?.trim() || null;
    if (!name) {
      groups.push({ name: null, exercises: [exercise] });
      continue;
    }
    const existing = indexByName.get(name);
    if (existing === undefined) {
      indexByName.set(name, groups.length);
      groups.push({ name, exercises: [exercise] });
      continue;
    }
    groups[existing]?.exercises.push(exercise);
  }
  return groups;
}
