import { isAxiosError } from 'axios'

type ApiErrorBody = {
  error?: {
    code?: string
    message?: string
    details?: unknown
  }
  detail?: string
}

const statusMessages: Record<number, string> = {
  400: 'A solicitação contém dados inválidos.',
  401: 'Sua sessão expirou. Entre novamente.',
  403: 'Você não tem permissão para realizar esta ação.',
  404: 'O registro solicitado não foi encontrado.',
  409: 'Esta alteração conflita com o estado atual dos dados.',
  422: 'Confira os campos informados.',
}

export class ApiError extends Error {
  status: number | undefined
  code: string | undefined
  details: unknown
  issues: Array<{ location: string; message: string }>

  constructor(
    message: string,
    status?: number,
    code?: string,
    details?: unknown,
    issues: Array<{ location: string; message: string }> = [],
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
    this.issues = issues
  }
}

export function normalizeApiError(error: unknown): ApiError {
  if (!isAxiosError<ApiErrorBody>(error)) {
    return new ApiError(
      error instanceof Error ? error.message : 'Algo deu errado.',
    )
  }

  const status = error.response?.status
  const body = error.response?.data
  const message = body?.error?.message ?? body?.detail

  return new ApiError(
    message ?? (status ? statusMessages[status] : undefined) ?? error.message,
    status,
    body?.error?.code,
    body?.error?.details,
  )
}

export function getErrorMessage(error: unknown, fallback = 'Algo deu errado.') {
  const normalized = normalizeApiError(error)
  return normalized.message || fallback
}

export function isUnauthorizedError(error: unknown) {
  return (
    (error instanceof ApiError && error.status === 401) ||
    (isAxiosError(error) && error.response?.status === 401)
  )
}

export type ParsedApiError = {
  status: number | null
  code: string | null
  message: string
  issues: Array<{ location: string; message: string }>
}

type RawIssue = { location?: unknown; path?: unknown; message?: unknown }

type RawBody = {
  detail?: unknown
  code?: unknown
  message?: unknown
  errors?: unknown
  error?: { code?: unknown; message?: unknown; details?: unknown } | null
}

function text(value: unknown) {
  return typeof value === 'string' && value !== '' ? value : null
}

function readIssues(raw: unknown): ParsedApiError['issues'] {
  if (!Array.isArray(raw)) return []

  return (raw as RawIssue[]).flatMap((item) => {
    const message = text(item.message)
    if (message === null) return []

    const place = item.location ?? item.path
    const location = Array.isArray(place)
      ? place.filter((part) => part !== 'body').join('.')
      : (text(place) ?? '')

    return [{ location, message }]
  })
}

// Reads the error bodies the backend sends: `{ error: { code, message, details[] } }`
// for validation, `{ detail }` for authentication, and the flat
// `{ code, message, errors[] }`. The message is written for the manager and is
// shown as received.
export function parseApiError(
  error: unknown,
  fallback = 'Não foi possível concluir a operação. Tente novamente.',
): ParsedApiError {
  if (error instanceof ApiError) {
    return {
      status: error.status ?? null,
      code: error.code ?? null,
      message: error.message || fallback,
      issues: error.issues,
    }
  }

  if (!isAxiosError<RawBody>(error)) {
    return { status: null, code: null, message: fallback, issues: [] }
  }

  if (!error.response) {
    return {
      status: null,
      code: null,
      message: 'Não foi possível conectar ao servidor.',
      issues: [],
    }
  }

  const body = error.response.data as RawBody | undefined

  return {
    status: error.response.status,
    code: text(body?.error?.code) ?? text(body?.code),
    message:
      text(body?.error?.message) ??
      text(body?.message) ??
      text(body?.detail) ??
      fallback,
    issues: readIssues(body?.error?.details ?? body?.errors),
  }
}
