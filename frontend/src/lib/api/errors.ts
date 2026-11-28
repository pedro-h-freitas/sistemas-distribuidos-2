import { isAxiosError } from "axios";

export class ApiError extends Error {
  status: number | undefined;
  code: string | undefined;
  details: unknown;
  issues: Array<{ location: string; message: string }>;

  constructor(
    message: string,
    status?: number,
    code?: string,
    details?: unknown,
    issues: Array<{ location: string; message: string }> = [],
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
    this.issues = issues;
  }
}

export function normalizeApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  const parsed = parseApiError(error);
  return new ApiError(
    parsed.message,
    parsed.status ?? undefined,
    parsed.code ?? undefined,
    undefined,
    parsed.issues,
  );
}

export function getErrorMessage(error: unknown, fallback = "Algo deu errado.") {
  const normalized = normalizeApiError(error);
  return normalized.message || fallback;
}

export function isUnauthorizedError(error: unknown) {
  return (
    (error instanceof ApiError && error.status === 401) ||
    (isAxiosError(error) && error.response?.status === 401)
  );
}

export type ParsedApiError = {
  status: number | null;
  code: string | null;
  message: string;
  issues: Array<{ location: string; message: string }>;
};

type RawIssue = { location?: unknown; path?: unknown; message?: unknown };

type RawBody = {
  detail?: unknown;
  code?: unknown;
  message?: unknown;
  errors?: unknown;
  error?: { code?: unknown; message?: unknown; details?: unknown } | null;
};

function text(value: unknown) {
  return typeof value === "string" && value !== "" ? value : null;
}

function readIssues(raw: unknown): ParsedApiError["issues"] {
  if (!Array.isArray(raw)) return [];

  return (raw as RawIssue[]).flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const message = text(item.message);
    if (message === null) return [];

    const place = item.location ?? item.path;
    const location = Array.isArray(place)
      ? place.filter((part) => part !== "body").join(".")
      : (text(place) ?? "");

    return [{ location, message }];
  });
}

// Reads the error bodies the backend sends: `{ error: { code, message, details[] } }`
// for validation, `{ detail }` for authentication, and the flat
// `{ code, message, errors[] }`. The message is written for the manager and is
// shown as received.
export function parseApiError(
  error: unknown,
  fallback = "Não foi possível concluir a operação. Tente novamente.",
): ParsedApiError {
  if (error instanceof ApiError) {
    return {
      status: error.status ?? null,
      code: error.code ?? null,
      message: error.message || fallback,
      issues: error.issues,
    };
  }

  if (!isAxiosError<RawBody>(error)) {
    return {
      status: null,
      code: null,
      message: error instanceof Error ? error.message : fallback,
      issues: [],
    };
  }

  if (!error.response) {
    return {
      status: null,
      code: null,
      message: "Não foi possível conectar ao servidor.",
      issues: [],
    };
  }

  const body = error.response.data as RawBody | undefined;

  return {
    status: error.response.status,
    code: text(body?.error?.code) ?? text(body?.code),
    message:
      text(body?.error?.message) ??
      text(body?.message) ??
      text(body?.detail) ??
      fallback,
    issues: readIssues(body?.error?.details ?? body?.errors),
  };
}
