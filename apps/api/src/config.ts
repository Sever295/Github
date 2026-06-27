import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().default("postgres://postgres:postgres@localhost:5432/tradestudio"),
  TELEGRAM_BOT_TOKEN: z.string().optional().default(""),
  TELEGRAM_BOT_USERNAME: z.string().default("tradestudio_bot"),
  TELEGRAM_WEBAPP_URL: z.string().url().default("http://localhost:5173"),
  FINNHUB_API_KEY: z.string().optional().default(""),
  CORS_ORIGIN: z.string().default("http://localhost:5173"),
  DAILY_DIGEST_ENABLED: z.coerce.boolean().default(false)
});

export const config = envSchema.parse(process.env);

export const isProduction = config.NODE_ENV === "production";
