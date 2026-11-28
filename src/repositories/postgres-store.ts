import { eq, getTableName, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import type { z } from "zod";
import { AppError } from "@/lib/errors";
import { assertSafeId, notFound, type DocumentStore } from "./json-store";
import type { DocumentTable } from "./postgres-schema";

/** Any Drizzle Postgres driver: node-postgres in the app, PGlite in tests. */
export type Database = PgDatabase<PgQueryResultHKT, Record<string, never>>;

/**
 * Creates the tables on first use, so a new database needs no manual step.
 * The advisory lock stops two cold-starting servers from creating them at once.
 */
export function schemaInitialiser(db: Database, tables: DocumentTable[]): () => Promise<void> {
  let ready: Promise<void> | null = null;
  return () => {
    ready ??= db
      .transaction(async (tx) => {
        await tx.execute(sql`select pg_advisory_xact_lock(hashtext('career-explorer-schema'))`);
        for (const table of tables) {
          await tx.execute(sql`create table if not exists ${sql.identifier(getTableName(table))} (
            id text primary key,
            data jsonb not null,
            updated_at timestamptz not null default now()
          )`);
        }
      })
      .catch((error: unknown) => {
        ready = null; // Try again on the next request.
        throw error;
      });
    return ready;
  };
}

/** One row per document. `update` holds a row lock, so concurrent servers cannot overwrite each other. */
export class PostgresDocumentStore<T> implements DocumentStore<T> {
  constructor(
    private readonly db: Database,
    private readonly table: DocumentTable,
    private readonly schema: z.ZodType<T>,
    private readonly ensureSchema: () => Promise<void>,
  ) {}

  private parse(data: unknown): T {
    const parsed = this.schema.safeParse(data);
    if (!parsed.success) throw new AppError("INTERNAL_ERROR", "Saved data could not be read.");
    return parsed.data;
  }

  async read(id: string): Promise<T | null> {
    assertSafeId(id);
    await this.ensureSchema();
    const [row] = await this.db.select().from(this.table).where(eq(this.table.id, id));
    return row ? this.parse(row.data) : null;
  }

  async insert(id: string, value: T): Promise<void> {
    assertSafeId(id);
    await this.ensureSchema();
    const inserted = await this.db
      .insert(this.table)
      .values({ id, data: this.schema.parse(value) })
      .onConflictDoNothing()
      .returning({ id: this.table.id });
    if (inserted.length === 0) throw new Error("Document already exists");
  }

  async update(id: string, change: (current: T) => T | undefined): Promise<T> {
    assertSafeId(id);
    await this.ensureSchema();
    return this.db.transaction(async (tx) => {
      const [row] = await tx.select().from(this.table).where(eq(this.table.id, id)).for("update");
      if (!row) throw notFound();
      const current = this.parse(row.data);
      // A throw from `change` rolls the transaction back.
      const next = change(structuredClone(current));
      if (next === undefined) return current;
      await tx
        .update(this.table)
        .set({ data: this.schema.parse(next), updatedAt: new Date() })
        .where(eq(this.table.id, id));
      return next;
    });
  }

  async remove(id: string): Promise<void> {
    assertSafeId(id);
    await this.ensureSchema();
    await this.db.delete(this.table).where(eq(this.table.id, id));
  }
}
