import { z } from "zod";
import { parseVideoUrl } from "./video-url";

export const NOTES_MAX = 500;
export const NAME_MAX = 80;
export const TITLE_MAX = 120;

export const rpeSchema = z.number().int().min(1).max(10);
export const setsSchema = z.number().int().positive();
export const repsSchema = z.number().int().positive();
export const weightSchema = z.number().min(0);
export const restSecondsSchema = z.number().int().min(0).max(600);
export const billingPeriodSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "PERIOD_INVALID");
export const notesSchema = z.string().max(NOTES_MAX);
export const nameSchema = z.string().trim().min(1).max(NAME_MAX);
export const emailSchema = z.string().trim().email().max(160);
export const orderLabelSchema = z
  .string()
  .trim()
  .regex(/^[A-Z]$/, "ORDER_LABEL_INVALID");

export const videoUrlSchema = z
  .string()
  .trim()
  .min(1)
  .superRefine((value, ctx) => {
    try {
      parseVideoUrl(value);
    } catch {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "VIDEO_URL_INVALID" });
    }
  });

export const optionalVideoUrlSchema = z
  .union([videoUrlSchema, z.literal(""), z.null()])
  .optional();

export const saveExerciseLogSchema = z.object({
  exerciseItemId: z.string().uuid(),
  rpe: rpeSchema,
  weightKg: weightSchema.optional(),
  notes: notesSchema.optional(),
  videoUrl: optionalVideoUrlSchema,
});

export const loginPasswordSchema = z.string().min(8).max(72);

export const passwordSchema = z
  .string()
  .min(8)
  .max(20)
  .regex(/[a-z]/)
  .regex(/[A-Z]/)
  .regex(/[0-9]/)
  .regex(/[^A-Za-z0-9]/);

export const devCredentialsSchema = z.object({
  email: emailSchema,
  password: loginPasswordSchema,
});

export const devRegisterSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

export const changePasswordSchema = z.object({
  currentPassword: loginPasswordSchema,
  newPassword: passwordSchema,
});

export const resetPasswordSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

export const profileSchema = z.object({
  displayName: nameSchema.optional(),
  age: z.number().int().min(10).max(100).nullable().optional(),
  heightCm: z.number().int().min(100).max(250).nullable().optional(),
  weightKg: weightSchema.max(400).nullable().optional(),
});

export const coachMessageSchema = z.object({
  body: z.string().trim().min(1).max(NOTES_MAX),
});

export const studentAccessSchema = z.object({
  active: z.boolean(),
});

export const createStudentSchema = z.object({
  email: emailSchema,
  displayName: nameSchema,
});

export const inviteCoachSchema = z.object({
  email: emailSchema,
});

export const updatePaymentSchema = z.object({
  status: z.enum(["PAID", "PENDING", "OVERDUE"]),
});

export const weekdaySchema = z.number().int().min(1).max(7);

export const WEEKDAY_LABELS = [
  "",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
] as const;

export const upsertExerciseSchema = z
  .object({
    id: z.string().uuid().optional(),
    orderLabel: orderLabelSchema,
    name: nameSchema,
    groupName: nameSchema.nullable().optional(),
    prescriptionText: notesSchema.nullable().optional(),
    sets: setsSchema.nullable().optional(),
    reps: repsSchema.nullable().optional(),
    targetWeight: weightSchema.nullable().optional(),
    restSeconds: restSecondsSchema.nullable().optional(),
    coachNotes: notesSchema.nullable().optional(),
    videoUrl: optionalVideoUrlSchema,
  })
  .superRefine((value, ctx) => {
    if (value.prescriptionText?.trim()) {
      return;
    }
    if (!value.sets || !value.reps || value.restSeconds === null || value.restSeconds === undefined) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "PRESCRIPTION_REQUIRED" });
    }
  });

export const upsertWorkoutDaySchema = z.object({
  id: z.string().uuid().optional(),
  sortOrder: z.number().int().positive(),
  weekday: weekdaySchema,
  name: nameSchema,
  notes: notesSchema.nullable().optional(),
  exercises: z.array(upsertExerciseSchema).max(20),
});

export const upsertRoutineSchema = z.object({
  name: nameSchema,
  startsOn: z.string().datetime({ offset: true }).or(z.string().date()),
  endsOn: z.string().datetime({ offset: true }).or(z.string().date()),
  days: z.array(upsertWorkoutDaySchema).min(1).max(7),
});

export const notificationQuerySchema = z.object({
  unreadOnly: z
    .union([z.literal("true"), z.literal("false"), z.boolean()])
    .optional(),
  type: z
    .enum(["ROUTINE_UPDATED", "VIDEO_ADDED", "FEEDBACK_SENT", "PAYMENT_ALERT", "COACH_MESSAGE"])
    .optional(),
});
