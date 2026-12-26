import { PrismaClient } from "@prisma/client";
import { PaymentStatus } from "../../domain/enums/payment-status";
import { PaymentRecord, PaymentRepository } from "../../domain/repositories/payment-repository";
import { toDomainPaymentStatus } from "./mappers";

function mapPayment(row: {
  id: string;
  studentId: string;
  coachId: string;
  period: string;
  status: Parameters<typeof toDomainPaymentStatus>[0];
  student?: { displayName: string };
}): PaymentRecord {
  return {
    id: row.id,
    studentId: row.studentId,
    coachId: row.coachId,
    period: row.period,
    status: toDomainPaymentStatus(row.status),
    studentName: row.student?.displayName,
  };
}

export class PrismaPaymentRepository implements PaymentRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<PaymentRecord | null> {
    const row = await this.prisma.payment.findUnique({
      where: { id },
      include: { student: true },
    });
    return row ? mapPayment(row) : null;
  }

  async listByStudent(studentId: string, coachId?: string): Promise<PaymentRecord[]> {
    const rows = await this.prisma.payment.findMany({
      where: coachId ? { studentId, coachId } : { studentId },
      orderBy: { period: "desc" },
    });
    return rows.map((row) => mapPayment(row));
  }

  async listByCoach(coachId: string): Promise<PaymentRecord[]> {
    const rows = await this.prisma.payment.findMany({
      where: { coachId },
      include: { student: true },
      orderBy: { period: "desc" },
    });
    return rows.map((row) => mapPayment(row));
  }

  async upsert(
    studentId: string,
    coachId: string,
    period: string,
    status: PaymentStatus,
  ): Promise<PaymentRecord> {
    const row = await this.prisma.payment.upsert({
      where: { studentId_coachId_period: { studentId, coachId, period } },
      update: {},
      create: { studentId, coachId, period, status },
    });
    return mapPayment(row);
  }

  async updateStatus(id: string, status: PaymentStatus): Promise<PaymentRecord> {
    const row = await this.prisma.payment.update({
      where: { id },
      data: { status },
    });
    return mapPayment(row);
  }
}
