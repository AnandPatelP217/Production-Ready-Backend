// src/config/env.js — Validate & export environment variables using Zod
import dotenv from "dotenv";
import { z } from "zod";

// Load .env FIRST — must happen before validation
dotenv.config();

const envSchema = z.object({
  // ─── Server ──────────────────────────────────────────────────
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  PORT: z.coerce.number().int().positive().default(4000),

  // ─── Database ────────────────────────────────────────────────
  MONGO_URI: z
    .string({ required_error: "MONGO_URI is required" })
    .url("MONGO_URI must be a valid URI"),

  // ─── Auth ────────────────────────────────────────────────────
  JWT_SECRET: z
    .string({ required_error: "JWT_SECRET is required" })
    .min(16, "JWT_SECRET must be at least 16 characters"),
  JWT_REFRESH_SECRET: z
    .string({ required_error: "JWT_REFRESH_SECRET is required" })
    .min(16, "JWT_REFRESH_SECRET must be at least 16 characters"),

  // ─── CORS ────────────────────────────────────────────────────
  FRONTEND_URL: z.string().url().optional(),
  ALLOWED_ORIGINS: z.string().optional(), // comma-separated list
});

/**
 * Parse process.env and throw a descriptive error on validation failure.
 * Call this ONCE at startup, before anything else.
 */
const parseEnv = () => {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    const formatted = result.error.issues
      .map((i) => `  ✗ ${i.path.join(".")}: ${i.message}`)
      .join("\n");

    console.error(
      `\n❌ Environment validation failed:\n${formatted}\n\nFix your .env file and restart.\n`
    );
    process.exit(1);
  }

  return result.data;
};

export const env = parseEnv();
