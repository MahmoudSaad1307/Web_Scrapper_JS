import { desc, eq } from "drizzle-orm";
import { db, ensureDbSchema } from "./client.js";
import { extractions, history, runs } from "./schema.js";

export async function insertHistory(
  url: string,
  statusCode: number | null,
  sessionId?: string
): Promise<void> {
  await ensureDbSchema();
  await db.insert(history).values({
    url,
    statusCode,
    visitedAt: new Date(),
    sessionId
  });
}

export async function listHistory(): Promise<
  Array<{ url: string; statusCode: number | null; visitedAt: Date }>
> {
  await ensureDbSchema();
  return db
    .select({
      url: history.url,
      statusCode: history.statusCode,
      visitedAt: history.visitedAt
    })
    .from(history)
    .orderBy(desc(history.visitedAt))
    .limit(200);
}

export async function insertExtraction(
  selector: string,
  sourceUrl: string,
  data: string,
  runId?: string
): Promise<void> {
  await ensureDbSchema();
  await db.insert(extractions).values({
    selector,
    sourceUrl,
    data,
    extractedAt: new Date(),
    runId
  });
}

export async function createRun(id: string, scriptFile: string): Promise<void> {
  await ensureDbSchema();
  await db.insert(runs).values({
    id,
    scriptFile,
    status: "running",
    startedAt: new Date()
  });
}

export async function completeRun(id: string): Promise<void> {
  await ensureDbSchema();
  await db
    .update(runs)
    .set({ status: "completed", finishedAt: new Date(), error: null })
    .where(eq(runs.id, id));
}

export async function failRun(id: string, message: string): Promise<void> {
  await ensureDbSchema();
  await db
    .update(runs)
    .set({ status: "failed", finishedAt: new Date(), error: message })
    .where(eq(runs.id, id));
}
