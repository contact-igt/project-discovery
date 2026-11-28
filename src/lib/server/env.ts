import { z } from "zod";

const environmentSchema = z.object({
  AI_PROVIDER: z.enum(["mock"], { error: "Only AI_PROVIDER=mock is available in this build." }).default("mock"),
  AI_FAILURE_MODE: z.enum(["fallback", "error"]).default("fallback"),
  AI_TIMEOUT_MS: z.coerce.number().int().min(100).max(120_000).default(15_000),
  AI_MAX_RETRIES: z.coerce.number().int().min(0).max(3).default(1),
  DATA_DIR: z.string().min(1).default(".data"),
  SESSION_TTL_HOURS: z.coerce.number().positive().max(24 * 90).default(168),
  SESSION_SECRET: z.string().optional(),
  /** PostgreSQL connection string. Either name works; hosts differ in which they set. */
  DATABASE_URL: z.string().optional(),
  POSTGRES_URL: z.string().optional(),
  /** Set by Vercel, where the disk is read-only and a database is required. */
  VERCEL: z.string().optional(),
});

export type Environment = z.infer<typeof environmentSchema>;

export function readEnvironment(source: Record<string, string | undefined> = process.env): Environment {
  // Treat empty values in .env files as "not set".
  const cleaned = Object.fromEntries(Object.entries(source).filter(([, v]) => v !== undefined && v !== ""));
  return environmentSchema.parse(cleaned);
}
