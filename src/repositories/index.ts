import path from "node:path";
import { roadmapSchema, type Roadmap } from "@/contracts/roadmap";
import { sessionSchema, type Session } from "@/contracts/session";
import { FileDocumentStore, MemoryDocumentStore, type DocumentStore } from "./json-store";

/**
 * Persistence boundary. A PostgreSQL + Drizzle version only needs to implement
 * these two interfaces; `update` maps to a transaction with a row lock.
 * Domain operations (drafts, batch commits, results, reset) are pure functions
 * in `modules/sessions`, applied through `update`.
 */
export type SessionRepository = DocumentStore<Session>;
export type RoadmapRepository = DocumentStore<Roadmap>;

export interface Repositories {
  sessions: SessionRepository;
  roadmaps: RoadmapRepository;
}

export function fileRepositories(dataDirectory: string): Repositories {
  return {
    sessions: new FileDocumentStore<Session>(path.join(dataDirectory, "sessions"), sessionSchema),
    roadmaps: new FileDocumentStore<Roadmap>(path.join(dataDirectory, "roadmaps"), roadmapSchema),
  };
}

export function memoryRepositories(): Repositories {
  return { sessions: new MemoryDocumentStore<Session>(), roadmaps: new MemoryDocumentStore<Roadmap>() };
}
