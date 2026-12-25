import { User } from "../../domain/entities/user";
import { NotificationType } from "../../domain/enums/notification-type";
import { PaymentStatus } from "../../domain/enums/payment-status";
import { ForbiddenError, NotFoundError, ValidationError } from "../../domain/errors/domain-error";
import { PaymentRepository } from "../../domain/repositories/payment-repository";
import { UserRepository } from "../../domain/repositories/user-repository";
import { updatePaymentSchema } from "@bloquefit/shared";
import { assertCoachOwnsStudent } from "../ownership";
import { UnitOfWork } from "../ports/unit-of-work";

export class ListPaymentsUseCase {
  constructor(
    private readonly payments: PaymentRepository,
    private readonly users: UserRepository,
  ) {}

  async execute(actor: User, studentId?: string) {
    if (actor.isStudent()) {
      if (studentId && studentId !== actor.id) {
        throw new ForbiddenError("OWNERSHIP_DENIED");
      }
      return this.payments.listByStudent(actor.id);
    }
    if (studentId) {
      assertCoachOwnsStudent(actor, await this.users.findById(studentId));
      return this.payments.listByStudent(studentId);
    }
    return this.payments.listByCoach(actor.id);
  }
}

export class UpdatePaymentUseCase {
  constructor(
    private readonly users: UserRepository,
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
    const student = assertCoachOwnsStudent(coach, await this.users.findById(payment.studentId));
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
