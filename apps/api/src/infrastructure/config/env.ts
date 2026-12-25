import { z } from "zod";

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().positive().default(3011),
    DATABASE_URL: z.string().min(1),
    CORS_ORIGINS: z.string().min(1),
    COACH_EMAILS: z.string().min(1),
    AUTH_DEV_BYPASS: z
      .enum(["true", "false"])
      .default("false")
      .transform((value) => value === "true"),
    FIREBASE_PROJECT_ID: z.string().optional().default(""),
    FIREBASE_CLIENT_EMAIL: z.string().optional().default(""),
    FIREBASE_PRIVATE_KEY: z.string().optional().default(""),
  })
  .superRefine((value, ctx) => {
    if (value.NODE_ENV === "production" && value.AUTH_DEV_BYPASS) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "AUTH_DEV_BYPASS_FORBIDDEN_IN_PRODUCTION",
      });
    }
    if (!value.AUTH_DEV_BYPASS) {
      if (!value.FIREBASE_PROJECT_ID || !value.FIREBASE_CLIENT_EMAIL || !value.FIREBASE_PRIVATE_KEY) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "FIREBASE_CREDENTIALS_REQUIRED",
        });
      }
    }
  });

export type AppEnv = z.infer<typeof envSchema> & {
  corsOrigins: string[];
  coachEmails: string[];
};

export function loadEnv(raw: NodeJS.ProcessEnv = process.env): AppEnv {
  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error("ENV_INVALID");
  }
  return {
    ...parsed.data,
    corsOrigins: parsed.data.CORS_ORIGINS.split(",").map((item) => item.trim()),
    coachEmails: parsed.data.COACH_EMAILS.split(",").map((item) => item.trim().toLowerCase()),
  };
}
