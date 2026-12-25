import { User } from "../../domain/entities/user";
import { ForbiddenError, NotFoundError } from "../../domain/errors/domain-error";
import { ExerciseLogRepository } from "../../domain/repositories/exercise-log-repository";
import { RoutineRepository } from "../../domain/repositories/routine-repository";
import { UserRepository } from "../../domain/repositories/user-repository";
import { Clock } from "../ports/clock";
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
    private readonly clock: Clock,
  ) {}

  async execute(actor: User, studentId?: string) {
    const now = this.clock.now();
    if (actor.isStudent()) {
      if (studentId && studentId !== actor.id) {
        throw new ForbiddenError("OWNERSHIP_DENIED");
      }
      if (actor.isTrialExpired(now)) {
        throw new ForbiddenError("TRIAL_EXPIRED");
      }
      const routine =
        actor.isTrial(now) || actor.coachId === null
          ? await this.routines.findTemplate()
          : await this.routines.findByStudentId(actor.id);
      if (!routine) {
        throw new NotFoundError(actor.coachId === null ? "TEMPLATE_NOT_FOUND" : "ROUTINE_NOT_FOUND");
      }
      return this.withWeekProgress(routine, actor.id, now);
    }
    if (!studentId) {
      throw new ForbiddenError("STUDENT_REQUIRED");
    }
    assertCanReadStudent(actor, await this.users.findById(studentId));
    const routine = await this.routines.findByStudentId(studentId);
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
    const completedExerciseIds = await this.logs.findCompletedExerciseIds(
      studentId,
      startOfIsoWeek(now),
    );
    return { ...routine, completedExerciseIds };
  }
}
