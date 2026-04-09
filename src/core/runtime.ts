import { env } from "../schemas/configSchema.js";
import { BrowserService } from "../services/browserService.js";
import { ScraperService } from "../services/scraperService.js";
import type { BrowserOptions, ScraperState } from "../types/index.js";
import { StateManager } from "./stateManager.js";

export interface CommandCommonOptions {
  headless?: boolean;
  timeout?: number;
  session?: string;
  proxy?: string;
  respectRobots?: boolean;
  crawlDelay?: number;
  userAgent?: string;
}

export interface CommandContext {
  scraperService: ScraperService;
  browserService: BrowserService;
  state: ScraperState;
  saveState: (state: ScraperState) => Promise<void>;
}

export async function withCommandContext<T>(
  options: CommandCommonOptions,
  handler: (ctx: CommandContext) => Promise<T>
): Promise<T> {
  const stateManager = new StateManager();
  const state = await stateManager.load();
  const browserOptions = buildBrowserOptions(options);
  const browserService = BrowserService.getInstance(browserOptions);
  const scraperService = new ScraperService(browserService);
  try {
    const result = await handler({
      scraperService,
      browserService,
      state,
      saveState: async (nextState) => {
        await stateManager.save(nextState);
      }
    });
    await browserService.saveSession();
    return result;
  } finally {
    await browserService.close();
  }
}

function buildBrowserOptions(options: CommandCommonOptions): BrowserOptions {
  const proxyServer = options.proxy || env.SCRAPER_PROXY_SERVER;
  return {
    headless:
      options.headless ??
      String(env.SCRAPER_DEFAULT_HEADLESS).toLowerCase() !== "false",
    timeout: options.timeout ?? Number(env.SCRAPER_DEFAULT_TIMEOUT),
    sessionFile: options.session ?? ".scraper-session.json",
    userAgent: options.userAgent ?? "random",
    proxy: proxyServer
      ? {
          server: proxyServer,
          username: env.SCRAPER_PROXY_USERNAME || undefined,
          password: env.SCRAPER_PROXY_PASSWORD || undefined
        }
      : undefined
  };
}
