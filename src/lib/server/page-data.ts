import "server-only";
import { cookies } from "next/headers";
import { AppError, isAppError } from "@/lib/errors";
import { OWNER_COOKIE, verifyOwnerToken } from "./auth";
import { getContainer } from "./container";

export async function pageOwner(): Promise<string | null> {
  // Reading cookies first marks the page as per-request, so nothing is prerendered.
  const store = await cookies();
  return verifyOwnerToken(store.get(OWNER_COOKIE)?.value, getContainer().secret);
}

export type Loaded<T> = { ok: true; data: T } | { ok: false; error: AppError };

/** Runs an owner-protected lookup for a server page and returns expected failures as data. */
export async function loadForOwner<T>(task: (ownerId: string) => Promise<T>): Promise<Loaded<T>> {
  try {
    const owner = await pageOwner();
    if (!owner) return { ok: false, error: new AppError("UNAUTHORIZED", "Start an assessment in this browser first.") };
    return { ok: true, data: await task(owner) };
  } catch (error) {
    if (isAppError(error)) return { ok: false, error };
    throw error;
  }
}
