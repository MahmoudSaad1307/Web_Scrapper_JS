import { writeFile } from "node:fs/promises";
import { ScraperError } from "../core/errors.js";
import { withCommandContext, type CommandCommonOptions } from "../core/runtime.js";
import { insertExtraction } from "../db/queries.js";
import { writeCsvStream } from "../utils/csv.js";

interface CaptureCommandOptions extends CommandCommonOptions {
  output?: string;
  format?: "json" | "csv";
  waitFor?: string;
}

export async function captureCommand(
  selector: string,
  options: CaptureCommandOptions
): Promise<void> {
  await withCommandContext(options, async ({ scraperService, state, saveState }) => {
    if (!state.currentUrl) {
      throw new ScraperError("No current URL in state", "SESSION_EXPIRED");
    }
    await scraperService.navigate(state.currentUrl, { timeout: options.timeout });
    const data = await scraperService.capture(selector, {
      waitFor: options.waitFor,
      timeout: options.timeout
    });
    await insertExtraction(selector, state.currentUrl, JSON.stringify(data));
    await saveState({ ...state, lastCapture: data });

    if (options.output) {
      if ((options.format ?? "json") === "json") {
        await writeFile(options.output, JSON.stringify(data, null, 2), "utf-8");
      } else {
        const rows = data.map((item) => ({
          text: item.text,
          href: item.href ?? "",
          src: item.src ?? "",
          attributes: JSON.stringify(item.attributes)
        }));
        await writeCsvStream(options.output, rows, false);
      }
    } else {
      process.stdout.write(`${JSON.stringify(data, null, 2)}\n`);
    }
  });
}
