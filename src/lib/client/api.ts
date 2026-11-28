import type { ErrorCode } from "@/lib/errors";

export class ApiError extends Error {
  constructor(
    readonly code: ErrorCode | "NETWORK_ERROR",
    message: string,
    readonly retryable: boolean,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function apiRequest<T>(url: string, init: { method?: "GET" | "POST" | "PATCH"; body?: unknown } = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: init.method ?? "GET",
      headers: init.body === undefined ? undefined : { "Content-Type": "application/json" },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      cache: "no-store",
    });
  } catch {
    throw new ApiError("NETWORK_ERROR", "Could not reach the server. Check your connection and retry.", true);
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    const error = data?.error;
    throw new ApiError(error?.code ?? "INTERNAL_ERROR", error?.message ?? "Something went wrong. Please retry.", error?.retryable ?? true);
  }
  return data as T;
}
