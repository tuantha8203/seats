import { z } from 'zod'
import { AppError } from './errors.js'

export const createEventSchema = z.object({
  title: z.string().trim().min(1, 'Title is required'),
  startsAt: z.iso
    .datetime({ offset: true, error: 'startsAt must be an ISO date-time' })
    .refine(
      (s) => new Date(s).getTime() > Date.now(),
      'startsAt must be in the future',
    ),
  capacity: z.number().int().min(1).max(1_000_000),
})
export type CreateEventInput = z.infer<typeof createEventSchema>

/** Parse `data` or throw a 400 VALIDATION_ERROR listing the problems. */
export function parse<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data)
  if (!result.success) {
    const message = result.error.issues
      .map((i) => `${i.path.join('.') || 'body'}: ${i.message}`)
      .join('; ')
    throw new AppError(400, 'VALIDATION_ERROR', message)
  }
  return result.data
}

/** Route ids must be positive integers; anything else is simply "not found". */
export function parseId(raw: string): number {
  if (!/^[1-9]\d{0,15}$/.test(raw))
    throw new AppError(404, 'NOT_FOUND', 'Not found')
  return Number(raw)
}

export const signupSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  email: z.string().trim().pipe(z.email('Email is not valid')),
})
export type SignupInput = z.infer<typeof signupSchema>

export const tokenSchema = z.object({
  token: z.string().min(1, 'token is required'),
})
