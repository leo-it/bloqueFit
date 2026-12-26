import { User } from "../../domain/entities/user";
import { ForbiddenError, NotFoundError } from "../../domain/errors/domain-error";
import { CoachStudentRepository } from "../../domain/repositories/coach-student-repository";
import { ExerciseLogRepository } from "../../domain/repositories/exercise-log-repository";
import { RoutineRepository } from "../../domain/repositories/routine-repository";
import { UserRepository } from "../../domain/repositories/user-repository";
import { resolveStudentCoachId } from "../coach-context";
import { assertCanReadStudent } from "../ownership";

export class ListFeedbacksUseCase {
  constructor(
    private readonly logs: ExerciseLogRepository,
    private readonly users: UserRepository,
    private readonly memberships: CoachStudentRepository,
  ) {}

  async execute(actor: User, studentId?: string, coachId?: string) {
    if (actor.isCoach()) {
      if (studentId) {
        await assertCanReadStudent(actor, await this.users.findById(studentId), this.memberships);
        return this.logs.listByStudentAndCoach(studentId, actor.id);
      }
      return this.logs.listRecentByCoach(actor.id, 30);
    }
    if (studentId && studentId !== actor.id) {
      throw new ForbiddenError("OWNERSHIP_DENIED");
    }
    const scopeCoachId = await resolveStudentCoachId(actor, coachId, this.memberships);
    return this.logs.listByStudentAndCoach(actor.id, scopeCoachId);
  }
}

export class ListRoutineLogsUseCase {
  constructor(
    private readonly logs: ExerciseLogRepository,
    private readonly users: UserRepository,
    private readonly memberships: CoachStudentRepository,
    private readonly routines: RoutineRepository,
  ) {}

  async execute(actor: User, routineId: string) {
    const routine = await this.routines.findById(routineId);
    if (!routine || routine.isTemplate || !routine.studentId) {
      throw new NotFoundError("ROUTINE_NOT_FOUND");
    }
    await assertCanReadStudent(actor, await this.users.findById(routine.studentId), this.memberships);
    if (actor.isCoach() && routine.coachId !== actor.id) {
      throw new ForbiddenError("OWNERSHIP_DENIED");
    }
    if (actor.isStudent() && routine.coachId) {
      const link = await this.memberships.find(routine.coachId, actor.id);
      if (!link) {
        throw new ForbiddenError("OWNERSHIP_DENIED");
      }
    }
    return this.logs.listByRoutine(routineId);
  }
}
