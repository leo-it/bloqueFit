import { User } from "../../domain/entities/user";
import { ForbiddenError } from "../../domain/errors/domain-error";
import { CoachStudentRepository } from "../../domain/repositories/coach-student-repository";
import { PaymentRepository } from "../../domain/repositories/payment-repository";
import { UserRepository } from "../../domain/repositories/user-repository";
import { BillingPeriod } from "../../domain/value-objects/billing-period";
import { Clock } from "../ports/clock";

export class ListStudentsUseCase {
  constructor(
    private readonly users: UserRepository,
    private readonly memberships: CoachStudentRepository,
    private readonly payments: PaymentRepository,
    private readonly clock: Clock,
  ) {}

  async execute(coach: User) {
    if (!coach.isCoach()) {
      throw new ForbiddenError("ROLE_FORBIDDEN");
    }
    const links = await this.memberships.listByCoach(coach.id);
    const period = BillingPeriod.fromDate(this.clock.now()).value;
    const result = [];
    for (const link of links) {
      const student = await this.users.findById(link.studentId);
      if (!student) {
        continue;
      }
      const payments = await this.payments.listByStudent(student.id, coach.id);
      const current = payments.find((item) => item.period === period);
      result.push({
        id: student.id,
        email: student.email,
        displayName: student.props.displayName,
        paymentStatus: current?.status ?? "PENDING",
        paymentId: current?.id ?? null,
        period,
        deactivated: link.deactivatedAt !== null,
        age: student.props.age,
        heightCm: student.props.heightCm,
        weightKg: student.props.weightKg,
      });
    }
    return result;
  }
}
