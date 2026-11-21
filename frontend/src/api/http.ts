import type {
  ApiErrorBody,
  ApiErrorDetail,
  ApiSuccess,
} from "../types/auth.types";

const API_URL: string =
  import.meta.env.VITE_API_URL ?? "http://localhost:3000/api/v1";

/** Every failed request becomes one of these, so the UI never parses raw responses. */
export class ApiRequestError extends Error {
  // (no constructor parameter properties: tsconfig has erasableSyntaxOnly)
  readonly status: number;
  readonly code: string;
  readonly details: ApiErrorDetail[];

  constructor(
    status: number,
    code: string,
    message: string,
    details: ApiErrorDetail[] = [],
  ) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function requestJson<TResponse>(
  path: string,
  init: RequestInit,
): Promise<TResponse> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      credentials: "include", // sends & receives the HttpOnly cookie (D1)
    });
  } catch {
    throw new ApiRequestError(0, "NETWORK_ERROR", "Cannot reach the server");
  }

  const payload = (await response.json().catch(() => null)) as
    | ApiSuccess<TResponse>
    | ApiErrorBody
    | null;

  if (!response.ok || payload === null || payload.success === false) {
    const error = payload && payload.success === false ? payload.error : null;
    throw new ApiRequestError(
      response.status,
      error?.code ?? "UNKNOWN_ERROR",
      error?.message ?? "Something went wrong",
      error?.details ?? [],
    );
  }

  return payload.data;
}

export function getJson<TResponse>(path: string): Promise<TResponse> {
  return requestJson<TResponse>(path, { method: "GET" });
}

export function postJson<TResponse>(
  path: string,
  body?: unknown,
): Promise<TResponse> {
  return requestJson<TResponse>(path, {
    method: "POST",
    ...(body !== undefined
      ? {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {}),
  });
}
