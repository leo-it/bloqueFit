import { User } from "../domain/entities/user";
import { ForbiddenError, NotFoundError } from "../domain/errors/domain-error";
import { CoachStudentRepository } from "../domain/repositories/coach-student-repository";

export async function assertCoachOwnsStudent(
  coach: User,
  student: User | null,
  memberships: CoachStudentRepository,
): Promise<User> {
  if (!coach.isCoach()) {
    throw new ForbiddenError("ROLE_FORBIDDEN");
  }
  if (!student || !student.isStudent()) {
    throw new NotFoundError("STUDENT_NOT_FOUND");
  }
  const link = await memberships.find(coach.id, student.id);
  if (!link) {
    throw new ForbiddenError("OWNERSHIP_DENIED");
  }
  return student;
}

export function assertStudentSelf(actor: User, studentId: string): void {
  if (!actor.isStudent() || actor.id !== studentId) {
    throw new ForbiddenError("OWNERSHIP_DENIED");
  }
}

export async function assertCanReadStudent(
  actor: User,
  student: User | null,
  memberships: CoachStudentRepository,
): Promise<User> {
  if (!student || !student.isStudent()) {
    throw new NotFoundError("STUDENT_NOT_FOUND");
  }
  if (actor.isStudent() && actor.id === student.id) {
    return student;
  }
  if (actor.isCoach()) {
    const link = await memberships.find(actor.id, student.id);
    if (link) {
      return student;
    }
  }
  throw new ForbiddenError("OWNERSHIP_DENIED");
}

export function assertActiveStudentAccess(
  actor: User,
  now: Date,
  hasCoachLink: boolean,
): void {
  if (!actor.isStudent()) {
    throw new ForbiddenError("ROLE_FORBIDDEN");
  }
  if (actor.isTrialExpired(now, hasCoachLink)) {
    throw new ForbiddenError("TRIAL_EXPIRED");
  }
}
