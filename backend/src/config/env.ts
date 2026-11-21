import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const emptyStringToUndefined = (value: unknown): unknown =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const optionalNonEmptyString = z.preprocess(
  emptyStringToUndefined,
  z.string().trim().min(1).optional(),
);

const optionalPasswordString = z.preprocess(
  (value) =>
    typeof value === "string" && value.length === 0 ? undefined : value,
  z.string().min(1).optional(),
);

const optionalPortSchema = z.preprocess(
  emptyStringToUndefined,
  z.coerce.number().int().min(1).max(65535).optional(),
);

const optionalBooleanSchema = z.preprocess((value) => {
  if (value === undefined) {
    return undefined;
  }
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized === "") {
      return undefined;
    }
    if (normalized === "true") {
      return true;
    }
    if (normalized === "false") {
      return false;
    }
  }
  return value;
}, z.boolean().optional());

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  MONGO_URI: z
    .string()
    .min(1, "MONGO_URI is required")
    .refine(
      (value) =>
        value.startsWith("mongodb://") || value.startsWith("mongodb+srv://"),
      "MONGO_URI must start with mongodb:// or mongodb+srv://",
    ),
  JWT_SECRET: z
    .string()
    .min(32, "JWT_SECRET must be at least 32 characters long"),
  JWT_EXPIRES_IN: z
    .string()
    .regex(
      /^\d+(ms|s|m|h|d|w|y)?$/,
      "JWT_EXPIRES_IN must be a valid duration (e.g. 1d, 12h, 3600)",
    )
    .default("1d"),
  OTP_EXPIRES_MINUTES: z.coerce.number().int().positive().default(10),
  OTP_RESEND_COOLDOWN_SECONDS: z.coerce.number().int().positive().default(60),
  CLIENT_ORIGIN: z.string().url().default("http://localhost:5173"),
  ADMIN_BOOTSTRAP_EMAIL: z.string().email().optional(),
  ADMIN_BOOTSTRAP_PASSWORD: z.string().min(8).optional(),
  SMTP_SERVICE: optionalNonEmptyString,
  SMTP_HOST: optionalNonEmptyString,
  SMTP_PORT: optionalPortSchema,
  SMTP_SECURE: optionalBooleanSchema,
  SMTP_USER: optionalNonEmptyString,
  SMTP_PASS: optionalPasswordString,
  SMTP_FROM: optionalNonEmptyString,
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  const issues = parsedEnv.error.issues
    .map((issue) => `  - ${issue.path.join(".") || "env"}: ${issue.message}`)
    .join("\n");
  console.error(`Invalid environment configuration:\n${issues}`);
  process.exit(1);
}

export type Env = z.infer<typeof envSchema>;
export const env: Env = parsedEnv.data;
