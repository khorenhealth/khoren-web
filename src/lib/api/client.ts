import { getAccessToken } from "./session";

export type FieldErrors = Record<string, string[]>;

export class ApiError extends Error {
  readonly status: number;
  readonly data: unknown;
  readonly errors: FieldErrors;

  constructor(
    message: string,
    status: number,
    data: unknown,
    errors: FieldErrors = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
    this.errors = errors;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

type ApiInit = Omit<RequestInit, "body"> & {
  body?: unknown;
  token?: string | null;
};

function getApiBaseUrl() {
  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "");

  if (!baseUrl) {
    throw new Error("NEXT_PUBLIC_API_BASE_URL is not set.");
  }

  return baseUrl;
}

function resolveUrl(path: string) {
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${getApiBaseUrl()}${normalizedPath}`;
}

async function readBody(response: Response) {
  if (response.status === 204) return undefined;

  const text = await response.text();
  if (!text) return undefined;

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return text;

  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

function errorMessage(data: unknown, fallback: string) {
  if (typeof data === "string" && data) return data;

  if (data && typeof data === "object") {
    if ("message" in data && typeof data.message === "string" && data.message) {
      return data.message;
    }

    if ("error" in data && typeof data.error === "string" && data.error) {
      return data.error;
    }
  }

  return fallback || "Request failed";
}

function fieldErrors(data: unknown): FieldErrors {
  if (!data || typeof data !== "object" || !("errors" in data)) return {};

  const errors = data.errors;
  if (!errors || typeof errors !== "object") return {};

  const parsed: FieldErrors = {};

  for (const [field, value] of Object.entries(errors)) {
    if (typeof value === "string" && value) {
      parsed[field] = [value];
      continue;
    }

    if (!Array.isArray(value)) continue;

    const messages = value.filter(
      (item): item is string => typeof item === "string" && item.length > 0,
    );
    if (messages.length > 0) parsed[field] = messages;
  }

  return parsed;
}

export async function api<T>(path: string, init: ApiInit = {}): Promise<T> {
  const { body, token, headers, ...rest } = init;
  const requestHeaders = new Headers(headers);

  if (
    body !== undefined &&
    !(body instanceof FormData) &&
    !requestHeaders.has("Content-Type")
  ) {
    requestHeaders.set("Content-Type", "application/json");
  }

  if (!requestHeaders.has("Accept")) {
    requestHeaders.set("Accept", "application/json");
  }

  const bearer = token === undefined ? getAccessToken() : token;
  if (bearer && !requestHeaders.has("Authorization")) {
    requestHeaders.set("Authorization", `Bearer ${bearer}`);
  }

  const response = await fetch(resolveUrl(path), {
    ...rest,
    headers: requestHeaders,
    body:
      body === undefined
        ? undefined
        : body instanceof FormData
          ? body
          : JSON.stringify(body),
  });

  const data = await readBody(response);

  if (!response.ok) {
    throw new ApiError(
      errorMessage(data, response.statusText),
      response.status,
      data,
      fieldErrors(data),
    );
  }

  return data as T;
}
