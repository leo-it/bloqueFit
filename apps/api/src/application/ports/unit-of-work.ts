import { ExerciseLogRepository } from "../../domain/repositories/exercise-log-repository";
import { NotificationRepository } from "../../domain/repositories/notification-repository";
import { PaymentRepository } from "../../domain/repositories/payment-repository";
import { RoutineRepository } from "../../domain/repositories/routine-repository";
import { CoachInviteRepository } from "../../domain/repositories/coach-invite-repository";
import { CoachStudentRepository } from "../../domain/repositories/coach-student-repository";
import { StudentInviteRepository } from "../../domain/repositories/student-invite-repository";
import { UserRepository } from "../../domain/repositories/user-repository";

export type UnitOfWorkContext = {
  users: UserRepository;
  invites: StudentInviteRepository;
  coachInvites: CoachInviteRepository;
  memberships: CoachStudentRepository;
  routines: RoutineRepository;
  logs: ExerciseLogRepository;
  payments: PaymentRepository;
  notifications: NotificationRepository;
};

export interface UnitOfWork {
  run<T>(work: (ctx: UnitOfWorkContext) => Promise<T>): Promise<T>;
}

export const UNIT_OF_WORK = Symbol("UNIT_OF_WORK");
export const USER_REPOSITORY = Symbol("USER_REPOSITORY");
export const INVITE_REPOSITORY = Symbol("INVITE_REPOSITORY");
export const COACH_INVITE_REPOSITORY = Symbol("COACH_INVITE_REPOSITORY");
export const COACH_STUDENT_REPOSITORY = Symbol("COACH_STUDENT_REPOSITORY");
export const ROUTINE_REPOSITORY = Symbol("ROUTINE_REPOSITORY");
export const LOG_REPOSITORY = Symbol("LOG_REPOSITORY");
export const PAYMENT_REPOSITORY = Symbol("PAYMENT_REPOSITORY");
export const NOTIFICATION_REPOSITORY = Symbol("NOTIFICATION_REPOSITORY");
