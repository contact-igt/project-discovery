import path from "node:path";
import { AppError } from "@/lib/errors";
import type { Logger } from "@/lib/logger";
import { fileRepositories, type Repositories } from "@/repositories";
import { connectPostgres, postgresRepositories } from "@/repositories/postgres";
import { loadSecret } from "./auth";
import type { Environment } from "./env";

const MIN_SECRET = 32;

/**
 * Chooses where data lives. With a database URL it uses PostgreSQL and needs
 * SESSION_SECRET, because nothing can be assumed about a writable disk.
 * Otherwise it uses local files, which only work on a machine with its own disk.
 */
export function openStorage(env: Environment, logger: Logger): { repositories: Repositories; secret: string } {
  const databaseUrl = env.DATABASE_URL ?? env.POSTGRES_URL;
  const misconfigured = (code: string, message: string) => {
    logger("configuration_error", { code });
    return new AppError("NOT_CONFIGURED", message);
  };

  if (databaseUrl) {
    if (!env.SESSION_SECRET || env.SESSION_SECRET.length < MIN_SECRET) {
      throw misconfigured("session_secret", `Server setup is incomplete: set SESSION_SECRET (at least ${MIN_SECRET} characters).`);
    }
    const { db } = connectPostgres(databaseUrl, () => logger("database_connection_lost"));
    return { repositories: postgresRepositories(db), secret: env.SESSION_SECRET };
  }

  if (env.VERCEL) {
    throw misconfigured("database_url", "Server setup is incomplete: connect a PostgreSQL database (DATABASE_URL).");
  }

  const directory = path.resolve(/* turbopackIgnore: true */ process.cwd(), env.DATA_DIR);
  return { repositories: fileRepositories(directory), secret: loadSecret(env.SESSION_SECRET, directory) };
}
