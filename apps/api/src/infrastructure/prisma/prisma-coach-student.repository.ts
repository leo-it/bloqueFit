import { PrismaClient } from "@prisma/client";
import {
  CoachStudentRecord,
  CoachStudentRepository,
} from "../../domain/repositories/coach-student-repository";

const includeNames = {
  coach: { select: { displayName: true } },
  student: { select: { displayName: true } },
} as const;

function mapLink(row: {
  id: string;
  coachId: string;
  studentId: string;
  deactivatedAt: Date | null;
  createdAt: Date;
  coach: { displayName: string };
  student: { displayName: string };
}): CoachStudentRecord {
  return {
    id: row.id,
    coachId: row.coachId,
    studentId: row.studentId,
    deactivatedAt: row.deactivatedAt,
    createdAt: row.createdAt,
    coachName: row.coach.displayName,
    studentName: row.student.displayName,
  };
}

export class PrismaCoachStudentRepository implements CoachStudentRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async find(coachId: string, studentId: string): Promise<CoachStudentRecord | null> {
    const row = await this.prisma.coachStudent.findUnique({
      where: { coachId_studentId: { coachId, studentId } },
      include: includeNames,
    });
    return row ? mapLink(row) : null;
  }

  async listByStudent(studentId: string): Promise<CoachStudentRecord[]> {
    const rows = await this.prisma.coachStudent.findMany({
      where: { studentId },
      include: includeNames,
      orderBy: { createdAt: "asc" },
    });
    return rows.map(mapLink);
  }

  async listByCoach(coachId: string): Promise<CoachStudentRecord[]> {
    const rows = await this.prisma.coachStudent.findMany({
      where: { coachId },
      include: includeNames,
      orderBy: { student: { displayName: "asc" } },
    });
    return rows.map(mapLink);
  }

  async deactivateActiveByCoach(coachId: string, deactivatedAt: Date): Promise<void> {
    await this.prisma.coachStudent.updateMany({
      where: { coachId, deactivatedAt: null },
      data: { deactivatedAt },
    });
  }

  async create(coachId: string, studentId: string): Promise<CoachStudentRecord> {
    const row = await this.prisma.coachStudent.create({
      data: { coachId, studentId },
      include: includeNames,
    });
    return mapLink(row);
  }

  async setDeactivatedAt(
    coachId: string,
    studentId: string,
    deactivatedAt: Date | null,
  ): Promise<CoachStudentRecord> {
    const row = await this.prisma.coachStudent.update({
      where: { coachId_studentId: { coachId, studentId } },
      data: { deactivatedAt },
      include: includeNames,
    });
    return mapLink(row);
  }
}
