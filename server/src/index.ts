import express from "express";
import path from "node:path";
import pg from "pg";

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const app = express();
app.use(express.json());

app.get("/api/health", async (_req, res) => {
  await pool.query("select 1");
  res.json({ ok: true });
});

// Serve the built React app in production
const webDist = path.resolve(process.env.WEB_DIST ?? "../web/dist");
app.use(express.static(webDist));
app.get("/{*splat}", (_req, res) => res.sendFile(path.join(webDist, "index.html")));

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => console.log(`Seats listening on :${port}`));