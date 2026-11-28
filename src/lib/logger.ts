import { createHash } from "node:crypto";

/**
 * Redacted application log. Only event names, counts, codes and a short hash of
 * ids are accepted, so names, answers and prompts cannot leak into logs.
 */
type LogValue = number | boolean | null | undefined;
type LogFields = Record<string, LogValue> & { session?: never };

export interface LogMeta {
  sessionId?: string;
  /** A fixed machine code such as an error code or AI task name. Never user text. */
  code?: string;
  counts?: LogFields;
}

export function redactId(id: string): string {
  return createHash("sha256").update(id).digest("hex").slice(0, 10);
}

export type Logger = (event: string, meta?: LogMeta) => void;

export const consoleLogger: Logger = (event, meta = {}) => {
  console.info(
    JSON.stringify({
      at: new Date().toISOString(),
      event,
      ...(meta.sessionId && { session: redactId(meta.sessionId) }),
      ...(meta.code && { code: meta.code }),
      ...meta.counts,
    }),
  );
};

export const silentLogger: Logger = () => {};
