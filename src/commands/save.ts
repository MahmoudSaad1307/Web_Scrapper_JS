import { writeFile } from "node:fs/promises";
import { StateManager } from "../core/stateManager.js";
import { writeCsvStream } from "../utils/csv.js";

interface SaveCommandOptions {
  format?: "json" | "csv";
  append?: boolean;
}

export async function saveCommand(output: string, options: SaveCommandOptions): Promise<void> {
  const stateManager = new StateManager();
  const state = await stateManager.load();
  const data = state.lastCapture ?? [];
  if ((options.format ?? "json") === "json") {
    await writeFile(output, JSON.stringify(data, null, 2), "utf-8");
  } else {
    const rows = data.map((item) => ({
      text: item.text,
      href: item.href ?? "",
      src: item.src ?? "",
      attributes: JSON.stringify(item.attributes)
    }));
    await writeCsvStream(output, rows, options.append ?? false);
  }
  process.stdout.write(`${output}\n`);
}
