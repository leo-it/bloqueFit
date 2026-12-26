CREATE TABLE "coach_students" (
    "id" TEXT NOT NULL,
    "coachId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "deactivatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "coach_students_pkey" PRIMARY KEY ("id")
);

INSERT INTO "coach_students" ("id", "coachId", "studentId", "deactivatedAt", "createdAt")
SELECT gen_random_uuid()::text, "coachId", "id", "deactivatedAt", "createdAt"
FROM "users"
WHERE "coachId" IS NOT NULL AND "role" = 'STUDENT';

CREATE UNIQUE INDEX "coach_students_coachId_studentId_key" ON "coach_students"("coachId", "studentId");
CREATE INDEX "coach_students_studentId_idx" ON "coach_students"("studentId");
CREATE INDEX "coach_students_coachId_idx" ON "coach_students"("coachId");

ALTER TABLE "coach_students" ADD CONSTRAINT "coach_students_coachId_fkey" FOREIGN KEY ("coachId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "coach_students" ADD CONSTRAINT "coach_students_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "payments" ADD COLUMN "coachId" TEXT;

UPDATE "payments" AS p
SET "coachId" = u."coachId"
FROM "users" AS u
WHERE p."studentId" = u."id" AND u."coachId" IS NOT NULL;

DELETE FROM "payments" WHERE "coachId" IS NULL;

ALTER TABLE "payments" ALTER COLUMN "coachId" SET NOT NULL;

DROP INDEX "payments_studentId_period_key";
DROP INDEX "payments_studentId_period_idx";

CREATE UNIQUE INDEX "payments_studentId_coachId_period_key" ON "payments"("studentId", "coachId", "period");
CREATE INDEX "payments_studentId_coachId_period_idx" ON "payments"("studentId", "coachId", "period");
CREATE INDEX "payments_coachId_idx" ON "payments"("coachId");

ALTER TABLE "payments" ADD CONSTRAINT "payments_coachId_fkey" FOREIGN KEY ("coachId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "users" DROP CONSTRAINT "users_coachId_fkey";
DROP INDEX "users_coachId_idx";
ALTER TABLE "users" DROP COLUMN "coachId";

UPDATE "users" SET "deactivatedAt" = NULL WHERE "role" = 'STUDENT';
