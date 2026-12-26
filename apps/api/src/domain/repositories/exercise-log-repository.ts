export type ExerciseLogRecord = {
  id: string;
  exerciseItemId: string;
  studentId: string;
  rpe: number;
  weightKg: number | null;
  notes: string | null;
  videoUrl: string | null;
  embedUrl: string | null;
  completedAt: Date;
  exerciseName?: string;
  studentName?: string;
  dayName?: string;
  routineId?: string;
};

export type CreateExerciseLogInput = {
  exerciseItemId: string;
  studentId: string;
  rpe: number;
  weightKg: number | null;
  notes: string | null;
  videoUrl: string | null;
  embedUrl: string | null;
  completedAt: Date;
};

export interface ExerciseLogRepository {
  create(input: CreateExerciseLogInput): Promise<ExerciseLogRecord>;
  listByStudent(studentId: string): Promise<ExerciseLogRecord[]>;
  listByStudentAndCoach(studentId: string, coachId: string | null): Promise<ExerciseLogRecord[]>;
  listByRoutine(routineId: string): Promise<ExerciseLogRecord[]>;
  listRecentByCoach(coachId: string, take: number): Promise<ExerciseLogRecord[]>;
  findCompletedExerciseIds(studentId: string, since: Date): Promise<string[]>;
  hasLogSince(studentId: string, exerciseItemId: string, since: Date): Promise<boolean>;
}
