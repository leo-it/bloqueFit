import { User } from "../../domain/entities/user";
import { Role } from "../../domain/enums/role";
import { ForbiddenError, UnauthorizedError } from "../../domain/errors/domain-error";
import { MeDto } from "../dto/me.dto";
import { AuthProvider } from "../ports/auth-provider";
import { Clock } from "../ports/clock";
import { UnitOfWork } from "../ports/unit-of-work";

const TRIAL_DAYS = 14;

export class SyncAuthUseCase {
  constructor(
    private readonly authProvider: AuthProvider,
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: Clock,
    private readonly adminEmails: string[],
  ) {}

  async execute(token: string): Promise<MeDto> {
    const identity = await this.authProvider.verifyToken(token);
    const email = identity.email.trim().toLowerCase();
    if (!email) {
      throw new UnauthorizedError("EMAIL_REQUIRED");
    }
    const now = this.clock.now();
    const user = await this.unitOfWork.run(async (ctx) => {
      const existing =
        (await ctx.users.findByExternalId(identity.externalId)) ??
        (await ctx.users.findByEmail(email));
      const invite = await ctx.invites.findPendingByEmail(email);
      const coachInvite = await ctx.coachInvites.findPendingByEmail(email);
      const isAdmin = this.adminEmails.includes(email);

      if (!existing) {
        if (isAdmin) {
          return ctx.users.create({
            externalId: identity.externalId,
            email,
            displayName: email.split("@")[0] ?? "Admin",
            role: Role.ADMIN,
            coachId: null,
            trialEndsAt: null,
          });
        }
        if (coachInvite) {
          const created = await ctx.users.create({
            externalId: identity.externalId,
            email,
            displayName: email.split("@")[0] ?? "Coach",
            role: Role.COACH,
            coachId: null,
            trialEndsAt: null,
          });
          await ctx.coachInvites.consume(coachInvite.id, now);
          return created;
        }
        if (invite) {
          const created = await ctx.users.create({
            externalId: identity.externalId,
            email,
            displayName: email.split("@")[0] ?? "Alumno",
            role: Role.STUDENT,
            coachId: invite.coachId,
            trialEndsAt: null,
          });
          await ctx.invites.consume(invite.id, now);
          return created;
        }
        const trialEndsAt = new Date(now.getTime() + TRIAL_DAYS * 24 * 60 * 60 * 1000);
        return ctx.users.create({
          externalId: identity.externalId,
          email,
          displayName: email.split("@")[0] ?? "Alumno",
          role: Role.STUDENT,
          coachId: null,
          trialEndsAt,
        });
      }

      let next = existing;
      if (!existing.props.externalId) {
        next = new User({ ...existing.props, externalId: identity.externalId });
      }
      if (isAdmin && next.role !== Role.ADMIN) {
        next = new User({
          ...next.props,
          role: Role.ADMIN,
          coachId: null,
          trialEndsAt: null,
        });
      } else if (coachInvite && next.role !== Role.ADMIN) {
        next = new User({
          ...next.props,
          role: Role.COACH,
          coachId: null,
          trialEndsAt: null,
        });
        await ctx.coachInvites.consume(coachInvite.id, now);
      }
      if (invite && next.isStudent()) {
        if (next.coachId === null) {
          next = new User({
            ...next.props,
            coachId: invite.coachId,
            trialEndsAt: null,
          });
        }
        await ctx.invites.consume(invite.id, now);
      }
      if (
        next.props.externalId !== existing.props.externalId ||
        next.role !== existing.role ||
        next.coachId !== existing.coachId ||
        next.props.trialEndsAt !== existing.props.trialEndsAt
      ) {
        return ctx.users.update(next);
      }
      return next;
    });
    if (user.isDeactivated()) {
      throw new ForbiddenError("ACCOUNT_DISABLED");
    }
    return toMeDto(user, now);
  }
}

export function toMeDto(user: User, now: Date): MeDto {
  return {
    id: user.id,
    email: user.email,
    displayName: user.props.displayName,
    role: user.role,
    coachId: user.coachId,
    trialEndsAt: user.props.trialEndsAt ? user.props.trialEndsAt.toISOString() : null,
    trialExpired: user.isTrialExpired(now),
    age: user.props.age,
    heightCm: user.props.heightCm,
    weightKg: user.props.weightKg,
  };
}
