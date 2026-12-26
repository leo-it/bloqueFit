import { PrismaClient, PaymentStatus, Role } from "@prisma/client";
import { parseVideoUrl } from "@bloquefit/shared";
import { hashPassword } from "../src/application/password";
import { config } from "dotenv";
import { resolve } from "path";

config({ path: resolve(process.cwd(), "../../.env") });
config({ path: resolve(process.cwd(), ".env") });

const prisma = new PrismaClient();

function video(url: string) {
  return parseVideoUrl(url);
}

async function createRoutine(params: {
  name: string;
  studentId: string | null;
  coachId: string | null;
  isTemplate: boolean;
}) {
  const squat = video("https://www.youtube.com/watch?v=aclHkVaku9U");
  const bench = video("https://www.youtube.com/watch?v=rT7DgCr-3pg");
  const row = video("https://www.youtube.com/watch?v=FWJR5Ve8bnQ");
  return prisma.routine.create({
    data: {
      name: params.name,
      studentId: params.studentId,
      coachId: params.coachId,
      isTemplate: params.isTemplate,
      startsOn: new Date("2026-12-01T00:00:00.000Z"),
      endsOn: new Date("2026-12-31T00:00:00.000Z"),
      days: {
        create: [
          {
            sortOrder: 1,
            weekday: 1,
            name: "Lunes",
            notes: "Tren superior e inferior, control de técnica.",
            exercises: {
              create: [
                {
                  orderLabel: "A",
                  name: "Sentadilla",
                  sets: 3,
                  reps: 5,
                  targetWeight: 70,
                  restSeconds: 120,
                  coachNotes: "Bajá controlado, rodillas alineadas.",
                  videoUrl: squat.href,
                  embedUrl: squat.embedUrl,
                },
                {
                  orderLabel: "B",
                  name: "Press banca",
                  sets: 3,
                  reps: 8,
                  targetWeight: 40,
                  restSeconds: 90,
                  coachNotes: "Escápulas firmes.",
                  videoUrl: bench.href,
                  embedUrl: bench.embedUrl,
                },
              ],
            },
          },
          {
            sortOrder: 2,
            weekday: 2,
            name: "Martes",
            notes: "Tirón y core.",
            exercises: {
              create: [
                {
                  orderLabel: "A",
                  name: "Remo con barra",
                  sets: 3,
                  reps: 8,
                  targetWeight: 35,
                  restSeconds: 90,
                  coachNotes: "Espalda neutra.",
                  videoUrl: row.href,
                  embedUrl: row.embedUrl,
                },
              ],
            },
          },
        ],
      },
    },
    include: { days: { include: { exercises: true } } },
  });
}

async function main() {
  await prisma.notification.deleteMany();
  await prisma.exerciseLog.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.exerciseItem.deleteMany();
  await prisma.workoutDay.deleteMany();
  await prisma.routine.deleteMany();
  await prisma.studentInvite.deleteMany();
  await prisma.coachInvite.deleteMany();
  await prisma.coachStudent.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await hashPassword("bloquefit");

  const coach = await prisma.user.create({
    data: {
      externalId: "dev-coach@bloquefit.local",
      email: "coach@bloquefit.local",
      displayName: "Coach Demo",
      role: Role.ADMIN,
      passwordHash,
    },
  });

  const paidStudent = await prisma.user.create({
    data: {
      externalId: "dev-lucia@bloquefit.local",
      email: "lucia@bloquefit.local",
      displayName: "Lucía Pérez",
      role: Role.STUDENT,
      passwordHash,
      age: 29,
      heightCm: 165,
      weightKg: 62,
    },
  });

  const pendingStudent = await prisma.user.create({
    data: {
      externalId: "dev-martin@bloquefit.local",
      email: "martin@bloquefit.local",
      displayName: "Martín Gómez",
      role: Role.STUDENT,
      passwordHash,
    },
  });

  await prisma.coachStudent.createMany({
    data: [
      { coachId: coach.id, studentId: paidStudent.id },
      { coachId: coach.id, studentId: pendingStudent.id },
    ],
  });

  await createRoutine({
    name: "Plantilla trial",
    studentId: null,
    coachId: null,
    isTemplate: true,
  });

  const luciaRoutine = await createRoutine({
    name: "Mesociclo Fuerza Diciembre",
    studentId: paidStudent.id,
    coachId: coach.id,
    isTemplate: false,
  });

  await createRoutine({
    name: "Mesociclo Fuerza Diciembre",
    studentId: pendingStudent.id,
    coachId: coach.id,
    isTemplate: false,
  });

  await prisma.payment.createMany({
    data: [
      { studentId: paidStudent.id, coachId: coach.id, period: "2026-12", status: PaymentStatus.PAID },
      { studentId: pendingStudent.id, coachId: coach.id, period: "2026-12", status: PaymentStatus.PENDING },
    ],
  });

  const firstExercise = luciaRoutine.days[0]?.exercises[0];
  if (firstExercise) {
    await prisma.exerciseLog.create({
      data: {
        exerciseItemId: firstExercise.id,
        studentId: paidStudent.id,
        rpe: 7,
        weightKg: 70,
        notes: "Series estables, última un poco pesada.",
        completedAt: new Date("2026-12-22T18:00:00.000Z"),
      },
    });
    await prisma.exerciseLog.create({
      data: {
        exerciseItemId: firstExercise.id,
        studentId: paidStudent.id,
        rpe: 8,
        weightKg: 72.5,
        notes: "Buena profundidad.",
        completedAt: new Date("2026-12-24T18:00:00.000Z"),
      },
    });
  }

  await prisma.notification.createMany({
    data: [
      {
        userId: paidStudent.id,
        type: "ROUTINE_UPDATED",
        title: "Rutina actualizada",
        body: "Tu coach publicó el mesociclo de diciembre.",
      },
      {
        userId: pendingStudent.id,
        type: "PAYMENT_ALERT",
        title: "Pago pendiente",
        body: "Tu cuota de 2026-12 está pendiente.",
      },
      {
        userId: coach.id,
        type: "FEEDBACK_SENT",
        title: "Nuevo feedback",
        body: "Lucía Pérez registró RPE 8 en Sentadilla.",
      },
    ],
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async () => {
    await prisma.$disconnect();
    process.exit(1);
  });
