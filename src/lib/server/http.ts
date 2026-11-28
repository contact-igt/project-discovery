import "server-only";
import { z } from "zod";
import { AppError, isAppError } from "@/lib/errors";
import { OWNER_COOKIE, verifyOwnerToken } from "./auth";
import { getContainer } from "./container";

const MAX_BODY_BYTES = 32 * 1024;

export function json(data: unknown, init?: ResponseInit): Response {
  const response = Response.json(data, init);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

/** A short code such as "EROFS" or a Postgres code, from the error or its cause. */
function machineCode(error: unknown): string | undefined {
  const { code, cause } = (error ?? {}) as { code?: unknown; cause?: { code?: unknown } };
  const found = code ?? cause?.code;
  return typeof found === "string" && /^[A-Z0-9_]{1,32}$/.test(found) ? found : undefined;
}

/** Wraps a route handler so every failure returns the same safe error shape. */
export async function handle(task: () => Promise<Response>): Promise<Response> {
  try {
    return await task();
  } catch (error) {
    if (isAppError(error)) {
      return json({ error: { code: error.code, message: error.message, retryable: error.retryable } }, { status: error.status });
    }
    // The error itself may contain request data, so only its type and machine code are logged.
    console.error(JSON.stringify({ event: "unhandled_error", type: error instanceof Error ? error.name : "unknown", code: machineCode(error) }));
    return json({ error: { code: "INTERNAL_ERROR", message: "Something went wrong. Please try again.", retryable: true } }, { status: 500 });
  }
}

export function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=");
  }
  return null;
}

export function optionalOwner(request: Request): string | null {
  return verifyOwnerToken(readCookie(request, OWNER_COOKIE), getContainer().secret);
}

export function requireOwner(request: Request): string {
  const owner = optionalOwner(request);
  if (!owner) throw new AppError("UNAUTHORIZED", "Start an assessment in this browser first.");
  return owner;
}

/** Blocks cross-site writes. SameSite cookies are the first line of defence. */
export function assertSameOrigin(request: Request): void {
  const origin = request.headers.get("origin");
  if (request.headers.get("sec-fetch-site") === "cross-site") throw new AppError("FORBIDDEN", "Cross-site requests are not allowed.");
  if (!origin) return;
  const host = request.headers.get("host") ?? new URL(request.url).host;
  let originHost: string | null = null;
  try {
    originHost = new URL(origin).host;
  } catch {
    originHost = null;
  }
  if (originHost !== host) throw new AppError("FORBIDDEN", "Cross-site requests are not allowed.");
}

export async function parseBody<S extends z.ZodType>(request: Request, schema: S): Promise<z.infer<S>> {
  if (!request.headers.get("content-type")?.includes("application/json")) {
    throw new AppError("VALIDATION_ERROR", "Send the request as JSON.");
  }
  const text = await request.text();
  if (Buffer.byteLength(text) > MAX_BODY_BYTES) throw new AppError("VALIDATION_ERROR", "The request is too large.");
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new AppError("VALIDATION_ERROR", "The request body is not valid JSON.");
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new AppError("VALIDATION_ERROR", issue ? `${issue.path.join(".") || "request"}: ${issue.message}` : "Invalid request.");
  }
  return parsed.data;
}

export function parseParam(value: string, schema: z.ZodType<string>): string {
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw new AppError("NOT_FOUND", "That record does not exist.");
  return parsed.data;
}

export const sessionIdParam = z.uuid();
export const roadmapIdParam = z.string().regex(/^rm_[a-f0-9]{32}$/);
export const careerIdParam = z.string().regex(/^[a-z0-9-]{1,64}$/);
