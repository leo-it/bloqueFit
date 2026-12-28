import { upsertRoutineSchema } from "@bloquefit/shared";
import { User } from "../../domain/entities/user";
import { NotificationType } from "../../domain/enums/notification-type";
import { ValidationError } from "../../domain/errors/domain-error";
import { CoachStudentRepository } from "../../domain/repositories/coach-student-repository";
import { UserRepository } from "../../domain/repositories/user-repository";
import { VideoUrl } from "../../domain/value-objects/video-url";
import { addDays, dateKey, isExactWeek, parseWeekStart, selectWeekRoutine, startOfIsoWeek } from "../../domain/iso-week";
import { assertCoachOwnsStudent } from "../ownership";
import { UnitOfWork } from "../ports/unit-of-work";

export class UpsertRoutineUseCase {
  constructor(
    private readonly users: UserRepository,
    private readonly memberships: CoachStudentRepository,
    private readonly unitOfWork: UnitOfWork,
  ) {}

  async execute(coach: User, studentId: string, raw: unknown) {
    const student = await assertCoachOwnsStudent(
      coach,
      await this.users.findById(studentId),
      this.memberships,
    );
    const parsed = upsertRoutineSchema.safeParse(raw);
    if (!parsed.success) {
      throw new ValidationError("ROUTINE_INVALID");
    }
    const input = parsed.data;
    const monday = parseWeekStart(input.startsOn, startOfIsoWeek(new Date(input.startsOn)));
    const sunday = addDays(monday, 6);
    return this.unitOfWork.run(async (ctx) => {
      const active = await ctx.routines.listActive(student.id, coach.id);
      const exact = selectWeekRoutine(active, monday, false);
      const hasExactWeek = active.some((routine) =>
        isExactWeek(routine, startOfIsoWeek(routine.startsOn)),
      );
      const legacy =
        !exact && !hasExactWeek && dateKey(monday) === dateKey(startOfIsoWeek(new Date()))
          ? selectWeekRoutine(active, monday, true)
          : null;
      const previous = exact ?? legacy;
      const previousVideos = new Set(
        previous?.days.flatMap((day) =>
          day.exercises.map((exercise) => exercise.videoUrl).filter(Boolean),
        ) ?? [],
      );
      const weekdays = new Set(input.days.map((day) => day.weekday));
      if (weekdays.size !== input.days.length) {
        throw new ValidationError("WEEKDAY_DUPLICATED");
      }
      const days = input.days.map((day) => ({
        sortOrder: day.sortOrder,
        weekday: day.weekday,
        name: day.name,
        notes: day.notes ?? null,
        exercises: day.exercises.map((exercise) => {
          const video = VideoUrl.optional(
            typeof exercise.videoUrl === "string" ? exercise.videoUrl : null,
          );
          const prescriptionText = exercise.prescriptionText?.trim() || null;
          return {
            orderLabel: exercise.orderLabel,
            name: exercise.name,
            groupName: exercise.groupName ?? null,
            prescriptionText,
            sets: prescriptionText ? null : (exercise.sets ?? null),
            reps: prescriptionText ? null : (exercise.reps ?? null),
            targetWeight: prescriptionText ? null : (exercise.targetWeight ?? null),
            restSeconds: prescriptionText ? null : (exercise.restSeconds ?? null),
            coachNotes: exercise.coachNotes ?? null,
            videoUrl: video?.href ?? null,
            embedUrl: video?.embedUrl ?? null,
          };
        }),
      }));
      const routine = await ctx.routines.replaceForStudent({
        routineId: previous?.id,
        studentId: student.id,
        coachId: coach.id,
        name: input.name,
        startsOn: monday,
        endsOn: sunday,
        days,
      });
      await ctx.notifications.create({
        userId: student.id,
        type: NotificationType.ROUTINE_UPDATED,
        title: "Rutina actualizada",
        body: `Tu coach actualizó ${routine.name}.`,
      });
      const newVideo = days
        .flatMap((day) => day.exercises)
        .find((exercise) => exercise.videoUrl && !previousVideos.has(exercise.videoUrl));
      if (newVideo) {
        await ctx.notifications.create({
          userId: student.id,
          type: NotificationType.VIDEO_ADDED,
          title: "Nuevo video",
          body: `Se agregó un video en ${newVideo.name}.`,
        });
      }
      return routine;
    });
  }
}
