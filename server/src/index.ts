import pg from 'pg'
import { createApp } from './app.js'
import { migrate } from './migrate.js'
import { seed } from './seed.js'

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })

const applied = await migrate(pool)
if (applied.length) console.log(`Applied migrations: ${applied.join(', ')}`)

if (await seed(pool)) console.log('Seeded demo events')

const app = createApp(pool, { webDist: process.env.WEB_DIST ?? '../web/dist' })
const port = Number(process.env.PORT ?? 3000)
app.listen(port, () => console.log(`Seats listening on :${port}`))