import { PaymentStatus } from "../enums/payment-status";

export type PaymentRecord = {
  id: string;
  studentId: string;
  coachId: string;
  period: string;
  status: PaymentStatus;
  studentName?: string;
};

export interface PaymentRepository {
  findById(id: string): Promise<PaymentRecord | null>;
  listByStudent(studentId: string, coachId?: string): Promise<PaymentRecord[]>;
  listByCoach(coachId: string): Promise<PaymentRecord[]>;
  upsert(
    studentId: string,
    coachId: string,
    period: string,
    status: PaymentStatus,
  ): Promise<PaymentRecord>;
  updateStatus(id: string, status: PaymentStatus): Promise<PaymentRecord>;
}
