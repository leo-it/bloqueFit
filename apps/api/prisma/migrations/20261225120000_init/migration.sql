CREATE TYPE "Role" AS ENUM ('COACH', 'STUDENT');
CREATE TYPE "PaymentStatus" AS ENUM ('PAID', 'PENDING', 'OVERDUE');
CREATE TYPE "NotificationType" AS ENUM ('ROUTINE_UPDATED', 'VIDEO_ADDED', 'FEEDBACK_SENT', 'PAYMENT_ALERT');

CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "externalId" TEXT,
    "email" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "coachId" TEXT,
    "trialEndsAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "student_invites" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "coachId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "consumedAt" TIMESTAMP(3),
    CONSTRAINT "student_invites_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "routines" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "studentId" TEXT,
    "coachId" TEXT,
    "isTemplate" BOOLEAN NOT NULL DEFAULT false,
    "startsOn" TIMESTAMP(3) NOT NULL,
    "endsOn" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "routines_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "workout_days" (
    "id" TEXT NOT NULL,
    "routineId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "notes" TEXT,
    CONSTRAINT "workout_days_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "exercise_items" (
    "id" TEXT NOT NULL,
    "workoutDayId" TEXT NOT NULL,
    "orderLabel" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sets" INTEGER NOT NULL,
    "reps" INTEGER NOT NULL,
    "targetWeight" DECIMAL(6,2),
    "restSeconds" INTEGER NOT NULL,
    "coachNotes" TEXT,
    "videoUrl" TEXT,
    "embedUrl" TEXT,
    CONSTRAINT "exercise_items_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "exercise_logs" (
    "id" TEXT NOT NULL,
    "exerciseItemId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "rpe" INTEGER NOT NULL,
    "weightKg" DECIMAL(6,2),
    "notes" TEXT,
    "videoUrl" TEXT,
    "embedUrl" TEXT,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "exercise_logs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "payments" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "status" "PaymentStatus" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "readAt" TIMESTAMP(3),
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "users_externalId_key" ON "users"("externalId");
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE INDEX "users_coachId_idx" ON "users"("coachId");
CREATE INDEX "users_role_idx" ON "users"("role");
CREATE UNIQUE INDEX "student_invites_email_coachId_key" ON "student_invites"("email", "coachId");
CREATE INDEX "student_invites_email_idx" ON "student_invites"("email");
CREATE INDEX "routines_studentId_idx" ON "routines"("studentId");
CREATE INDEX "routines_coachId_idx" ON "routines"("coachId");
CREATE INDEX "routines_isTemplate_idx" ON "routines"("isTemplate");
CREATE UNIQUE INDEX "workout_days_routineId_sortOrder_key" ON "workout_days"("routineId", "sortOrder");
CREATE UNIQUE INDEX "exercise_items_workoutDayId_orderLabel_key" ON "exercise_items"("workoutDayId", "orderLabel");
CREATE INDEX "exercise_items_workoutDayId_idx" ON "exercise_items"("workoutDayId");
CREATE INDEX "exercise_logs_studentId_completedAt_idx" ON "exercise_logs"("studentId", "completedAt");
CREATE INDEX "exercise_logs_exerciseItemId_idx" ON "exercise_logs"("exerciseItemId");
CREATE UNIQUE INDEX "payments_studentId_period_key" ON "payments"("studentId", "period");
CREATE INDEX "payments_studentId_period_idx" ON "payments"("studentId", "period");
CREATE INDEX "payments_status_idx" ON "payments"("status");
CREATE INDEX "notifications_userId_readAt_idx" ON "notifications"("userId", "readAt");
CREATE INDEX "notifications_userId_createdAt_idx" ON "notifications"("userId", "createdAt");

ALTER TABLE "users" ADD CONSTRAINT "users_coachId_fkey" FOREIGN KEY ("coachId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "student_invites" ADD CONSTRAINT "student_invites_coachId_fkey" FOREIGN KEY ("coachId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "routines" ADD CONSTRAINT "routines_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "routines" ADD CONSTRAINT "routines_coachId_fkey" FOREIGN KEY ("coachId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "workout_days" ADD CONSTRAINT "workout_days_routineId_fkey" FOREIGN KEY ("routineId") REFERENCES "routines"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "exercise_items" ADD CONSTRAINT "exercise_items_workoutDayId_fkey" FOREIGN KEY ("workoutDayId") REFERENCES "workout_days"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "exercise_logs" ADD CONSTRAINT "exercise_logs_exerciseItemId_fkey" FOREIGN KEY ("exerciseItemId") REFERENCES "exercise_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "exercise_logs" ADD CONSTRAINT "exercise_logs_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "payments" ADD CONSTRAINT "payments_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
