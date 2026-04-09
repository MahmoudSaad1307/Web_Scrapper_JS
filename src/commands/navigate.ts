import { insertHistory } from "../db/queries.js";
import { env } from "../schemas/configSchema.js";
import { withCommandContext, type CommandCommonOptions } from "../core/runtime.js";

export async function navigateCommand(url: string, options: CommandCommonOptions): Promise<void> {
  await withCommandContext(options, async ({ scraperService, state, saveState }) => {
    const result = await scraperService.navigate(url, {
      timeout: options.timeout,
      respectRobots:
        options.respectRobots ?? String(env.SCRAPER_RESPECT_ROBOTS).toLowerCase() !== "false",
      crawlDelayMs: options.crawlDelay ?? Number(env.SCRAPER_CRAWL_DELAY_MS)
    });
    await insertHistory(result.url, result.statusCode);
    await saveState({
      ...state,
      currentUrl: result.url
    });
    process.stdout.write(`${result.url}\n`);
  });
}
