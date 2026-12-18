import pg from 'pg'
import { createApp } from './app.js'
import { loadConfig } from './config.js'
import { migrate } from './db/migrate.js'
import { seed } from './db/seed.js'

const config = loadConfig()
const pool = new pg.Pool({ connectionString: config.databaseUrl })

const applied = await migrate(pool)
if (applied.length) console.log(`Applied migrations: ${applied.join(', ')}`)

if (await seed(pool)) console.log('Seeded demo events')

const app = createApp(pool, { webDist: config.webDist })
app.listen(config.port, () => console.log(`Seats listening on :${config.port}`))
