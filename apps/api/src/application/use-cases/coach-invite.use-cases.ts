import { inviteCoachSchema } from "@bloquefit/shared";
import { User } from "../../domain/entities/user";
import { Role } from "../../domain/enums/role";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "../../domain/errors/domain-error";
import { CoachInviteRepository } from "../../domain/repositories/coach-invite-repository";
import { CoachStudentRepository } from "../../domain/repositories/coach-student-repository";
import { UserRepository } from "../../domain/repositories/user-repository";
import { Clock } from "../ports/clock";
import { UnitOfWork } from "../ports/unit-of-work";

export class InviteCoachUseCase {
  constructor(
    private readonly users: UserRepository,
    private readonly invites: CoachInviteRepository,
  ) {}

  async execute(admin: User, raw: unknown) {
    if (!admin.isAdmin()) {
      throw new ForbiddenError("ROLE_FORBIDDEN");
    }
    const parsed = inviteCoachSchema.safeParse(raw);
    if (!parsed.success) {
      throw new ValidationError("COACH_INVITE_INVALID");
    }
    const email = parsed.data.email.trim().toLowerCase();
    const existing = await this.users.findByEmail(email);
    if (existing?.role === Role.COACH && existing.isDeactivated()) {
      await this.users.update(
        new User({
          ...existing.props,
          deactivatedAt: null,
        }),
      );
      return { email, pending: false };
    }
    if (existing?.isCoach()) {
      throw new ConflictError("EMAIL_IS_COACH");
    }
    const pending = await this.invites.findPendingByEmail(email);
    if (pending) {
      return { email, pending: true };
    }
    await this.invites.create(email, admin.id);
    return { email, pending: true };
  }
}

export class ListCoachesUseCase {
  constructor(
    private readonly users: UserRepository,
    private readonly invites: CoachInviteRepository,
    private readonly memberships: CoachStudentRepository,
  ) {}

  async execute(admin: User) {
    if (!admin.isAdmin()) {
      throw new ForbiddenError("ROLE_FORBIDDEN");
    }
    const [coaches, invites] = await Promise.all([this.users.listCoaches(), this.invites.listPending()]);
    const active = coaches.filter((coach) => coach.isAdmin() || !coach.isDeactivated());
    const withCounts = await Promise.all(
      active.map(async (coach) => {
        const links = coach.role === Role.COACH ? await this.memberships.listByCoach(coach.id) : [];
        return {
          id: coach.id,
          email: coach.email,
          displayName: coach.props.displayName,
          role: coach.role,
          deactivated: coach.isDeactivated(),
          studentCount: links.filter((link) => link.deactivatedAt === null).length,
        };
      }),
    );
    return {
      coaches: withCounts,
      invites: invites.map((invite) => ({
        id: invite.id,
        email: invite.email,
      })),
    };
  }
}

export class DeactivateCoachUseCase {
  constructor(
    private readonly users: UserRepository,
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: Clock,
  ) {}

  async execute(admin: User, coachId: string) {
    if (!admin.isAdmin()) {
      throw new ForbiddenError("ROLE_FORBIDDEN");
    }
    const coach = await this.users.findById(coachId);
    if (!coach) {
      throw new NotFoundError("COACH_NOT_FOUND");
    }
    if (coach.role !== Role.COACH) {
      throw new ForbiddenError("CANNOT_DELETE_ADMIN");
    }
    if (coach.isDeactivated()) {
      return { id: coach.id, deactivated: true };
    }
    const now = this.clock.now();
    await this.unitOfWork.run(async (ctx) => {
      await ctx.users.update(
        new User({
          ...coach.props,
          deactivatedAt: now,
        }),
      );
      await ctx.memberships.deactivateActiveByCoach(coach.id, now);
    });
    return { id: coach.id, deactivated: true };
  }
}
