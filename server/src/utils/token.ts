import { createHash, randomBytes } from 'node:crypto'

/** A random 256-bit secret. Shown to the attendee once, never stored (A2). */
export const createToken = () => randomBytes(32).toString('base64url')

/** What we store instead of the token itself. */
export const hashToken = (token: string) =>
  createHash('sha256').update(token).digest('hex')
