
import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),

  PORT: z.coerce
    .number()
    .int()
    .positive()
    .default(3000),

  CLIENT_URL: z
    .string()
    .url()
    .default("http://localhost:5173"),

  GITHUB_TOKEN: z
    .string()
    .min(1)
    .optional(),

  DATABASE_URL: z
    .string()
    .url()
});

export const env = envSchema.parse(process.env);