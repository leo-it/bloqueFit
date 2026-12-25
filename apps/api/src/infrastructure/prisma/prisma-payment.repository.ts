import { PrismaClient } from "@prisma/client";
import { PaymentStatus } from "../../domain/enums/payment-status";
import { PaymentRecord, PaymentRepository } from "../../domain/repositories/payment-repository";
import { toDomainPaymentStatus } from "./mappers";

export class PrismaPaymentRepository implements PaymentRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<PaymentRecord | null> {
    const row = await this.prisma.payment.findUnique({
      where: { id },
      include: { student: true },
    });
    return row
      ? {
          id: row.id,
          studentId: row.studentId,
          period: row.period,
          status: toDomainPaymentStatus(row.status),
          studentName: row.student.displayName,
        }
      : null;
  }

  async listByStudent(studentId: string): Promise<PaymentRecord[]> {
    const rows = await this.prisma.payment.findMany({
      where: { studentId },
      orderBy: { period: "desc" },
    });
    return rows.map((row) => ({
      id: row.id,
      studentId: row.studentId,
      period: row.period,
      status: toDomainPaymentStatus(row.status),
    }));
  }

  async listByCoach(coachId: string): Promise<PaymentRecord[]> {
    const rows = await this.prisma.payment.findMany({
      where: { student: { coachId } },
      include: { student: true },
      orderBy: { period: "desc" },
    });
    return rows.map((row) => ({
      id: row.id,
      studentId: row.studentId,
      period: row.period,
      status: toDomainPaymentStatus(row.status),
      studentName: row.student.displayName,
    }));
  }

  async upsert(studentId: string, period: string, status: PaymentStatus): Promise<PaymentRecord> {
    const row = await this.prisma.payment.upsert({
      where: { studentId_period: { studentId, period } },
      update: {},
      create: { studentId, period, status },
    });
    return {
      id: row.id,
      studentId: row.studentId,
      period: row.period,
      status: toDomainPaymentStatus(row.status),
    };
  }

  async updateStatus(id: string, status: PaymentStatus): Promise<PaymentRecord> {
    const row = await this.prisma.payment.update({
      where: { id },
      data: { status },
    });
    return {
      id: row.id,
      studentId: row.studentId,
      period: row.period,
      status: toDomainPaymentStatus(row.status),
    };
  }
}
