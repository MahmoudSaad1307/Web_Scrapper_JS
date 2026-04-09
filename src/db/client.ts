import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { env } from "../schemas/configSchema.js";

const client = createClient({
  url: env.SCRAPER_DB_URL
});

export const db = drizzle(client);

export async function ensureDbSchema(): Promise<void> {
  await client.execute(`
    CREATE TABLE IF NOT EXISTS history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      url TEXT NOT NULL,
      status_code INTEGER,
      visited_at INTEGER NOT NULL,
      session_id TEXT
    );
  `);
  await client.execute(`
    CREATE TABLE IF NOT EXISTS extractions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      selector TEXT NOT NULL,
      source_url TEXT NOT NULL,
      data TEXT NOT NULL,
      extracted_at INTEGER NOT NULL,
      run_id TEXT
    );
  `);
  await client.execute(`
    CREATE TABLE IF NOT EXISTS runs (
      id TEXT PRIMARY KEY,
      script_file TEXT,
      status TEXT NOT NULL,
      started_at INTEGER NOT NULL,
      finished_at INTEGER,
      error TEXT
    );
  `);
}
