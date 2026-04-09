import { listHistory } from "../db/queries.js";

export async function historyCommand(): Promise<void> {
  const rows = await listHistory();
  const lines = [
    "URL\tTIMESTAMP\tSTATUS",
    ...rows.map(
      (row) =>
        `${row.url}\t${new Date(row.visitedAt).toISOString()}\t${row.statusCode ?? ""}`
    )
  ];
  process.stdout.write(`${lines.join("\n")}\n`);
}
