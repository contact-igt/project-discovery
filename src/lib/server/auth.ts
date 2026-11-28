import { createHmac, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

/**
 * Lightweight signed demo identity: an HttpOnly cookie holding a random owner id
 * and its HMAC. It is not user authentication. Knowing a session id is not
 * enough to read a session.
 */
export const OWNER_COOKIE = "ce_demo_owner";
/** Remembers the most recent session id so career pages can show personal fit. */
export const LATEST_SESSION_COOKIE = "ce_latest_session";

const sign = (value: string, secret: string) => createHmac("sha256", secret).update(value).digest("base64url");

export function createOwner(secret: string): { ownerId: string; token: string } {
  const ownerId = randomUUID();
  return { ownerId, token: `${ownerId}.${sign(ownerId, secret)}` };
}

export function verifyOwnerToken(token: string | undefined | null, secret: string): string | null {
  if (!token) return null;
  const [ownerId, signature, extra] = token.split(".");
  if (!ownerId || !signature || extra !== undefined) return null;
  const expected = Buffer.from(sign(ownerId, secret));
  const received = Buffer.from(signature);
  return expected.length === received.length && timingSafeEqual(expected, received) ? ownerId : null;
}

/** Uses SESSION_SECRET, or creates a random secret in the data directory. */
export function loadSecret(fromEnvironment: string | undefined, dataDirectory: string): string {
  if (fromEnvironment) {
    if (fromEnvironment.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters.");
    return fromEnvironment;
  }
  const file = path.join(dataDirectory, "session-secret");
  mkdirSync(dataDirectory, { recursive: true });
  try {
    writeFileSync(file, randomBytes(32).toString("hex"), { flag: "wx", mode: 0o600 });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
  }
  return readFileSync(file, "utf8").trim();
}
