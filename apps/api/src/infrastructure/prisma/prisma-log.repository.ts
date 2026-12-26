import { PrismaClient } from "@prisma/client";
import {
  CreateExerciseLogInput,
  ExerciseLogRecord,
  ExerciseLogRepository,
  UpdateExerciseLogInput,
} from "../../domain/repositories/exercise-log-repository";
import { decimalToNumber } from "./mappers";

function mapLog(row: {
  id: string;
  exerciseItemId: string;
  studentId: string;
  rpe: number;
  weightKg: { toNumber(): number } | null;
  notes: string | null;
  videoUrl: string | null;
  embedUrl: string | null;
  completedAt: Date;
  exerciseItem?: { name: string; workoutDay?: { name: string; routineId: string } };
  student?: { displayName: string };
}): ExerciseLogRecord {
  return {
    id: row.id,
    exerciseItemId: row.exerciseItemId,
    studentId: row.studentId,
    rpe: row.rpe,
    weightKg: decimalToNumber(row.weightKg),
    notes: row.notes,
    videoUrl: row.videoUrl,
    embedUrl: row.embedUrl,
    completedAt: row.completedAt,
    exerciseName: row.exerciseItem?.name,
    studentName: row.student?.displayName,
    dayName: row.exerciseItem?.workoutDay?.name,
    routineId: row.exerciseItem?.workoutDay?.routineId,
  };
}

const logInclude = {
  exerciseItem: { include: { workoutDay: true } },
  student: true,
} as const;

export class PrismaExerciseLogRepository implements ExerciseLogRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(input: CreateExerciseLogInput): Promise<ExerciseLogRecord> {
    const row = await this.prisma.exerciseLog.create({
      data: input,
      include: logInclude,
    });
    return mapLog(row);
  }

  async update(id: string, input: UpdateExerciseLogInput): Promise<ExerciseLogRecord> {
    const row = await this.prisma.exerciseLog.update({
      where: { id },
      data: input,
      include: logInclude,
    });
    return mapLog(row);
  }

  async listByStudent(studentId: string): Promise<ExerciseLogRecord[]> {
    const rows = await this.prisma.exerciseLog.findMany({
      where: { studentId },
      include: logInclude,
      orderBy: { completedAt: "desc" },
    });
    return rows.map(mapLog);
  }

  async listByStudentAndCoach(
    studentId: string,
    coachId: string | null,
  ): Promise<ExerciseLogRecord[]> {
    const rows = await this.prisma.exerciseLog.findMany({
      where: {
        studentId,
        exerciseItem: {
          workoutDay: {
            routine: coachId === null ? { isTemplate: true } : { coachId, isTemplate: false },
          },
        },
      },
      include: logInclude,
      orderBy: { completedAt: "desc" },
    });
    return rows.map(mapLog);
  }

  async listByRoutine(routineId: string): Promise<ExerciseLogRecord[]> {
    const rows = await this.prisma.exerciseLog.findMany({
      where: { exerciseItem: { workoutDay: { routineId } } },
      include: logInclude,
      orderBy: { completedAt: "desc" },
    });
    return rows.map(mapLog);
  }

  async findCompletedExerciseIds(studentId: string, since: Date): Promise<string[]> {
    const rows = await this.prisma.exerciseLog.findMany({
      where: { studentId, completedAt: { gte: since } },
      select: { exerciseItemId: true },
      distinct: ["exerciseItemId"],
    });
    return rows.map((row) => row.exerciseItemId);
  }

  async findSince(studentId: string, since: Date): Promise<ExerciseLogRecord[]> {
    const rows = await this.prisma.exerciseLog.findMany({
      where: { studentId, completedAt: { gte: since } },
      include: logInclude,
      orderBy: { completedAt: "desc" },
    });
    return rows.map(mapLog);
  }

  async findLatestSince(
    studentId: string,
    exerciseItemId: string,
    since: Date,
  ): Promise<ExerciseLogRecord | null> {
    const row = await this.prisma.exerciseLog.findFirst({
      where: { studentId, exerciseItemId, completedAt: { gte: since } },
      include: logInclude,
      orderBy: { completedAt: "desc" },
    });
    return row ? mapLog(row) : null;
  }

  async hasLogSince(studentId: string, exerciseItemId: string, since: Date): Promise<boolean> {
    const row = await this.prisma.exerciseLog.findFirst({
      where: { studentId, exerciseItemId, completedAt: { gte: since } },
      select: { id: true },
    });
    return Boolean(row);
  }

  async listRecentByCoach(coachId: string, take: number): Promise<ExerciseLogRecord[]> {
    const rows = await this.prisma.exerciseLog.findMany({
      where: { exerciseItem: { workoutDay: { routine: { coachId } } } },
      include: logInclude,
      orderBy: { completedAt: "desc" },
      take,
    });
    return rows.map(mapLog);
  }
}
