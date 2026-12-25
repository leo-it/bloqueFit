ALTER TYPE "NotificationType" ADD VALUE 'COACH_MESSAGE';

ALTER TABLE "users" ADD COLUMN "age" INTEGER;
ALTER TABLE "users" ADD COLUMN "heightCm" INTEGER;
ALTER TABLE "users" ADD COLUMN "weightKg" DECIMAL(6,2);
ALTER TABLE "users" ADD COLUMN "passwordHash" TEXT;
ALTER TABLE "users" ADD COLUMN "deactivatedAt" TIMESTAMP(3);

ALTER TABLE "routines" ADD COLUMN "archivedAt" TIMESTAMP(3);
CREATE INDEX "routines_studentId_archivedAt_idx" ON "routines"("studentId", "archivedAt");
