import { PrismaClient } from "@prisma/client";
import {
  StudentInviteRecord,
  StudentInviteRepository,
} from "../../domain/repositories/student-invite-repository";

function mapInvite(row: {
  id: string;
  email: string;
  coachId: string;
  consumedAt: Date | null;
}): StudentInviteRecord {
  return { id: row.id, email: row.email, coachId: row.coachId, consumedAt: row.consumedAt };
}

export class PrismaStudentInviteRepository implements StudentInviteRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findPendingByEmail(email: string): Promise<StudentInviteRecord | null> {
    const row = await this.prisma.studentInvite.findFirst({
      where: { email, consumedAt: null },
      orderBy: { createdAt: "desc" },
    });
    return row ? mapInvite(row) : null;
  }

  async findPendingByEmailAndCoach(
    email: string,
    coachId: string,
  ): Promise<StudentInviteRecord | null> {
    const row = await this.prisma.studentInvite.findFirst({
      where: { email, coachId, consumedAt: null },
    });
    return row ? mapInvite(row) : null;
  }

  async listPendingByEmail(email: string): Promise<StudentInviteRecord[]> {
    const rows = await this.prisma.studentInvite.findMany({
      where: { email, consumedAt: null },
      orderBy: { createdAt: "asc" },
    });
    return rows.map(mapInvite);
  }

  async create(email: string, coachId: string): Promise<StudentInviteRecord> {
    const row = await this.prisma.studentInvite.create({
      data: { email, coachId },
    });
    return mapInvite(row);
  }

  async consume(id: string, consumedAt: Date): Promise<void> {
    await this.prisma.studentInvite.update({
      where: { id },
      data: { consumedAt },
    });
  }
}
