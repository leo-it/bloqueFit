import { User } from "../../domain/entities/user";
import { NotificationType } from "../../domain/enums/notification-type";
import { PaymentStatus } from "../../domain/enums/payment-status";
import { ForbiddenError, NotFoundError, ValidationError } from "../../domain/errors/domain-error";
import { CoachStudentRepository } from "../../domain/repositories/coach-student-repository";
import { PaymentRepository } from "../../domain/repositories/payment-repository";
import { UserRepository } from "../../domain/repositories/user-repository";
import { updatePaymentSchema } from "@bloquefit/shared";
import { resolveStudentCoachId } from "../coach-context";
import { assertCoachOwnsStudent } from "../ownership";
import { UnitOfWork } from "../ports/unit-of-work";

export class ListPaymentsUseCase {
  constructor(
    private readonly payments: PaymentRepository,
    private readonly users: UserRepository,
    private readonly memberships: CoachStudentRepository,
  ) {}

  async execute(actor: User, studentId?: string, coachId?: string) {
    if (actor.isStudent()) {
      if (studentId && studentId !== actor.id) {
        throw new ForbiddenError("OWNERSHIP_DENIED");
      }
      const scopeCoachId = await resolveStudentCoachId(actor, coachId, this.memberships);
      return this.payments.listByStudent(actor.id, scopeCoachId ?? undefined);
    }
    if (studentId) {
      await assertCoachOwnsStudent(actor, await this.users.findById(studentId), this.memberships);
      return this.payments.listByStudent(studentId, actor.id);
    }
    return this.payments.listByCoach(actor.id);
  }
}

export class UpdatePaymentUseCase {
  constructor(
    private readonly users: UserRepository,
    private readonly memberships: CoachStudentRepository,
    private readonly payments: PaymentRepository,
    private readonly unitOfWork: UnitOfWork,
  ) {}

  async execute(coach: User, paymentId: string, raw: unknown) {
    const parsed = updatePaymentSchema.safeParse(raw);
    if (!parsed.success) {
      throw new ValidationError("PAYMENT_INVALID");
    }
    const payment = await this.payments.findById(paymentId);
    if (!payment) {
      throw new NotFoundError("PAYMENT_NOT_FOUND");
    }
    if (payment.coachId !== coach.id) {
      throw new ForbiddenError("OWNERSHIP_DENIED");
    }
    const student = await assertCoachOwnsStudent(
      coach,
      await this.users.findById(payment.studentId),
      this.memberships,
    );
    return this.unitOfWork.run(async (ctx) => {
      const updated = await ctx.payments.updateStatus(
        payment.id,
        parsed.data.status as PaymentStatus,
      );
      await ctx.notifications.create({
        userId: student.id,
        type: NotificationType.PAYMENT_ALERT,
        title: "Estado de pago",
        body: `Tu pago de ${updated.period} quedó ${updated.status}.`,
      });
      return updated;
    });
  }
}
