// Thin wrapper around fetch: JSON in, JSON out, API errors become ApiError.

export class ApiError extends Error {
  status: number
  code: string
  constructor(status: number, code: string, message: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

type ErrorBody = { error?: { code?: string; message?: string } }

export async function request<T>(
  path: string,
  init?: { method?: string; body?: unknown },
): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method: init?.method ?? 'GET',
    headers:
      init?.body !== undefined
        ? { 'Content-Type': 'application/json' }
        : undefined,
    body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
  })
  const data: unknown = await res.json().catch(() => null)
  if (!res.ok) {
    const error = (data as ErrorBody | null)?.error
    throw new ApiError(
      res.status,
      error?.code ?? 'UNKNOWN',
      error?.message ?? `Request failed (${res.status})`,
    )
  }
  return data as T
}
