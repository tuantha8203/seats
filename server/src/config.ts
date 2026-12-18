import { z } from 'zod'

const envSchema = z.object({
  DATABASE_URL: z.string('is required').min(1, 'is required'),
  PORT: z.coerce.number().int().min(1).max(65_535).default(3000),
  WEB_DIST: z.string().default('../web/dist'),
})

/** Read the environment once at startup; throw a clear error if it is unusable. */
export function loadConfig(env: NodeJS.ProcessEnv = process.env) {
  const result = envSchema.safeParse(env)
  if (!result.success) {
    const problems = result.error.issues
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .join('; ')
    throw new Error(`Invalid environment: ${problems}`)
  }
  const { DATABASE_URL, PORT, WEB_DIST } = result.data
  return { databaseUrl: DATABASE_URL, port: PORT, webDist: WEB_DIST }
}
