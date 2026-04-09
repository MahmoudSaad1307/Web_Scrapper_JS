import { ScraperError } from "../core/errors.js";
import { withCommandContext, type CommandCommonOptions } from "../core/runtime.js";

export async function showCodeCommand(options: CommandCommonOptions): Promise<void> {
  await withCommandContext(options, async ({ scraperService, state }) => {
    if (!state.currentUrl) {
      throw new ScraperError("No current URL in state", "SESSION_EXPIRED");
    }
    await scraperService.navigate(state.currentUrl, { timeout: options.timeout });
    const html = await scraperService.getPageHTML();
    process.stdout.write(html);
  });
}
