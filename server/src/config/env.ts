
import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  CLIENT_URL: z.string().url().default("http://localhost:5173"),
  GITHUB_TOKEN: z.string().min(1).optional()
});

export const env = envSchema.parse(process.env);
