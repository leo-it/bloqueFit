import { devCredentialsSchema } from "@bloquefit/shared";
import { Role } from "../../domain/enums/role";
import { ForbiddenError, UnauthorizedError, ValidationError } from "../../domain/errors/domain-error";
import { UserRepository } from "../../domain/repositories/user-repository";
import { User } from "../../domain/entities/user";
import { hashPassword, verifyPassword } from "../password";
import { Clock } from "../ports/clock";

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
    private readonly users: UserRepository,
    private readonly clock: Clock,
    private readonly coachEmails: string[],
  ) {}

  async execute(raw: unknown): Promise<{ token: string }> {
    const parsed = devCredentialsSchema.safeParse(raw);
    if (!parsed.success) {
      throw new ValidationError("CREDENTIALS_INVALID");
    }
    const email = parsed.data.email.trim().toLowerCase();
    const existing = await this.users.findByEmail(email);
    const passwordHash = await hashPassword(parsed.data.password);
    if (existing) {
      if (existing.isDeactivated()) {
        throw new ForbiddenError("ACCOUNT_DISABLED");
      }
      await this.users.setPasswordHash(existing.id, passwordHash);
      if (!existing.props.externalId) {
        await this.users.update(
          new User({
            ...existing.props,
            externalId: `dev-${email}`,
          }),
        );
      }
      return { token: `dev:${email}` };
    }
    const now = this.clock.now();
    const isCoach = this.coachEmails.includes(email);
    await this.users.create({
      externalId: `dev-${email}`,
      email,
      displayName: email.split("@")[0] ?? "Usuario",
      role: isCoach ? Role.COACH : Role.STUDENT,
      coachId: null,
      trialEndsAt: isCoach ? null : new Date(now.getTime() + TRIAL_DAYS * 24 * 60 * 60 * 1000),
      passwordHash,
    });
    return { token: `dev:${email}` };
  }
}
