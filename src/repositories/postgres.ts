import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { roadmapSchema, type Roadmap } from "@/contracts/roadmap";
import { sessionSchema, type Session } from "@/contracts/session";
import type { Repositories } from "./index";
import { roadmapsTable, sessionsTable } from "./postgres-schema";
import { PostgresDocumentStore, schemaInitialiser, type Database } from "./postgres-store";

export function postgresRepositories(db: Database): Repositories {
  const ensureSchema = schemaInitialiser(db, [sessionsTable, roadmapsTable]);
  return {
    sessions: new PostgresDocumentStore<Session>(db, sessionsTable, sessionSchema, ensureSchema),
    roadmaps: new PostgresDocumentStore<Roadmap>(db, roadmapsTable, roadmapSchema, ensureSchema),
  };
}

/** A small pool: each serverless instance holds only a few connections. */
export function connectPostgres(connectionString: string, onError: () => void): { db: Database; pool: Pool } {
  const pool = new Pool({ connectionString, max: 3, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 10_000 });
  // Without a listener, a dropped idle connection would crash the process.
  pool.on("error", onError);
  return { db: drizzle(pool), pool };
}
