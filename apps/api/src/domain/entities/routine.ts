export type ExerciseItemProps = {
  id: string;
  workoutDayId: string;
  orderLabel: string;
  name: string;
  groupName: string | null;
  prescriptionText: string | null;
  sets: number | null;
  reps: number | null;
  targetWeight: number | null;
  restSeconds: number | null;
  coachNotes: string | null;
  videoUrl: string | null;
  embedUrl: string | null;
};

export type WorkoutDayProps = {
  id: string;
  routineId: string;
  sortOrder: number;
  weekday: number;
  name: string;
  notes: string | null;
  exercises: ExerciseItemProps[];
};

export type RoutineProps = {
  id: string;
  name: string;
  studentId: string | null;
  coachId: string | null;
  isTemplate: boolean;
  archivedAt: Date | null;
  startsOn: Date;
  endsOn: Date;
  createdAt: Date;
  days: WorkoutDayProps[];
};
