import { User } from "../domain/entities/user";
import { ForbiddenError, NotFoundError } from "../domain/errors/domain-error";

export function assertCoachOwnsStudent(coach: User, student: User | null): User {
  if (!coach.isCoach()) {
    throw new ForbiddenError("ROLE_FORBIDDEN");
  }
  if (!student || !student.isStudent()) {
    throw new NotFoundError("STUDENT_NOT_FOUND");
  }
  if (student.coachId !== coach.id) {
    throw new ForbiddenError("OWNERSHIP_DENIED");
  }
  return student;
}

export function assertStudentSelf(actor: User, studentId: string): void {
  if (!actor.isStudent() || actor.id !== studentId) {
    throw new ForbiddenError("OWNERSHIP_DENIED");
  }
}

export function assertCanReadStudent(actor: User, student: User | null): User {
  if (!student || !student.isStudent()) {
    throw new NotFoundError("STUDENT_NOT_FOUND");
  }
  if (actor.isStudent() && actor.id === student.id) {
    return student;
  }
  if (actor.isCoach() && student.coachId === actor.id) {
    return student;
  }
  throw new ForbiddenError("OWNERSHIP_DENIED");
}

export function assertActiveStudentAccess(actor: User, now: Date): void {
  if (!actor.isStudent()) {
    throw new ForbiddenError("ROLE_FORBIDDEN");
  }
  if (actor.isTrialExpired(now)) {
    throw new ForbiddenError("TRIAL_EXPIRED");
  }
}
