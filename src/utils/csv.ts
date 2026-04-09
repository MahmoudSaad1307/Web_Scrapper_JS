import csvWriter from "csv-write-stream";
import { createWriteStream } from "node:fs";

export async function writeCsvStream(
  filePath: string,
  rows: Array<Record<string, unknown>>,
  append = false
): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const writer = csvWriter({
      sendHeaders: !append
    });
    const stream = createWriteStream(filePath, { flags: append ? "a" : "w" });
    writer.on("error", reject);
    stream.on("error", reject);
    stream.on("finish", resolve);
    writer.pipe(stream);
    for (const row of rows) {
      writer.write(row);
    }
    writer.end();
  });
}
