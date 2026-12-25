import {
  coachMessageSchema,
  profileSchema,
  studentAccessSchema,
} from "@bloquefit/shared";
import { User } from "../../domain/entities/user";
import { NotificationType } from "../../domain/enums/notification-type";
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "../../domain/errors/domain-error";
import { RoutineRepository } from "../../domain/repositories/routine-repository";
import { UserRepository } from "../../domain/repositories/user-repository";
import { assertCanReadStudent, assertCoachOwnsStudent } from "../ownership";
import { Clock } from "../ports/clock";
import { UnitOfWork } from "../ports/unit-of-work";

export class UpdateProfileUseCase {
  constructor(private readonly users: UserRepository) {}

  async execute(actor: User, raw: unknown) {
    if (!actor.isStudent()) {
      throw new ForbiddenError("ROLE_FORBIDDEN");
    }
    const parsed = profileSchema.safeParse(raw);
    if (!parsed.success) {
      throw new ValidationError("PROFILE_INVALID");
    }
    const next = new User({
      ...actor.props,
      displayName: parsed.data.displayName ?? actor.props.displayName,
      age: parsed.data.age === undefined ? actor.props.age : parsed.data.age,
      heightCm: parsed.data.heightCm === undefined ? actor.props.heightCm : parsed.data.heightCm,
      weightKg: parsed.data.weightKg === undefined ? actor.props.weightKg : parsed.data.weightKg,
    });
    const saved = await this.users.update(next);
    return {
      displayName: saved.props.displayName,
      age: saved.props.age,
      heightCm: saved.props.heightCm,
      weightKg: saved.props.weightKg,
    };
  }
}

export class SetStudentAccessUseCase {
  constructor(
    private readonly users: UserRepository,
    private readonly clock: Clock,
  ) {}

  async execute(coach: User, studentId: string, raw: unknown) {
    const parsed = studentAccessSchema.safeParse(raw);
    if (!parsed.success) {
      throw new ValidationError("ACCESS_INVALID");
    }
    const student = assertCoachOwnsStudent(coach, await this.users.findById(studentId));
    const saved = await this.users.update(
      new User({
        ...student.props,
        deactivatedAt: parsed.data.active ? null : this.clock.now(),
      }),
    );
    return {
      id: saved.id,
      deactivated: saved.isDeactivated(),
    };
  }
}

export class SendCoachMessageUseCase {
  constructor(
    private readonly users: UserRepository,
    private readonly unitOfWork: UnitOfWork,
  ) {}

  async execute(coach: User, studentId: string, raw: unknown) {
    const parsed = coachMessageSchema.safeParse(raw);
    if (!parsed.success) {
      throw new ValidationError("MESSAGE_INVALID");
    }
    const student = assertCoachOwnsStudent(coach, await this.users.findById(studentId));
    if (student.isDeactivated()) {
      throw new ForbiddenError("ACCOUNT_DISABLED");
    }
    return this.unitOfWork.run(async (ctx) =>
      ctx.notifications.create({
        userId: student.id,
        type: NotificationType.COACH_MESSAGE,
        title: "Mensaje de tu coach",
        body: parsed.data.body,
      }),
    );
  }
}

export class StartNewRoutineUseCase {
  constructor(
    private readonly users: UserRepository,
    private readonly routines: RoutineRepository,
    private readonly clock: Clock,
  ) {}

  async execute(coach: User, studentId: string) {
    const student = assertCoachOwnsStudent(coach, await this.users.findById(studentId));
    const now = this.clock.now();
    const previous = await this.routines.findByStudentId(student.id);
    await this.routines.archiveCurrent(student.id, now);
    const endsOn = new Date(now.getTime() + 28 * 24 * 60 * 60 * 1000);
    return this.routines.createCurrent({
      studentId: student.id,
      coachId: coach.id,
      name: "Nueva rutina",
      startsOn: now,
      endsOn,
      days: previous?.days,
    });
  }
}

export class ListRoutineHistoryUseCase {
  constructor(
    private readonly users: UserRepository,
    private readonly routines: RoutineRepository,
  ) {}

  async execute(actor: User, studentId?: string) {
    const targetId = actor.isStudent() ? actor.id : studentId;
    if (!targetId) {
      throw new ForbiddenError("STUDENT_REQUIRED");
    }
    if (actor.isStudent() && studentId && studentId !== actor.id) {
      throw new ForbiddenError("OWNERSHIP_DENIED");
    }
    if (actor.isCoach()) {
      assertCanReadStudent(actor, await this.users.findById(targetId));
    }
    const routines = await this.routines.listByStudentId(targetId);
    return routines
      .slice()
      .sort((left, right) => {
        if (left.archivedAt === null && right.archivedAt !== null) {
          return -1;
        }
        if (left.archivedAt !== null && right.archivedAt === null) {
          return 1;
        }
        return right.startsOn.getTime() - left.startsOn.getTime();
      })
      .map((routine) => ({
        id: routine.id,
        name: routine.name,
        startsOn: routine.startsOn,
        endsOn: routine.endsOn,
        archivedAt: routine.archivedAt,
        createdAt: routine.createdAt,
        current: routine.archivedAt === null,
      }));
  }
}

export class GetRoutineByIdUseCase {
  constructor(
    private readonly users: UserRepository,
    private readonly routines: RoutineRepository,
  ) {}

  async execute(actor: User, routineId: string) {
    const routine = await this.routines.findById(routineId);
    if (!routine || routine.isTemplate || !routine.studentId) {
      throw new NotFoundError("ROUTINE_NOT_FOUND");
    }
    assertCanReadStudent(actor, await this.users.findById(routine.studentId));
    return routine;
  }
}
