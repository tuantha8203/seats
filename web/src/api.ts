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

async function request<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method: init?.method ?? 'GET',
    headers: init?.body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
  })
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    throw new ApiError(res.status, data?.error?.code ?? 'UNKNOWN', data?.error?.message ?? `Request failed (${res.status})`)
  }
  return data as T
}

export type EventSummary = {
  id: number
  title: string
  startsAt: string
  capacity: number
  seatsLeft: number
  waitlistCount: number
}

export type NewEvent = { title: string; startsAt: string; capacity: number }

export type EventDetail = {
  id: number
  title: string
  startsAt: string
  capacity: number
  seatsLeft: number
  isPast: boolean
  attendees: { name: string }[]
  waitlist: { name: string; position: number }[]
}

export type SignupResult = {
  signupId: number
  status: 'confirmed' | 'waitlisted'
  position: number | null
  token: string
}

export type MySignup = {
  signupId: number
  name: string
  status: 'confirmed' | 'waitlisted' | 'cancelled'
  position: number | null
  event: { id: number; title: string; startsAt: string; isPast: boolean }
}

export const api = {
  listEvents: () => request<EventSummary[]>('/events'),
  createEvent: (body: NewEvent) => request<{ id: number }>('/events', { method: 'POST', body }),
  getEvent: (id: string) => request<EventDetail>(`/events/${encodeURIComponent(id)}`),
  signUp: (eventId: number, body: { name: string; email: string }) =>
    request<SignupResult>(`/events/${eventId}/signups`, { method: 'POST', body }),
  // The token always travels in the request body, never in a URL (A2)
  lookupSignup: (token: string) => request<MySignup>('/signups/lookup', { method: 'POST', body: { token } }),
  cancelSignup: (token: string) =>
    request<{ status: 'cancelled'; promoted: boolean }>('/signups/cancel', { method: 'POST', body: { token } }),
}
