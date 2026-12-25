ALTER TABLE "workout_days" ADD COLUMN "weekday" INTEGER;

UPDATE "workout_days" SET "weekday" = "sortOrder";

UPDATE "workout_days"
SET "name" = CASE "weekday"
  WHEN 1 THEN 'Lunes'
  WHEN 2 THEN 'Martes'
  WHEN 3 THEN 'Miércoles'
  WHEN 4 THEN 'Jueves'
  WHEN 5 THEN 'Viernes'
  WHEN 6 THEN 'Sábado'
  ELSE 'Domingo'
END;

ALTER TABLE "workout_days" ALTER COLUMN "weekday" SET NOT NULL;

CREATE UNIQUE INDEX "workout_days_routineId_weekday_key" ON "workout_days"("routineId", "weekday");

ALTER TABLE "exercise_items" ADD COLUMN "groupName" TEXT;
ALTER TABLE "exercise_items" ADD COLUMN "prescriptionText" TEXT;
ALTER TABLE "exercise_items" ALTER COLUMN "sets" DROP NOT NULL;
ALTER TABLE "exercise_items" ALTER COLUMN "reps" DROP NOT NULL;
ALTER TABLE "exercise_items" ALTER COLUMN "restSeconds" DROP NOT NULL;
