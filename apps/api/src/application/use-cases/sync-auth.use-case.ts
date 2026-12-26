import { User } from "../../domain/entities/user";
import { Role } from "../../domain/enums/role";
import { PaymentStatus } from "../../domain/enums/payment-status";
import { ForbiddenError, UnauthorizedError } from "../../domain/errors/domain-error";
import { BillingPeriod } from "../../domain/value-objects/billing-period";
import { CoachStudentRecord } from "../../domain/repositories/coach-student-repository";
import { MeDto } from "../dto/me.dto";
import { AuthProvider } from "../ports/auth-provider";
import { Clock } from "../ports/clock";
import { UnitOfWork, UnitOfWorkContext } from "../ports/unit-of-work";

const TRIAL_DAYS = 14;

async function attachPendingInvites(
  ctx: UnitOfWorkContext,
  user: User,
  now: Date,
): Promise<User> {
  if (!user.isStudent()) {
    return user;
  }
  const invites = await ctx.invites.listPendingByEmail(user.email);
  if (invites.length === 0) {
    return user;
  }
  const period = BillingPeriod.fromDate(now).value;
  for (const invite of invites) {
    const existing = await ctx.memberships.find(invite.coachId, user.id);
    if (!existing) {
      await ctx.memberships.create(invite.coachId, user.id);
    } else if (existing.deactivatedAt !== null) {
      await ctx.memberships.setDeactivatedAt(invite.coachId, user.id, null);
    }
    await ctx.payments.upsert(user.id, invite.coachId, period, PaymentStatus.PENDING);
    await ctx.invites.consume(invite.id, now);
  }
  if (user.props.trialEndsAt !== null) {
    return ctx.users.update(new User({ ...user.props, trialEndsAt: null }));
  }
  return user;
}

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
    const result = await this.unitOfWork.run(async (ctx) => {
      const existing =
        (await ctx.users.findByExternalId(identity.externalId)) ??
        (await ctx.users.findByEmail(email));
      const pendingInvites = await ctx.invites.listPendingByEmail(email);
      const coachInvite = await ctx.coachInvites.findPendingByEmail(email);
      const isAdmin = this.adminEmails.includes(email);

      if (!existing) {
        if (isAdmin) {
          const created = await ctx.users.create({
            externalId: identity.externalId,
            email,
            displayName: email.split("@")[0] ?? "Admin",
            role: Role.ADMIN,
            trialEndsAt: null,
          });
          return { user: created, links: [] as CoachStudentRecord[] };
        }
        if (coachInvite) {
          const created = await ctx.users.create({
            externalId: identity.externalId,
            email,
            displayName: email.split("@")[0] ?? "Coach",
            role: Role.COACH,
            trialEndsAt: null,
          });
          await ctx.coachInvites.consume(coachInvite.id, now);
          return { user: created, links: [] as CoachStudentRecord[] };
        }
        if (pendingInvites.length > 0) {
          const created = await ctx.users.create({
            externalId: identity.externalId,
            email,
            displayName: email.split("@")[0] ?? "Alumno",
            role: Role.STUDENT,
            trialEndsAt: null,
          });
          const linked = await attachPendingInvites(ctx, created, now);
          return { user: linked, links: await ctx.memberships.listByStudent(linked.id) };
        }
        const trialEndsAt = new Date(now.getTime() + TRIAL_DAYS * 24 * 60 * 60 * 1000);
        const created = await ctx.users.create({
          externalId: identity.externalId,
          email,
          displayName: email.split("@")[0] ?? "Alumno",
          role: Role.STUDENT,
          trialEndsAt,
        });
        return { user: created, links: [] as CoachStudentRecord[] };
      }

      let next = existing;
      if (!existing.props.externalId) {
        next = new User({ ...existing.props, externalId: identity.externalId });
      }
      if (isAdmin && next.role !== Role.ADMIN) {
        next = new User({
          ...next.props,
          role: Role.ADMIN,
          trialEndsAt: null,
        });
      } else if (coachInvite && next.role !== Role.ADMIN) {
        next = new User({
          ...next.props,
          role: Role.COACH,
          trialEndsAt: null,
        });
        await ctx.coachInvites.consume(coachInvite.id, now);
      }
      if (
        next.props.externalId !== existing.props.externalId ||
        next.role !== existing.role ||
        next.props.trialEndsAt !== existing.props.trialEndsAt
      ) {
        next = await ctx.users.update(next);
      }
      next = await attachPendingInvites(ctx, next, now);
      const links = next.isStudent() ? await ctx.memberships.listByStudent(next.id) : [];
      return { user: next, links };
    });
    if (result.user.isDeactivated() && !result.user.isStudent()) {
      throw new ForbiddenError("ACCOUNT_DISABLED");
    }
    return toMeDto(result.user, now, result.links);
  }
}

export function toMeDto(user: User, now: Date, links: CoachStudentRecord[]): MeDto {
  const hasCoachLink = links.length > 0;
  return {
    id: user.id,
    email: user.email,
    displayName: user.props.displayName,
    role: user.role,
    coaches: links
      .filter((link) => link.deactivatedAt === null)
      .map((link) => ({ id: link.coachId, displayName: link.coachName })),
    hasCoachLink,
    trialEndsAt: user.props.trialEndsAt ? user.props.trialEndsAt.toISOString() : null,
    trialExpired: user.isTrialExpired(now, hasCoachLink),
    age: user.props.age,
    heightCm: user.props.heightCm,
    weightKg: user.props.weightKg,
  };
}
