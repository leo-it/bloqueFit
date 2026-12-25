import { inviteCoachSchema } from "@bloquefit/shared";
import { User } from "../../domain/entities/user";
import { ConflictError, ForbiddenError, ValidationError } from "../../domain/errors/domain-error";
import { CoachInviteRepository } from "../../domain/repositories/coach-invite-repository";
import { UserRepository } from "../../domain/repositories/user-repository";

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
  ) {}

  async execute(admin: User) {
    if (!admin.isAdmin()) {
      throw new ForbiddenError("ROLE_FORBIDDEN");
    }
    const [coaches, invites] = await Promise.all([this.users.listCoaches(), this.invites.listPending()]);
    return {
      coaches: coaches.map((coach) => ({
        id: coach.id,
        email: coach.email,
        displayName: coach.props.displayName,
        role: coach.role,
        deactivated: coach.isDeactivated(),
      })),
      invites: invites.map((invite) => ({
        id: invite.id,
        email: invite.email,
      })),
    };
  }
}
