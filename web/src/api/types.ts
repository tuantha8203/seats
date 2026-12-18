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
