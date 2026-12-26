import { User } from "../../domain/entities/user";
import { Role } from "../../domain/enums/role";
import { PaymentStatus } from "../../domain/enums/payment-status";
import { ConflictError, ForbiddenError } from "../../domain/errors/domain-error";
import { createStudentSchema } from "@bloquefit/shared";
import { BillingPeriod } from "../../domain/value-objects/billing-period";
import { ValidationError } from "../../domain/errors/domain-error";
import { Clock } from "../ports/clock";
import { UnitOfWork } from "../ports/unit-of-work";

export class CreateStudentUseCase {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: Clock,
  ) {}

  async execute(
    coach: User,
    input: { email: string; displayName: string },
  ): Promise<{ id: string; email: string; displayName: string; coachId: string }> {
    if (!coach.isCoach()) {
      throw new ForbiddenError("ROLE_FORBIDDEN");
    }
    const parsed = createStudentSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError("STUDENT_INVALID");
    }
    const email = parsed.data.email.trim().toLowerCase();
    input = parsed.data;
    const now = this.clock.now();
    return this.unitOfWork.run(async (ctx) => {
      const existing = await ctx.users.findByEmail(email);
      if (existing?.isCoach()) {
        throw new ConflictError("EMAIL_IS_COACH");
      }
      const pending = await ctx.invites.findPendingByEmailAndCoach(email, coach.id);
      if (!pending) {
        await ctx.invites.create(email, coach.id);
      }
      const student = existing
        ? await ctx.users.update(
            new User({
              ...existing.props,
              displayName: existing.props.displayName || input.displayName,
              role: Role.STUDENT,
              trialEndsAt: null,
            }),
          )
        : await ctx.users.create({
            externalId: null,
            email,
            displayName: input.displayName,
            role: Role.STUDENT,
            trialEndsAt: null,
          });
      const membership = await ctx.memberships.find(coach.id, student.id);
      if (!membership) {
        await ctx.memberships.create(coach.id, student.id);
      } else if (membership.deactivatedAt !== null) {
        await ctx.memberships.setDeactivatedAt(coach.id, student.id, null);
      }
      const period = BillingPeriod.fromDate(now).value;
      await ctx.payments.upsert(student.id, coach.id, period, PaymentStatus.PENDING);
      const invite = pending ?? (await ctx.invites.findPendingByEmailAndCoach(email, coach.id));
      if (invite) {
        await ctx.invites.consume(invite.id, now);
      }
      return {
        id: student.id,
        email: student.email,
        displayName: student.props.displayName,
        coachId: coach.id,
      };
    });
  }
}
