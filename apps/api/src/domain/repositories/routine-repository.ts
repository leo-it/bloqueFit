import { RoutineProps } from "../entities/routine";

export type UpsertRoutineInput = {
  routineId?: string;
  studentId: string;
  coachId: string;
  name: string;
  startsOn: Date;
  endsOn: Date;
  days: Array<{
    sortOrder: number;
    weekday: number;
    name: string;
    notes: string | null;
    exercises: Array<{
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
    }>;
  }>;
};

export interface RoutineRepository {
  findCurrent(studentId: string, coachId: string): Promise<RoutineProps | null>;
  listActive(studentId: string, coachId: string): Promise<RoutineProps[]>;
  findById(id: string): Promise<RoutineProps | null>;
  listByStudentAndCoach(studentId: string, coachId: string): Promise<RoutineProps[]>;
  archiveCurrent(studentId: string, coachId: string, archivedAt: Date): Promise<void>;
  createCurrent(input: {
    studentId: string;
    coachId: string;
    name: string;
    startsOn: Date;
    endsOn: Date;
    days?: Array<{
      sortOrder: number;
      weekday: number;
      name: string;
      notes: string | null;
      exercises: Array<{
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
      }>;
    }>;
  }): Promise<RoutineProps>;
  findTemplate(): Promise<RoutineProps | null>;
  findExerciseById(exerciseItemId: string): Promise<{
    exercise: RoutineProps["days"][number]["exercises"][number];
    routine: RoutineProps;
  } | null>;
  replaceForStudent(input: UpsertRoutineInput): Promise<RoutineProps>;
}
