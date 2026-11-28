import type { z } from "zod";
import type { Logger } from "@/lib/logger";

export interface AIServiceConfig {
  timeoutMs: number;
  /** Extra attempts after the first. */
  maxRetries: number;
}

export class AIResponseError extends Error {
  constructor(readonly reason: "timeout" | "invalid_response" | "provider_error") {
    super(`AI request failed: ${reason}`);
    this.name = "AIResponseError";
  }
}

/** Claims a response must never make, whichever provider wrote it. */
const UNSAFE_CLAIMS = /\bguarantee|\bwill (?:definitely|certainly) (?:succeed|get)|\bprobability of success|\b100% (?:placement|success)|\bsalary of\b|https?:\/\//i;

export function containsUnsafeClaim(value: unknown): boolean {
  if (typeof value === "string") return UNSAFE_CLAIMS.test(value);
  if (Array.isArray(value)) return value.some(containsUnsafeClaim);
  if (value && typeof value === "object") return Object.values(value).some(containsUnsafeClaim);
  return false;
}

function withTimeout<T>(run: (signal: AbortSignal) => Promise<T>, ms: number): Promise<T> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new AIResponseError("timeout"));
    }, ms);
  });
  return Promise.race([run(controller.signal), timeout]).finally(() => clearTimeout(timer));
}

/**
 * Calls a provider with a time limit and a bounded number of retries, and only
 * returns output that passes the schema and the extra checks.
 */
export async function guardedCall<T>(options: {
  task: string;
  config: AIServiceConfig;
  logger: Logger;
  sessionId?: string;
  schema: z.ZodType<T>;
  run: (signal: AbortSignal) => Promise<unknown>;
  check?: (value: T) => boolean;
}): Promise<T> {
  let failure = new AIResponseError("provider_error");
  for (let attempt = 0; attempt <= options.config.maxRetries; attempt += 1) {
    try {
      const raw = await withTimeout(options.run, options.config.timeoutMs);
      const parsed = options.schema.safeParse(raw);
      if (!parsed.success || containsUnsafeClaim(parsed.data) || options.check?.(parsed.data) === false) {
        throw new AIResponseError("invalid_response");
      }
      return parsed.data;
    } catch (error) {
      failure = error instanceof AIResponseError ? error : new AIResponseError("provider_error");
      options.logger("ai_attempt_failed", {
        sessionId: options.sessionId,
        code: `${options.task}:${failure.reason}`,
        counts: { attempt },
      });
    }
  }
  throw failure;
}

