import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as startRoute } from "@/app/api/assessment/start/route";
import { silentLogger } from "@/lib/logger";
import { setContainerForTests } from "@/lib/server/container";
import { readEnvironment } from "@/lib/server/env";
import { openStorage } from "@/lib/server/storage";
import { FileDocumentStore } from "@/repositories/json-store";
import { PostgresDocumentStore } from "@/repositories/postgres-store";
import { PERSONAS } from "@tests/fixtures/personas";

const secret = "a-test-secret-a-test-secret-a-test-0001";
// Connections are opened lazily, so no server is contacted here.
const url = "postgres://user:password@localhost:1/none";

describe("storage selection", () => {
  let directory = "";
  afterEach(async () => {
    vi.unstubAllEnvs();
    setContainerForTests(undefined);
    if (directory) await rm(directory, { recursive: true, force: true });
  });

  it("uses local files when there is no database", async () => {
    directory = await mkdtemp(path.join(tmpdir(), "career-explorer-"));
    const storage = openStorage(readEnvironment({ DATA_DIR: directory }), silentLogger);
    expect(storage.repositories.sessions).toBeInstanceOf(FileDocumentStore);
    expect(storage.secret.length).toBeGreaterThanOrEqual(32);
  });

  it("uses PostgreSQL for either variable name, without touching the disk", () => {
    for (const name of ["DATABASE_URL", "POSTGRES_URL"]) {
      const env = readEnvironment({ [name]: url, SESSION_SECRET: secret, VERCEL: "1", DATA_DIR: "/dev/null/never" });
      expect(openStorage(env, silentLogger).repositories.sessions).toBeInstanceOf(PostgresDocumentStore);
    }
  });

  it("explains incomplete setup instead of writing to a read-only disk", () => {
    const open = (source: Record<string, string>) => () => openStorage(readEnvironment(source), silentLogger);
    expect(open({ VERCEL: "1" })).toThrow(/DATABASE_URL/);
    expect(open({ VERCEL: "1", SESSION_SECRET: secret })).toThrow(/DATABASE_URL/);
    expect(open({ DATABASE_URL: url })).toThrow(/SESSION_SECRET/);
    expect(open({ DATABASE_URL: url, SESSION_SECRET: "short" })).toThrow(/SESSION_SECRET/);
  });

  it("returns a clear 503 from the API when the host is not set up", async () => {
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("DATABASE_URL", "");
    vi.stubEnv("POSTGRES_URL", "");
    const response = await startRoute(
      new Request("http://localhost/api/assessment/start", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(PERSONAS.undecided.context),
      }),
    );
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ error: { code: "NOT_CONFIGURED", message: expect.stringContaining("DATABASE_URL") } });
  });
});
