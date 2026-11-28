export type ErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "SESSION_EXPIRED"
  | "STALE_REVISION"
  | "ALREADY_SUBMITTED"
  | "PROCESSING"
  | "NOT_COMPLETE"
  | "AI_UNAVAILABLE"
  | "NOT_CONFIGURED"
  | "INTERNAL_ERROR";

const STATUS: Record<ErrorCode, number> = {
  VALIDATION_ERROR: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  SESSION_EXPIRED: 410,
  STALE_REVISION: 409,
  ALREADY_SUBMITTED: 409,
  PROCESSING: 409,
  NOT_COMPLETE: 409,
  AI_UNAVAILABLE: 503,
  NOT_CONFIGURED: 503,
  INTERNAL_ERROR: 500,
};

/** An error whose message is safe to show to the user. */
export class AppError extends Error {
  readonly isAppError = true;
  readonly status: number;
  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly retryable = false,
  ) {
    super(message);
    this.name = "AppError";
    this.status = STATUS[code];
  }
}

/**
 * Use this instead of `instanceof`: Next.js can build pages and route handlers
 * as separate bundles, so a shared service may throw "another copy" of the class.
 */
export function isAppError(error: unknown): error is AppError {
  return error instanceof Error && (error as Partial<AppError>).isAppError === true;
}
