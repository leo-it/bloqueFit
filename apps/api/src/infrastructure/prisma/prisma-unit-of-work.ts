import { PrismaClient } from "@prisma/client";
import { UnitOfWork, UnitOfWorkContext } from "../../application/ports/unit-of-work";
import { PrismaCoachInviteRepository } from "./prisma-coach-invite.repository";
import { PrismaCoachStudentRepository } from "./prisma-coach-student.repository";
import { PrismaStudentInviteRepository } from "./prisma-invite.repository";
import { PrismaExerciseLogRepository } from "./prisma-log.repository";
import { PrismaNotificationRepository } from "./prisma-notification.repository";
import { PrismaPaymentRepository } from "./prisma-payment.repository";
import { PrismaRoutineRepository } from "./prisma-routine.repository";
import { PrismaUserRepository } from "./prisma-user.repository";

export class PrismaUnitOfWork implements UnitOfWork {
  constructor(private readonly prisma: PrismaClient) {}

  async run<T>(work: (ctx: UnitOfWorkContext) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(async (tx) => {
      const client = tx as unknown as PrismaClient;
      return work({
        users: new PrismaUserRepository(client),
        invites: new PrismaStudentInviteRepository(client),
        coachInvites: new PrismaCoachInviteRepository(client),
        memberships: new PrismaCoachStudentRepository(client),
        routines: new PrismaRoutineRepository(client),
        logs: new PrismaExerciseLogRepository(client),
        payments: new PrismaPaymentRepository(client),
        notifications: new PrismaNotificationRepository(client),
      });
    });
  }
}
