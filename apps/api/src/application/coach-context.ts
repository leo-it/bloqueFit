import { User } from "../domain/entities/user";
import { ForbiddenError, NotFoundError } from "../domain/errors/domain-error";
import { CoachStudentRepository } from "../domain/repositories/coach-student-repository";

export async function studentHasCoachLink(
  memberships: CoachStudentRepository,
  studentId: string,
): Promise<boolean> {
  const links = await memberships.listByStudent(studentId);
  return links.length > 0;
}

export async function resolveStudentCoachId(
  student: User,
  requestedCoachId: string | undefined,
  memberships: CoachStudentRepository,
): Promise<string | null> {
  const links = await memberships.listByStudent(student.id);
  const active = links.filter((link) => link.deactivatedAt === null);
  if (active.length === 0) {
    return null;
  }
  if (requestedCoachId) {
    const match = active.find((link) => link.coachId === requestedCoachId);
    if (!match) {
      throw new ForbiddenError("OWNERSHIP_DENIED");
    }
    return match.coachId;
  }
  return active[0]?.coachId ?? null;
}

export async function assertActiveCoachLink(
  memberships: CoachStudentRepository,
  coachId: string,
  studentId: string,
): Promise<void> {
  const link = await memberships.find(coachId, studentId);
  if (!link) {
    throw new NotFoundError("STUDENT_NOT_FOUND");
  }
  if (link.deactivatedAt !== null) {
    throw new ForbiddenError("COACH_ACCESS_DISABLED");
  }
}
