import { PrismaClient } from "@prisma/client";
import {
  StudentInviteRecord,
  StudentInviteRepository,
} from "../../domain/repositories/student-invite-repository";

export class PrismaStudentInviteRepository implements StudentInviteRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findPendingByEmail(email: string): Promise<StudentInviteRecord | null> {
    const row = await this.prisma.studentInvite.findFirst({
      where: { email, consumedAt: null },
      orderBy: { createdAt: "desc" },
    });
    return row
      ? { id: row.id, email: row.email, coachId: row.coachId, consumedAt: row.consumedAt }
      : null;
  }

  async create(email: string, coachId: string): Promise<StudentInviteRecord> {
    const row = await this.prisma.studentInvite.create({
      data: { email, coachId },
    });
    return { id: row.id, email: row.email, coachId: row.coachId, consumedAt: row.consumedAt };
  }

  async consume(id: string, consumedAt: Date): Promise<void> {
    await this.prisma.studentInvite.update({
      where: { id },
      data: { consumedAt },
    });
  }
}
