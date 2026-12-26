import {
  changePasswordSchema,
  devCredentialsSchema,
  devRegisterSchema,
  resetPasswordSchema,
} from "@bloquefit/shared";
import { User } from "../../domain/entities/user";
import { Role } from "../../domain/enums/role";
import { PaymentStatus } from "../../domain/enums/payment-status";
import { ForbiddenError, UnauthorizedError, ValidationError } from "../../domain/errors/domain-error";
import { UserRepository } from "../../domain/repositories/user-repository";
import { BillingPeriod } from "../../domain/value-objects/billing-period";
import { hashPassword, verifyPassword } from "../password";
import { Clock } from "../ports/clock";
import { UnitOfWork } from "../ports/unit-of-work";

const TRIAL_DAYS = 14;

export class DevLoginUseCase {
  constructor(private readonly users: UserRepository) {}

  async execute(raw: unknown): Promise<{ token: string }> {
    const parsed = devCredentialsSchema.safeParse(raw);
    if (!parsed.success) {
      throw new ValidationError("CREDENTIALS_INVALID");
    }
    const email = parsed.data.email.trim().toLowerCase();
    const user = await this.users.findByEmail(email);
    const hash = await this.users.getPasswordHash(email);
    if (!user || !hash || !(await verifyPassword(parsed.data.password, hash))) {
      throw new UnauthorizedError("INVALID_CREDENTIALS");
    }
    if (user.isDeactivated() && !user.isStudent()) {
      throw new ForbiddenError("ACCOUNT_DISABLED");
    }
    return { token: `dev:${email}` };
  }
}

export class DevRegisterUseCase {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: Clock,
    private readonly adminEmails: string[],
  ) {}

  async execute(raw: unknown): Promise<{ token: string }> {
    const parsed = devRegisterSchema.safeParse(raw);
    if (!parsed.success) {
      throw new ValidationError("CREDENTIALS_INVALID");
    }
    const email = parsed.data.email.trim().toLowerCase();
    const passwordHash = await hashPassword(parsed.data.password);
    const now = this.clock.now();
    await this.unitOfWork.run(async (ctx) => {
      const existing = await ctx.users.findByEmail(email);
      if (existing) {
        if (existing.isDeactivated() && !existing.isStudent()) {
          throw new ForbiddenError("ACCOUNT_DISABLED");
        }
        await ctx.users.setPasswordHash(existing.id, passwordHash);
        if (!existing.props.externalId) {
          await ctx.users.update(
            new User({
              ...existing.props,
              externalId: `dev-${email}`,
            }),
          );
        }
        return;
      }
      const isAdmin = this.adminEmails.includes(email);
      const coachInvite = await ctx.coachInvites.findPendingByEmail(email);
      const studentInvites = await ctx.invites.listPendingByEmail(email);
      if (isAdmin) {
        await ctx.users.create({
          externalId: `dev-${email}`,
          email,
          displayName: email.split("@")[0] ?? "Admin",
          role: Role.ADMIN,
          trialEndsAt: null,
          passwordHash,
        });
        return;
      }
      if (coachInvite) {
        await ctx.users.create({
          externalId: `dev-${email}`,
          email,
          displayName: email.split("@")[0] ?? "Coach",
          role: Role.COACH,
          trialEndsAt: null,
          passwordHash,
        });
        await ctx.coachInvites.consume(coachInvite.id, now);
        return;
      }
      if (studentInvites.length > 0) {
        const student = await ctx.users.create({
          externalId: `dev-${email}`,
          email,
          displayName: email.split("@")[0] ?? "Alumno",
          role: Role.STUDENT,
          trialEndsAt: null,
          passwordHash,
        });
        const period = BillingPeriod.fromDate(now).value;
        for (const invite of studentInvites) {
          await ctx.memberships.create(invite.coachId, student.id);
          await ctx.payments.upsert(student.id, invite.coachId, period, PaymentStatus.PENDING);
          await ctx.invites.consume(invite.id, now);
        }
        return;
      }
      await ctx.users.create({
        externalId: `dev-${email}`,
        email,
        displayName: email.split("@")[0] ?? "Usuario",
        role: Role.STUDENT,
        trialEndsAt: new Date(now.getTime() + TRIAL_DAYS * 24 * 60 * 60 * 1000),
        passwordHash,
      });
    });
    return { token: `dev:${email}` };
  }
}

export class DevChangePasswordUseCase {
  constructor(private readonly users: UserRepository) {}

  async execute(actor: User, raw: unknown): Promise<{ ok: true }> {
    const parsed = changePasswordSchema.safeParse(raw);
    if (!parsed.success) {
      throw new ValidationError("PASSWORD_INVALID");
    }
    const hash = await this.users.getPasswordHash(actor.email);
    if (!hash || !(await verifyPassword(parsed.data.currentPassword, hash))) {
      throw new UnauthorizedError("INVALID_CREDENTIALS");
    }
    await this.users.setPasswordHash(actor.id, await hashPassword(parsed.data.newPassword));
    return { ok: true };
  }
}

export class DevResetPasswordUseCase {
  constructor(private readonly users: UserRepository) {}

  async execute(raw: unknown): Promise<{ ok: true }> {
    const parsed = resetPasswordSchema.safeParse(raw);
    if (!parsed.success) {
      throw new ValidationError("PASSWORD_INVALID");
    }
    const email = parsed.data.email.trim().toLowerCase();
    const user = await this.users.findByEmail(email);
    if (!user) {
      throw new UnauthorizedError("INVALID_CREDENTIALS");
    }
    if (user.isDeactivated() && !user.isStudent()) {
      throw new ForbiddenError("ACCOUNT_DISABLED");
    }
    await this.users.setPasswordHash(user.id, await hashPassword(parsed.data.password));
    return { ok: true };
  }
}
