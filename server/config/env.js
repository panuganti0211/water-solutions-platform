const dotenv = require("dotenv");
const { z } = require("zod");

dotenv.config();

const DEV_JWT_FALLBACK = "dev-only-jwt-secret-change-in-production-32chars";
const EXAMPLE_JWT_PLACEHOLDER = "replace-with-a-long-random-secret-key-at-least-32-chars";

const emptyToUndefined = (schema) =>
  z.preprocess((val) => (typeof val === "string" && val.trim() === "" ? undefined : val), schema);

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().default(5000),
    CLIENT_URL: z.string().default("http://localhost:5173"),
    PUBLIC_SITE_URL: z.string().default("http://localhost:5173"),
    MONGODB_URI: z.string().default("mongodb://127.0.0.1:27017/water-solutions"),
    USE_IN_MEMORY_DB: z
      .enum(["true", "false"])
      .default("false")
      .transform((v) => v === "true"),
    JWT_SECRET: z.string().default(DEV_JWT_FALLBACK),
    JWT_EXPIRES_IN: z.string().default("7d"),
    INITIAL_ADMIN_NAME: emptyToUndefined(z.string().optional()).default("Business Owner"),
    INITIAL_ADMIN_EMAIL: emptyToUndefined(z.string().email().optional()),
    INITIAL_ADMIN_PASSWORD: emptyToUndefined(z.string().optional()),
    CLOUDINARY_CLOUD_NAME: emptyToUndefined(z.string().optional()),
    CLOUDINARY_API_KEY: emptyToUndefined(z.string().optional()),
    CLOUDINARY_API_SECRET: emptyToUndefined(z.string().optional()),
    CLOUDINARY_FOLDER: emptyToUndefined(z.string().optional()).default("water-solutions"),
    SMS_PROVIDER: z.enum(["msg91", "webhook", "disabled"]).default("msg91"),
    MSG91_AUTH_KEY: emptyToUndefined(z.string().optional()),
    MSG91_SENDER_ID: emptyToUndefined(z.string().optional()),
    MSG91_TEMPLATE_ID: emptyToUndefined(z.string().optional()),
    MSG91_COUNTRY_CODE: emptyToUndefined(z.string().optional()).default("91"),
    NOTIFICATION_MOBILES: emptyToUndefined(z.string().optional()),
    DUPLICATE_ENQUIRY_COOLDOWN_MINUTES: z.coerce.number().min(1).default(5),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV !== "production") return;

    if (
      !process.env.JWT_SECRET ||
      data.JWT_SECRET.length < 32 ||
      data.JWT_SECRET === DEV_JWT_FALLBACK ||
      data.JWT_SECRET === EXAMPLE_JWT_PLACEHOLDER
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["JWT_SECRET"],
        message:
          "In production/staging (NODE_ENV=production), JWT_SECRET must be explicitly set to a strong secret of at least 32 characters (not a default placeholder).",
      });
    }

    if (data.USE_IN_MEMORY_DB) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["USE_IN_MEMORY_DB"],
        message: "USE_IN_MEMORY_DB cannot be true when NODE_ENV=production.",
      });
    }

    if (
      !process.env.MONGODB_URI ||
      data.MONGODB_URI.includes("127.0.0.1") ||
      data.MONGODB_URI.includes("localhost")
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["MONGODB_URI"],
        message:
          "In production/staging (NODE_ENV=production), MONGODB_URI must point to a remote MongoDB / MongoDB Atlas cluster.",
      });
    }

    if (!process.env.CLIENT_URL) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["CLIENT_URL"],
        message: "In production/staging, CLIENT_URL must be set to your frontend origin(s).",
      });
    }

    if (!process.env.PUBLIC_SITE_URL) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["PUBLIC_SITE_URL"],
        message:
          "In production/staging, PUBLIC_SITE_URL must be set to your public frontend URL for QR generation.",
      });
    }
  });

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment configuration:", parsed.error.flatten().fieldErrors);
  throw new Error("Invalid environment variables");
}

module.exports = parsed.data;
