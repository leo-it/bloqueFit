import { User } from "../../domain/entities/user";
import { ForbiddenError, NotFoundError } from "../../domain/errors/domain-error";
import { ExerciseLogRepository } from "../../domain/repositories/exercise-log-repository";
import { RoutineRepository } from "../../domain/repositories/routine-repository";
import { UserRepository } from "../../domain/repositories/user-repository";
import { assertCanReadStudent } from "../ownership";

export class ListFeedbacksUseCase {
  constructor(
    private readonly logs: ExerciseLogRepository,
    private readonly users: UserRepository,
  ) {}

  async execute(actor: User, studentId?: string) {
    if (actor.isCoach()) {
      if (studentId) {
        assertCanReadStudent(actor, await this.users.findById(studentId));
        return this.logs.listByStudent(studentId);
      }
      return this.logs.listRecentByCoach(actor.id, 30);
    }
    if (studentId && studentId !== actor.id) {
      throw new ForbiddenError("OWNERSHIP_DENIED");
    }
    return this.logs.listByStudent(actor.id);
  }
}

export class ListRoutineLogsUseCase {
  constructor(
    private readonly logs: ExerciseLogRepository,
    private readonly users: UserRepository,
    private readonly routines: RoutineRepository,
  ) {}

  async execute(actor: User, routineId: string) {
    const routine = await this.routines.findById(routineId);
    if (!routine || routine.isTemplate || !routine.studentId) {
      throw new NotFoundError("ROUTINE_NOT_FOUND");
    }
    assertCanReadStudent(actor, await this.users.findById(routine.studentId));
    return this.logs.listByRoutine(routineId);
  }
}
