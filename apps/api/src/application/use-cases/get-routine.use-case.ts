import { User } from "../../domain/entities/user";
import { ForbiddenError, NotFoundError } from "../../domain/errors/domain-error";
import { CoachStudentRepository } from "../../domain/repositories/coach-student-repository";
import { ExerciseLogRepository } from "../../domain/repositories/exercise-log-repository";
import { RoutineRepository } from "../../domain/repositories/routine-repository";
import { UserRepository } from "../../domain/repositories/user-repository";
import { Clock } from "../ports/clock";
import { resolveStudentCoachId, studentHasCoachLink } from "../coach-context";
import { assertCanReadStudent } from "../ownership";

function startOfIsoWeek(date: Date): Date {
  const copy = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = copy.getUTCDay() || 7;
  copy.setUTCDate(copy.getUTCDate() - day + 1);
  return copy;
}

export class GetRoutineUseCase {
  constructor(
    private readonly users: UserRepository,
    private readonly routines: RoutineRepository,
    private readonly logs: ExerciseLogRepository,
    private readonly memberships: CoachStudentRepository,
    private readonly clock: Clock,
  ) {}

  async execute(actor: User, studentId?: string, coachId?: string) {
    const now = this.clock.now();
    if (actor.isStudent()) {
      if (studentId && studentId !== actor.id) {
        throw new ForbiddenError("OWNERSHIP_DENIED");
      }
      const hasCoachLink = await studentHasCoachLink(this.memberships, actor.id);
      if (actor.isTrialExpired(now, hasCoachLink)) {
        throw new ForbiddenError("TRIAL_EXPIRED");
      }
      const selectedCoachId = await resolveStudentCoachId(actor, coachId, this.memberships);
      const routine =
        actor.isTrial(now, hasCoachLink) || selectedCoachId === null
          ? await this.routines.findTemplate()
          : await this.routines.findCurrent(actor.id, selectedCoachId);
      if (!routine) {
        throw new NotFoundError(selectedCoachId === null ? "TEMPLATE_NOT_FOUND" : "ROUTINE_NOT_FOUND");
      }
      return this.withWeekProgress(routine, actor.id, now);
    }
    if (!studentId) {
      throw new ForbiddenError("STUDENT_REQUIRED");
    }
    await assertCanReadStudent(actor, await this.users.findById(studentId), this.memberships);
    const routine = await this.routines.findCurrent(studentId, actor.id);
    if (!routine) {
      throw new NotFoundError("ROUTINE_NOT_FOUND");
    }
    return routine;
  }

  private async withWeekProgress(
    routine: NonNullable<Awaited<ReturnType<RoutineRepository["findById"]>>>,
    studentId: string,
    now: Date,
  ) {
    const weekStart = startOfIsoWeek(now);
    const weekLogs = await this.logs.findSince(studentId, weekStart);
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
