import { PrismaClient } from "@prisma/client";
import { RoutineProps } from "../../domain/entities/routine";
import {
  RoutineRepository,
  UpsertRoutineInput,
} from "../../domain/repositories/routine-repository";
import { startOfIsoWeek, selectWeekRoutine } from "../../domain/iso-week";
import { decimalToNumber } from "./mappers";

const routineInclude = {
  days: {
    orderBy: { sortOrder: "asc" as const },
    include: {
      exercises: { orderBy: { orderLabel: "asc" as const } },
    },
  },
};

function mapRoutine(row: {
  id: string;
  name: string;
  studentId: string | null;
  coachId: string | null;
  isTemplate: boolean;
  archivedAt: Date | null;
  startsOn: Date;
  endsOn: Date;
  createdAt: Date;
  days: Array<{
    id: string;
    routineId: string;
    sortOrder: number;
    weekday: number;
    name: string;
    notes: string | null;
    exercises: Array<{
      id: string;
      workoutDayId: string;
      orderLabel: string;
      name: string;
      groupName: string | null;
      prescriptionText: string | null;
      sets: number | null;
      reps: number | null;
      targetWeight: { toNumber(): number } | null;
      restSeconds: number | null;
      coachNotes: string | null;
      videoUrl: string | null;
      embedUrl: string | null;
    }>;
  }>;
}): RoutineProps {
  return {
    id: row.id,
    name: row.name,
    studentId: row.studentId,
    coachId: row.coachId,
    isTemplate: row.isTemplate,
    archivedAt: row.archivedAt,
    startsOn: row.startsOn,
    endsOn: row.endsOn,
    createdAt: row.createdAt,
    days: row.days.map((day) => ({
      id: day.id,
      routineId: day.routineId,
      sortOrder: day.sortOrder,
      weekday: day.weekday,
      name: day.name,
      notes: day.notes,
      exercises: day.exercises.map((exercise) => ({
        id: exercise.id,
        workoutDayId: exercise.workoutDayId,
        orderLabel: exercise.orderLabel,
        name: exercise.name,
        groupName: exercise.groupName,
        prescriptionText: exercise.prescriptionText,
        sets: exercise.sets,
        reps: exercise.reps,
        targetWeight: decimalToNumber(exercise.targetWeight),
        restSeconds: exercise.restSeconds,
        coachNotes: exercise.coachNotes,
        videoUrl: exercise.videoUrl,
        embedUrl: exercise.embedUrl,
      })),
    })),
  };
}

export class PrismaRoutineRepository implements RoutineRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findCurrent(studentId: string, coachId: string): Promise<RoutineProps | null> {
    const active = await this.listActive(studentId, coachId);
    return selectWeekRoutine(active, startOfIsoWeek(new Date()), true);
  }

  async listActive(studentId: string, coachId: string): Promise<RoutineProps[]> {
    const rows = await this.prisma.routine.findMany({
      where: { studentId, coachId, isTemplate: false, archivedAt: null },
      include: routineInclude,
      orderBy: { startsOn: "asc" },
    });
    return rows.map(mapRoutine);
  }

  async findById(id: string): Promise<RoutineProps | null> {
    const row = await this.prisma.routine.findUnique({
      where: { id },
      include: routineInclude,
    });
    return row ? mapRoutine(row) : null;
  }

  async listByStudentAndCoach(studentId: string, coachId: string): Promise<RoutineProps[]> {
    const rows = await this.prisma.routine.findMany({
      where: { studentId, coachId, isTemplate: false },
      include: routineInclude,
      orderBy: [{ archivedAt: { sort: "desc", nulls: "first" } }, { startsOn: "desc" }],
    });
    return rows.map(mapRoutine);
  }

  async archiveCurrent(studentId: string, coachId: string, archivedAt: Date): Promise<void> {
    await this.prisma.routine.updateMany({
      where: { studentId, coachId, isTemplate: false, archivedAt: null },
      data: { archivedAt },
    });
  }

  async createCurrent(input: {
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
  }): Promise<RoutineProps> {
    const sourceDays =
      input.days && input.days.length > 0
        ? input.days
        : [
            {
              sortOrder: 1,
              weekday: 1,
              name: "Lunes",
              notes: null,
              exercises: [
                {
                  orderLabel: "A",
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
                },
              ],
            },
          ];
    const created = await this.prisma.routine.create({
      data: {
        name: input.name,
        studentId: input.studentId,
        coachId: input.coachId,
        isTemplate: false,
        startsOn: input.startsOn,
        endsOn: input.endsOn,
        days: {
          create: sourceDays.map((day) => ({
            sortOrder: day.sortOrder,
            weekday: day.weekday,
            name: day.name,
            notes: day.notes,
            exercises: {
              create: day.exercises.map((exercise) => ({
                orderLabel: exercise.orderLabel,
                name: exercise.name,
                groupName: exercise.groupName,
                prescriptionText: exercise.prescriptionText,
                sets: exercise.sets,
                reps: exercise.reps,
                targetWeight: exercise.targetWeight,
                restSeconds: exercise.restSeconds,
                coachNotes: exercise.coachNotes,
                videoUrl: exercise.videoUrl,
                embedUrl: exercise.embedUrl,
              })),
            },
          })),
        },
      },
      include: routineInclude,
    });
    return mapRoutine(created);
  }

  async findTemplate(): Promise<RoutineProps | null> {
    const row = await this.prisma.routine.findFirst({
      where: { isTemplate: true },
      include: routineInclude,
    });
    return row ? mapRoutine(row) : null;
  }

  async findExerciseById(exerciseItemId: string) {
    const exercise = await this.prisma.exerciseItem.findUnique({
      where: { id: exerciseItemId },
      include: {
        workoutDay: {
          include: {
            routine: { include: routineInclude },
          },
        },
      },
    });
    if (!exercise) {
      return null;
    }
    const routine = mapRoutine(exercise.workoutDay.routine);
    const mapped = routine.days
      .flatMap((day) => day.exercises)
      .find((item) => item.id === exercise.id);
    if (!mapped) {
      return null;
    }
    return { exercise: mapped, routine };
  }

  async replaceForStudent(input: UpsertRoutineInput): Promise<RoutineProps> {
    const existing = input.routineId
      ? await this.prisma.routine.findFirst({
          where: {
            id: input.routineId,
            studentId: input.studentId,
            coachId: input.coachId,
            isTemplate: false,
            archivedAt: null,
          },
          include: { days: { include: { exercises: true } } },
        })
      : null;
    const routine = existing
      ? await this.prisma.routine.update({
          where: { id: existing.id },
          data: {
            name: input.name,
            coachId: input.coachId,
            startsOn: input.startsOn,
            endsOn: input.endsOn,
          },
        })
      : await this.prisma.routine.create({
          data: {
            name: input.name,
            studentId: input.studentId,
            coachId: input.coachId,
            isTemplate: false,
            startsOn: input.startsOn,
            endsOn: input.endsOn,
          },
        });

    const incomingSortOrders = new Set(input.days.map((day) => day.sortOrder));
    if (existing) {
      const removedDays = existing.days.filter((day) => !incomingSortOrders.has(day.sortOrder));
      if (removedDays.length > 0) {
        await this.prisma.workoutDay.deleteMany({
          where: { id: { in: removedDays.map((day) => day.id) } },
        });
      }
    }

    if (existing) {
      const remainingDays = existing.days.filter((day) => incomingSortOrders.has(day.sortOrder));
      for (const day of remainingDays) {
        await this.prisma.workoutDay.update({
          where: { id: day.id },
          data: { weekday: -day.sortOrder },
        });
      }
    }

    for (const day of input.days) {
      const currentDay = existing?.days.find((item) => item.sortOrder === day.sortOrder);
      const savedDay = currentDay
        ? await this.prisma.workoutDay.update({
            where: { id: currentDay.id },
            data: { name: day.name, notes: day.notes, weekday: day.weekday },
          })
        : await this.prisma.workoutDay.create({
            data: {
              routineId: routine.id,
              sortOrder: day.sortOrder,
              weekday: day.weekday,
              name: day.name,
              notes: day.notes,
            },
          });
      const incomingLabels = new Set(day.exercises.map((exercise) => exercise.orderLabel));
      if (currentDay) {
        const removedExercises = currentDay.exercises.filter(
          (exercise) => !incomingLabels.has(exercise.orderLabel),
        );
        if (removedExercises.length > 0) {
          await this.prisma.exerciseItem.deleteMany({
            where: { id: { in: removedExercises.map((exercise) => exercise.id) } },
          });
        }
      }
      for (const exercise of day.exercises) {
        const currentExercise = currentDay?.exercises.find(
          (item) => item.orderLabel === exercise.orderLabel,
        );
        const data = {
          name: exercise.name,
          groupName: exercise.groupName,
          prescriptionText: exercise.prescriptionText,
          sets: exercise.sets,
          reps: exercise.reps,
          targetWeight: exercise.targetWeight,
          restSeconds: exercise.restSeconds,
          coachNotes: exercise.coachNotes,
          videoUrl: exercise.videoUrl,
          embedUrl: exercise.embedUrl,
        };
        if (currentExercise) {
          await this.prisma.exerciseItem.update({
            where: { id: currentExercise.id },
            data,
          });
        } else {
          await this.prisma.exerciseItem.create({
            data: {
              ...data,
              workoutDayId: savedDay.id,
              orderLabel: exercise.orderLabel,
            },
          });
        }
      }
    }

    const saved = await this.prisma.routine.findUniqueOrThrow({
      where: { id: routine.id },
      include: routineInclude,
    });
    return mapRoutine(saved);
  }
}
