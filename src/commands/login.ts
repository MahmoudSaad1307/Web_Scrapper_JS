import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { withCommandContext, type CommandCommonOptions } from "../core/runtime.js";
import { env } from "../schemas/configSchema.js";
import { ScraperError } from "../core/errors.js";

interface LoginCommandOptions extends CommandCommonOptions {
  usernameSelector?: string;
  passwordSelector?: string;
  submitSelector?: string;
}

interface LoginPageLike {
  fill(selector: string, value: string): Promise<void>;
  click(selector: string): Promise<void>;
  waitForLoadState(state: "networkidle"): Promise<void>;
}

export async function loginCommand(url: string, options: LoginCommandOptions): Promise<void> {
  await withCommandContext(options, async ({ scraperService, browserService, state, saveState }) => {
    const username = env.SCRAPER_USERNAME || (await ask("Username: "));
    const password = env.SCRAPER_PASSWORD || (await ask("Password: "));
    if (!username || !password) {
      throw new ScraperError("Missing credentials", "VALIDATION_ERROR");
    }
    await scraperService.navigate(url, { timeout: options.timeout });
    const page = (await browserService.getPage()) as unknown as LoginPageLike;
    await page.fill(options.usernameSelector ?? 'input[name="username"]', username);
    await page.fill(options.passwordSelector ?? 'input[type="password"]', password);
    await page.click(options.submitSelector ?? 'button[type="submit"]');
    await page.waitForLoadState("networkidle");
    await saveState({
      ...state,
      currentUrl: url
    });
    process.stdout.write(`${url}\n`);
  });
}

async function ask(prompt: string): Promise<string> {
  const rl = createInterface({ input, output });
  const value = await rl.question(prompt);
  rl.close();
  return value.trim();
}
