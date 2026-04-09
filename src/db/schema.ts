import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const history = sqliteTable("history", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  url: text("url").notNull(),
  statusCode: integer("status_code"),
  visitedAt: integer("visited_at", { mode: "timestamp" }).notNull(),
  sessionId: text("session_id")
});

export const extractions = sqliteTable("extractions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  selector: text("selector").notNull(),
  sourceUrl: text("source_url").notNull(),
  data: text("data").notNull(),
  extractedAt: integer("extracted_at", { mode: "timestamp" }).notNull(),
  runId: text("run_id")
});

export const runs = sqliteTable("runs", {
  id: text("id").primaryKey(),
  scriptFile: text("script_file"),
  status: text("status").notNull(),
  startedAt: integer("started_at", { mode: "timestamp" }).notNull(),
  finishedAt: integer("finished_at", { mode: "timestamp" }),
  error: text("error")
});
