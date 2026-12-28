import { User } from "../../domain/entities/user";
import { ForbiddenError } from "../../domain/errors/domain-error";
import { CoachStudentRepository } from "../../domain/repositories/coach-student-repository";
import { ExerciseLogRepository } from "../../domain/repositories/exercise-log-repository";
import { RoutineRepository } from "../../domain/repositories/routine-repository";
import { UserRepository } from "../../domain/repositories/user-repository";
import {
  addDays,
  dateKey,
  neighborWeekStart,
  parseWeekStart,
  selectWeekRoutine,
  startOfIsoWeek,
} from "../../domain/iso-week";
import { Clock } from "../ports/clock";
import { resolveStudentCoachId, studentHasCoachLink } from "../coach-context";
import { assertCanReadStudent } from "../ownership";
import { RoutineProps } from "../../domain/entities/routine";

export class GetRoutineUseCase {
  constructor(
    private readonly users: UserRepository,
    private readonly routines: RoutineRepository,
    private readonly logs: ExerciseLogRepository,
    private readonly memberships: CoachStudentRepository,
    private readonly clock: Clock,
  ) {}

  async execute(actor: User, studentId?: string, coachId?: string, week?: string) {
    const now = this.clock.now();
    const monday = parseWeekStart(week, now);
    if (actor.isStudent()) {
      if (studentId && studentId !== actor.id) {
        throw new ForbiddenError("OWNERSHIP_DENIED");
      }
      const hasCoachLink = await studentHasCoachLink(this.memberships, actor.id);
      if (actor.isTrialExpired(now, hasCoachLink)) {
        throw new ForbiddenError("TRIAL_EXPIRED");
      }
      const selectedCoachId = await resolveStudentCoachId(actor, coachId, this.memberships);
      if (actor.isTrial(now, hasCoachLink) || selectedCoachId === null) {
        const template = await this.routines.findTemplate();
        return this.weekPlan(monday, now, [], template, actor.id, false);
      }
      const active = await this.routines.listActive(actor.id, selectedCoachId);
      const routine = selectWeekRoutine(active, monday, dateKey(monday) === dateKey(startOfIsoWeek(now)));
      return this.weekPlan(monday, now, active, routine, actor.id, false);
    }
    if (!studentId) {
      throw new ForbiddenError("STUDENT_REQUIRED");
    }
    await assertCanReadStudent(actor, await this.users.findById(studentId), this.memberships);
    const active = await this.routines.listActive(studentId, actor.id);
    const routine = selectWeekRoutine(active, monday, dateKey(monday) === dateKey(startOfIsoWeek(now)));
    return this.weekPlan(monday, now, active, routine, studentId, true);
  }

  private async weekPlan(
    monday: Date,
    now: Date,
    active: RoutineProps[],
    routine: RoutineProps | null,
    studentId: string,
    includeCopySource: boolean,
  ) {
    const currentMonday = startOfIsoWeek(now);
    const copySource = includeCopySource
      ? selectWeekRoutine(active, addDays(monday, -7), false) ??
        active
          .filter((item) => item.startsOn < monday)
          .sort((left, right) => right.startsOn.getTime() - left.startsOn.getTime())[0] ??
        null
      : null;
    return {
      weekStart: dateKey(monday),
      weekEnd: dateKey(addDays(monday, 6)),
      isCurrentWeek: dateKey(monday) === dateKey(currentMonday),
      previousWeekStart: neighborWeekStart(active, monday, -1, now),
      nextWeekStart: neighborWeekStart(active, monday, 1, now),
      routine: routine ? await this.withWeekProgress(routine, studentId, monday) : null,
      copySource: copySource && copySource.id !== routine?.id ? copySource : null,
    };
  }

  private async withWeekProgress(routine: RoutineProps, studentId: string, monday: Date) {
    const weekLogs = (await this.logs.findSince(studentId, monday)).filter(
      (log) => log.completedAt < addDays(monday, 7),
    );
    const latestByExercise = new Map<string, (typeof weekLogs)[number]>();
    for (const log of weekLogs) {
      if (!latestByExercise.has(log.exerciseItemId)) {
        latestByExercise.set(log.exerciseItemId, log);
      }
    }
    return {
      ...routine,
      completedExerciseIds: [...latestByExercise.keys()],
      weekLogs: [...latestByExercise.values()].map((log) => ({
        exerciseItemId: log.exerciseItemId,
        rpe: log.rpe,
        weightKg: log.weightKg,
        notes: log.notes,
        videoUrl: log.videoUrl,
      })),
    };
  }
}
