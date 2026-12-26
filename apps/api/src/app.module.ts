import { Module } from "@nestjs/common";
import { APP_FILTER, APP_GUARD } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { CLOCK } from "./application/ports/clock";
import { AUTH_PROVIDER } from "./application/ports/auth-provider";
import {
  COACH_INVITE_REPOSITORY,
  COACH_STUDENT_REPOSITORY,
  INVITE_REPOSITORY,
  LOG_REPOSITORY,
  NOTIFICATION_REPOSITORY,
  PAYMENT_REPOSITORY,
  ROUTINE_REPOSITORY,
  UNIT_OF_WORK,
  USER_REPOSITORY,
} from "./application/ports/unit-of-work";
import { GetMeUseCase } from "./application/use-cases/get-me.use-case";
import { SyncAuthUseCase } from "./application/use-cases/sync-auth.use-case";
import { CreateStudentUseCase } from "./application/use-cases/create-student.use-case";
import { ListStudentsUseCase } from "./application/use-cases/list-students.use-case";
import { GetStudentUseCase } from "./application/use-cases/get-student.use-case";
import { GetRoutineUseCase } from "./application/use-cases/get-routine.use-case";
import { UpsertRoutineUseCase } from "./application/use-cases/upsert-routine.use-case";
import { SaveExerciseLogUseCase } from "./application/use-cases/save-exercise-log.use-case";
import {
  ListFeedbacksUseCase,
  ListRoutineLogsUseCase,
} from "./application/use-cases/list-feedbacks.use-case";
import { ListPaymentsUseCase, UpdatePaymentUseCase } from "./application/use-cases/payment.use-cases";
import {
  ListNotificationsUseCase,
  MarkNotificationReadUseCase,
  UnreadCountUseCase,
} from "./application/use-cases/notification.use-cases";
import { GetProgressUseCase } from "./application/use-cases/get-progress.use-case";
import {
  DevChangePasswordUseCase,
  DevLoginUseCase,
  DevRegisterUseCase,
  DevResetPasswordUseCase,
} from "./application/use-cases/dev-auth.use-case";
import {
  DeactivateCoachUseCase,
  InviteCoachUseCase,
  ListCoachesUseCase,
} from "./application/use-cases/coach-invite.use-cases";
import {
  GetRoutineByIdUseCase,
  ListRoutineHistoryUseCase,
  SendCoachMessageUseCase,
  SetStudentAccessUseCase,
  StartNewRoutineUseCase,
  UpdateProfileUseCase,
} from "./application/use-cases/student-management.use-cases";
import { DevAuthProvider } from "./infrastructure/auth/dev-auth.provider";
import { FirebaseAuthProvider } from "./infrastructure/auth/firebase-auth.provider";
import { SystemClock } from "./infrastructure/clock/system-clock";
import { env } from "./infrastructure/config/load-env";
import { PrismaExerciseLogRepository } from "./infrastructure/prisma/prisma-log.repository";
import { PrismaNotificationRepository } from "./infrastructure/prisma/prisma-notification.repository";
import { PrismaPaymentRepository } from "./infrastructure/prisma/prisma-payment.repository";
import { PrismaRoutineRepository } from "./infrastructure/prisma/prisma-routine.repository";
import { PrismaCoachInviteRepository } from "./infrastructure/prisma/prisma-coach-invite.repository";
import { PrismaCoachStudentRepository } from "./infrastructure/prisma/prisma-coach-student.repository";
import { PrismaStudentInviteRepository } from "./infrastructure/prisma/prisma-invite.repository";
import { PrismaUnitOfWork } from "./infrastructure/prisma/prisma-unit-of-work";
import { PrismaUserRepository } from "./infrastructure/prisma/prisma-user.repository";
import { PrismaService } from "./infrastructure/prisma/prisma.service";
import { AuthController } from "./presentation/controllers/auth.controller";
import { CoachesController } from "./presentation/controllers/coaches.controller";
import { HealthController } from "./presentation/controllers/health.controller";
import { LogsController } from "./presentation/controllers/logs.controller";
import { NotificationsController } from "./presentation/controllers/notifications.controller";
import { PaymentsController } from "./presentation/controllers/payments.controller";
import { ProgressController } from "./presentation/controllers/progress.controller";
import { RoutinesController } from "./presentation/controllers/routines.controller";
import { StudentsController } from "./presentation/controllers/students.controller";
import { HttpExceptionFilter } from "./presentation/filters/http-exception.filter";
import { JwtAuthGuard } from "./presentation/guards/jwt-auth.guard";
import { RolesGuard } from "./presentation/guards/roles.guard";

@Module({
  imports: [
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60000, limit: 100 }],
    }),
  ],
  controllers: [
    HealthController,
    AuthController,
    CoachesController,
    StudentsController,
    RoutinesController,
    LogsController,
    PaymentsController,
    NotificationsController,
    ProgressController,
  ],
  providers: [
    PrismaService,
    SystemClock,
    JwtAuthGuard,
    RolesGuard,
    { provide: CLOCK, useExisting: SystemClock },
    {
      provide: AUTH_PROVIDER,
      useFactory: () =>
        env.AUTH_DEV_BYPASS
          ? new DevAuthProvider()
          : new FirebaseAuthProvider(
              env.FIREBASE_PROJECT_ID,
              env.FIREBASE_CLIENT_EMAIL,
              env.FIREBASE_PRIVATE_KEY,
            ),
    },
    {
      provide: USER_REPOSITORY,
      useFactory: (prisma: PrismaService) => new PrismaUserRepository(prisma),
      inject: [PrismaService],
    },
    {
      provide: INVITE_REPOSITORY,
      useFactory: (prisma: PrismaService) => new PrismaStudentInviteRepository(prisma),
      inject: [PrismaService],
    },
    {
      provide: COACH_INVITE_REPOSITORY,
      useFactory: (prisma: PrismaService) => new PrismaCoachInviteRepository(prisma),
      inject: [PrismaService],
    },
    {
      provide: COACH_STUDENT_REPOSITORY,
      useFactory: (prisma: PrismaService) => new PrismaCoachStudentRepository(prisma),
      inject: [PrismaService],
    },
    {
      provide: ROUTINE_REPOSITORY,
      useFactory: (prisma: PrismaService) => new PrismaRoutineRepository(prisma),
      inject: [PrismaService],
    },
    {
      provide: LOG_REPOSITORY,
      useFactory: (prisma: PrismaService) => new PrismaExerciseLogRepository(prisma),
      inject: [PrismaService],
    },
    {
      provide: PAYMENT_REPOSITORY,
      useFactory: (prisma: PrismaService) => new PrismaPaymentRepository(prisma),
      inject: [PrismaService],
    },
    {
      provide: NOTIFICATION_REPOSITORY,
      useFactory: (prisma: PrismaService) => new PrismaNotificationRepository(prisma),
      inject: [PrismaService],
    },
    {
      provide: UNIT_OF_WORK,
      useFactory: (prisma: PrismaService) => new PrismaUnitOfWork(prisma),
      inject: [PrismaService],
    },
    {
      provide: SyncAuthUseCase,
      useFactory: (auth, uow, clock) => new SyncAuthUseCase(auth, uow, clock, env.adminEmails),
      inject: [AUTH_PROVIDER, UNIT_OF_WORK, CLOCK],
    },
    {
      provide: GetMeUseCase,
      useFactory: (clock, memberships) => new GetMeUseCase(clock, memberships),
      inject: [CLOCK, COACH_STUDENT_REPOSITORY],
    },
    {
      provide: DevLoginUseCase,
      useFactory: (users) => new DevLoginUseCase(users),
      inject: [USER_REPOSITORY],
    },
    {
      provide: DevRegisterUseCase,
      useFactory: (uow, clock) => new DevRegisterUseCase(uow, clock, env.adminEmails),
      inject: [UNIT_OF_WORK, CLOCK],
    },
    {
      provide: DevChangePasswordUseCase,
      useFactory: (users) => new DevChangePasswordUseCase(users),
      inject: [USER_REPOSITORY],
    },
    {
      provide: DevResetPasswordUseCase,
      useFactory: (users) => new DevResetPasswordUseCase(users),
      inject: [USER_REPOSITORY],
    },
    {
      provide: InviteCoachUseCase,
      useFactory: (users, invites) => new InviteCoachUseCase(users, invites),
      inject: [USER_REPOSITORY, COACH_INVITE_REPOSITORY],
    },
    {
      provide: ListCoachesUseCase,
      useFactory: (users, invites, memberships) =>
        new ListCoachesUseCase(users, invites, memberships),
      inject: [USER_REPOSITORY, COACH_INVITE_REPOSITORY, COACH_STUDENT_REPOSITORY],
    },
    {
      provide: DeactivateCoachUseCase,
      useFactory: (users, uow, clock) => new DeactivateCoachUseCase(users, uow, clock),
      inject: [USER_REPOSITORY, UNIT_OF_WORK, CLOCK],
    },
    {
      provide: UpdateProfileUseCase,
      useFactory: (users) => new UpdateProfileUseCase(users),
      inject: [USER_REPOSITORY],
    },
    {
      provide: SetStudentAccessUseCase,
      useFactory: (users, memberships, clock) =>
        new SetStudentAccessUseCase(users, memberships, clock),
      inject: [USER_REPOSITORY, COACH_STUDENT_REPOSITORY, CLOCK],
    },
    {
      provide: SendCoachMessageUseCase,
      useFactory: (users, memberships, uow) => new SendCoachMessageUseCase(users, memberships, uow),
      inject: [USER_REPOSITORY, COACH_STUDENT_REPOSITORY, UNIT_OF_WORK],
    },
    {
      provide: StartNewRoutineUseCase,
      useFactory: (users, memberships, routines, clock) =>
        new StartNewRoutineUseCase(users, memberships, routines, clock),
      inject: [USER_REPOSITORY, COACH_STUDENT_REPOSITORY, ROUTINE_REPOSITORY, CLOCK],
    },
    {
      provide: ListRoutineHistoryUseCase,
      useFactory: (users, memberships, routines) =>
        new ListRoutineHistoryUseCase(users, memberships, routines),
      inject: [USER_REPOSITORY, COACH_STUDENT_REPOSITORY, ROUTINE_REPOSITORY],
    },
    {
      provide: GetRoutineByIdUseCase,
      useFactory: (users, memberships, routines) =>
        new GetRoutineByIdUseCase(users, memberships, routines),
      inject: [USER_REPOSITORY, COACH_STUDENT_REPOSITORY, ROUTINE_REPOSITORY],
    },
    {
      provide: CreateStudentUseCase,
      useFactory: (uow, clock) => new CreateStudentUseCase(uow, clock),
      inject: [UNIT_OF_WORK, CLOCK],
    },
    {
      provide: ListStudentsUseCase,
      useFactory: (users, memberships, payments, clock) =>
        new ListStudentsUseCase(users, memberships, payments, clock),
      inject: [USER_REPOSITORY, COACH_STUDENT_REPOSITORY, PAYMENT_REPOSITORY, CLOCK],
    },
    {
      provide: GetStudentUseCase,
      useFactory: (users, memberships) => new GetStudentUseCase(users, memberships),
      inject: [USER_REPOSITORY, COACH_STUDENT_REPOSITORY],
    },
    {
      provide: GetRoutineUseCase,
      useFactory: (users, routines, logs, memberships, clock) =>
        new GetRoutineUseCase(users, routines, logs, memberships, clock),
      inject: [USER_REPOSITORY, ROUTINE_REPOSITORY, LOG_REPOSITORY, COACH_STUDENT_REPOSITORY, CLOCK],
    },
    {
      provide: UpsertRoutineUseCase,
      useFactory: (users, memberships, uow) => new UpsertRoutineUseCase(users, memberships, uow),
      inject: [USER_REPOSITORY, COACH_STUDENT_REPOSITORY, UNIT_OF_WORK],
    },
    {
      provide: SaveExerciseLogUseCase,
      useFactory: (uow, clock) => new SaveExerciseLogUseCase(uow, clock),
      inject: [UNIT_OF_WORK, CLOCK],
    },
    {
      provide: ListFeedbacksUseCase,
      useFactory: (logs, users, memberships) => new ListFeedbacksUseCase(logs, users, memberships),
      inject: [LOG_REPOSITORY, USER_REPOSITORY, COACH_STUDENT_REPOSITORY],
    },
    {
      provide: ListRoutineLogsUseCase,
      useFactory: (logs, users, memberships, routines) =>
        new ListRoutineLogsUseCase(logs, users, memberships, routines),
      inject: [LOG_REPOSITORY, USER_REPOSITORY, COACH_STUDENT_REPOSITORY, ROUTINE_REPOSITORY],
    },
    {
      provide: ListPaymentsUseCase,
      useFactory: (payments, users, memberships) =>
        new ListPaymentsUseCase(payments, users, memberships),
      inject: [PAYMENT_REPOSITORY, USER_REPOSITORY, COACH_STUDENT_REPOSITORY],
    },
    {
      provide: UpdatePaymentUseCase,
      useFactory: (users, memberships, payments, uow) =>
        new UpdatePaymentUseCase(users, memberships, payments, uow),
      inject: [USER_REPOSITORY, COACH_STUDENT_REPOSITORY, PAYMENT_REPOSITORY, UNIT_OF_WORK],
    },
    {
      provide: ListNotificationsUseCase,
      useFactory: (notifications) => new ListNotificationsUseCase(notifications),
      inject: [NOTIFICATION_REPOSITORY],
    },
    {
      provide: UnreadCountUseCase,
      useFactory: (notifications) => new UnreadCountUseCase(notifications),
      inject: [NOTIFICATION_REPOSITORY],
    },
    {
      provide: MarkNotificationReadUseCase,
      useFactory: (notifications, clock) => new MarkNotificationReadUseCase(notifications, clock),
      inject: [NOTIFICATION_REPOSITORY, CLOCK],
    },
    {
      provide: GetProgressUseCase,
      useFactory: (users, logs, routines, memberships, clock) =>
        new GetProgressUseCase(users, logs, routines, memberships, clock),
      inject: [USER_REPOSITORY, LOG_REPOSITORY, ROUTINE_REPOSITORY, COACH_STUDENT_REPOSITORY, CLOCK],
    },
    { provide: APP_FILTER, useClass: HttpExceptionFilter },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
