import { jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";

const documents = (name: string) =>
  pgTable(name, {
    id: text("id").primaryKey(),
    data: jsonb("data").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  });

export const sessionsTable = documents("career_explorer_sessions");
export const roadmapsTable = documents("career_explorer_roadmaps");
export type DocumentTable = typeof sessionsTable;
