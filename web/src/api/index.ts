import { request } from './client'
import type {
  EventDetail,
  EventSummary,
  MySignup,
  NewEvent,
  SignupResult,
} from './types'

export { ApiError } from './client'
export type * from './types'

export const api = {
  listEvents: () => request<EventSummary[]>('/events'),
  createEvent: (body: NewEvent) =>
    request<{ id: number }>('/events', { method: 'POST', body }),
  getEvent: (id: string) =>
    request<EventDetail>(`/events/${encodeURIComponent(id)}`),
  signUp: (eventId: number, body: { name: string; email: string }) =>
    request<SignupResult>(`/events/${eventId}/signups`, {
      method: 'POST',
      body,
    }),
  // The token always travels in the request body, never in a URL (A2)
  lookupSignup: (token: string) =>
    request<MySignup>('/signups/lookup', { method: 'POST', body: { token } }),
  cancelSignup: (token: string) =>
    request<{ status: 'cancelled'; promoted: boolean }>('/signups/cancel', {
      method: 'POST',
      body: { token },
    }),
}
