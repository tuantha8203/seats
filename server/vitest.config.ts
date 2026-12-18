import { defineConfig } from 'vitest/config'

// Load ../.env so tests get TEST_DATABASE_URL (Node 21.7+)
try {
  process.loadEnvFile('../.env')
} catch {
  // no .env: rely on variables already set in the shell
}

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    fileParallelism: false, // test files share one database
    testTimeout: 15_000,
  },
})
