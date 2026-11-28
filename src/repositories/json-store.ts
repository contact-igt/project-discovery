import { randomUUID } from "node:crypto";
import { mkdir, open, readFile, readdir, rename, rm, stat } from "node:fs/promises";
import path from "node:path";
import type { z } from "zod";
import { AppError, isAppError } from "@/lib/errors";

/** Minimal document store. Implement this (or the repositories) with a database later. */
export interface DocumentStore<T> {
  read(id: string): Promise<T | null>;
  /** Fails if the id already exists. */
  insert(id: string, value: T): Promise<void>;
  /**
   * Atomic read-modify-write. Returning `undefined` from `change` leaves the
   * document untouched. A thrown error aborts without writing.
   */
  update(id: string, change: (current: T) => T | undefined): Promise<T>;
  remove(id: string): Promise<void>;
}

/** Runs tasks for the same key one at a time within this process. */
export class KeyedMutex {
  private readonly tails = new Map<string, Promise<unknown>>();

  async run<T>(key: string, task: () => Promise<T>): Promise<T> {
    const previous = this.tails.get(key) ?? Promise.resolve();
    const next = previous.catch(() => {}).then(task);
    this.tails.set(key, next);
    try {
      return await next;
    } finally {
      if (this.tails.get(key) === next) this.tails.delete(key);
    }
  }
}

export const notFound = () => new AppError("NOT_FOUND", "That record does not exist.");

const SAFE_ID = /^[A-Za-z0-9_-]{1,80}$/;

/** Ids become file names and database keys, so anything unusual is treated as missing. */
export function assertSafeId(id: string): void {
  if (!SAFE_ID.test(id)) throw notFound();
}

export class MemoryDocumentStore<T> implements DocumentStore<T> {
  private readonly items = new Map<string, T>();
  private readonly mutex = new KeyedMutex();

  async read(id: string): Promise<T | null> {
    const item = this.items.get(id);
    return item === undefined ? null : structuredClone(item);
  }

  async insert(id: string, value: T): Promise<void> {
    if (this.items.has(id)) throw new Error("Document already exists");
    this.items.set(id, structuredClone(value));
  }

  update(id: string, change: (current: T) => T | undefined): Promise<T> {
    return this.mutex.run(id, async () => {
      const current = await this.read(id);
      if (current === null) throw notFound();
      const next = change(current);
      if (next === undefined) return (await this.read(id))!;
      this.items.set(id, structuredClone(next));
      return structuredClone(next);
    });
  }

  async remove(id: string): Promise<void> {
    this.items.delete(id);
  }
}

const STALE_LOCK_MS = 30_000;

/**
 * One JSON file per document. Writes go to a temporary file that is flushed and
 * renamed over the original, and a lock directory guards updates from other
 * processes. For local prototypes only: serverless hosts have no durable disk.
 */
export class FileDocumentStore<T> implements DocumentStore<T> {
  private readonly mutex = new KeyedMutex();

  constructor(
    private readonly directory: string,
    private readonly schema: z.ZodType<T>,
  ) {}

  private file(id: string): string {
    assertSafeId(id);
    return path.join(this.directory, `${id}.json`);
  }

  async read(id: string): Promise<T | null> {
    try {
      return this.schema.parse(JSON.parse(await readFile(this.file(id), "utf8")));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      if (isAppError(error)) throw error;
      throw new AppError("INTERNAL_ERROR", "Saved data could not be read.");
    }
  }

  private async write(id: string, value: T): Promise<void> {
    await mkdir(this.directory, { recursive: true });
    const target = this.file(id);
    const temporary = `${target}.${randomUUID()}.tmp`;
    const handle = await open(temporary, "wx", 0o600);
    try {
      await handle.writeFile(JSON.stringify(this.schema.parse(value)), "utf8");
      await handle.sync();
    } finally {
      await handle.close();
    }
    await rename(temporary, target);
  }

  private async withLock<R>(id: string, task: () => Promise<R>): Promise<R> {
    return this.mutex.run(id, async () => {
      await mkdir(this.directory, { recursive: true });
      const lock = `${this.file(id)}.lock`;
      for (let attempt = 0; ; attempt += 1) {
        try {
          await mkdir(lock);
          break;
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
          const age = await stat(lock).then((s) => Date.now() - s.mtimeMs, () => 0);
          if (age > STALE_LOCK_MS) await rm(lock, { recursive: true, force: true });
          else if (attempt > 200) throw new AppError("PROCESSING", "This record is busy. Try again.", true);
          else await new Promise((resolve) => setTimeout(resolve, 25));
        }
      }
      try {
        return await task();
      } finally {
        await rm(lock, { recursive: true, force: true });
      }
    });
  }

  insert(id: string, value: T): Promise<void> {
    return this.withLock(id, async () => {
      if ((await this.read(id)) !== null) throw new Error("Document already exists");
      await this.write(id, value);
    });
  }

  update(id: string, change: (current: T) => T | undefined): Promise<T> {
    return this.withLock(id, async () => {
      const current = await this.read(id);
      if (current === null) throw notFound();
      const next = change(current);
      if (next === undefined) return (await this.read(id))!;
      await this.write(id, next);
      return next;
    });
  }

  remove(id: string): Promise<void> {
    return this.withLock(id, () => rm(this.file(id), { force: true }));
  }

  async ids(): Promise<string[]> {
    const names = await readdir(this.directory).catch(() => [] as string[]);
    return names.filter((n) => n.endsWith(".json")).map((n) => n.slice(0, -5));
  }
}
