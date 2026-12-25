import { devCredentialsSchema, devRegisterSchema } from "@bloquefit/shared";
import { User } from "../../domain/entities/user";
import { Role } from "../../domain/enums/role";
import { ForbiddenError, UnauthorizedError, ValidationError } from "../../domain/errors/domain-error";
import { UserRepository } from "../../domain/repositories/user-repository";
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
    if (user.isDeactivated()) {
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
        if (existing.isDeactivated()) {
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
      const studentInvite = await ctx.invites.findPendingByEmail(email);
      if (isAdmin) {
        await ctx.users.create({
          externalId: `dev-${email}`,
          email,
          displayName: email.split("@")[0] ?? "Admin",
          role: Role.ADMIN,
          coachId: null,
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
          coachId: null,
          trialEndsAt: null,
          passwordHash,
        });
        await ctx.coachInvites.consume(coachInvite.id, now);
        return;
      }
      if (studentInvite) {
        await ctx.users.create({
          externalId: `dev-${email}`,
          email,
          displayName: email.split("@")[0] ?? "Alumno",
          role: Role.STUDENT,
          coachId: studentInvite.coachId,
          trialEndsAt: null,
          passwordHash,
        });
        await ctx.invites.consume(studentInvite.id, now);
        return;
      }
      await ctx.users.create({
        externalId: `dev-${email}`,
        email,
        displayName: email.split("@")[0] ?? "Usuario",
        role: Role.STUDENT,
        coachId: null,
        trialEndsAt: new Date(now.getTime() + TRIAL_DAYS * 24 * 60 * 60 * 1000),
        passwordHash,
      });
    });
    return { token: `dev:${email}` };
  }
}
