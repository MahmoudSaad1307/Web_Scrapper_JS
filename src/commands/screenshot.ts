import { ScraperError } from "../core/errors.js";
import { withCommandContext, type CommandCommonOptions } from "../core/runtime.js";

interface ScreenshotCommandOptions extends CommandCommonOptions {
  fullPage?: boolean;
  output?: string;
  format?: "png" | "jpeg";
}

export async function screenshotCommand(options: ScreenshotCommandOptions): Promise<void> {
  await withCommandContext(options, async ({ scraperService, state }) => {
    if (!state.currentUrl) {
      throw new ScraperError("No current URL in state", "SESSION_EXPIRED");
    }
    await scraperService.navigate(state.currentUrl, { timeout: options.timeout });
    const output = await scraperService.screenshot({
      fullPage: options.fullPage,
      output: options.output,
      format: options.format
    });
    process.stdout.write(`${output}\n`);
  });
}
