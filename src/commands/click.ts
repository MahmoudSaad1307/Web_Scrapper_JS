import { ScraperError } from "../core/errors.js";
import { withCommandContext, type CommandCommonOptions } from "../core/runtime.js";

interface ClickCommandOptions extends CommandCommonOptions {
  waitForNav?: boolean;
}

export async function clickCommand(selector: string, options: ClickCommandOptions): Promise<void> {
  await withCommandContext(options, async ({ scraperService, state, saveState }) => {
    if (!state.currentUrl) {
      throw new ScraperError("No current URL in state", "SESSION_EXPIRED");
    }
    await scraperService.navigate(state.currentUrl, { timeout: options.timeout });
    await scraperService.click(selector, {
      waitForNav: options.waitForNav,
      timeout: options.timeout
    });
    const nextUrl = await scraperService.getCurrentUrl();
    await saveState({ ...state, currentUrl: nextUrl });
    process.stdout.write(`${nextUrl}\n`);
  });
}
