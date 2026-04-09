import { access } from "node:fs/promises";
import type { Browser, BrowserContext, Page } from "playwright";
import { chromium } from "playwright-extra";
import stealthPlugin from "puppeteer-extra-plugin-stealth";
import type { BrowserOptions } from "../types/index.js";
import { getUserAgent } from "../utils/userAgents.js";

chromium.use(stealthPlugin());

export class BrowserService {
  private static instance: BrowserService | undefined;
  private browser: Browser | undefined;
  private context: BrowserContext | undefined;
  private page: Page | undefined;

  private constructor(private readonly options: BrowserOptions) { }

  public static getInstance(options: BrowserOptions): BrowserService {
    if (!BrowserService.instance) {
      BrowserService.instance = new BrowserService(options);
    }
    return BrowserService.instance;
  }

  private async ensureReady(): Promise<void> {
    if (this.page) {
      return;
    }
    const proxyOptions = this.options.proxy
      ? {
        server: this.options.proxy.server,
        ...(this.options.proxy.username ? { username: this.options.proxy.username } : {}),
        ...(this.options.proxy.password ? { password: this.options.proxy.password } : {})
      }
      : undefined;
    this.browser = await chromium.launch({
      headless: this.options.headless,
      ...(proxyOptions ? { proxy: proxyOptions } : {})
    });

    const hasStorageState = this.options.sessionFile
      ? await this.fileExists(this.options.sessionFile)
      : false;

    this.context = await this.browser.newContext({
      ...(hasStorageState && this.options.sessionFile
        ? { storageState: this.options.sessionFile }
        : {}),
      userAgent: getUserAgent(this.options.userAgent)
    });
    this.page = await this.context.newPage();
    if (this.options.timeout) {
      this.page.setDefaultTimeout(this.options.timeout);
      this.page.setDefaultNavigationTimeout(this.options.timeout);
    }
  }

  public async getPage(): Promise<Page> {
    await this.ensureReady();
    return this.page as Page;
  }

  public async getContext(): Promise<BrowserContext> {
    await this.ensureReady();
    return this.context as BrowserContext;
  }

  public async saveSession(): Promise<void> {
    if (this.context && this.options.sessionFile) {
      await this.context.storageState({ path: this.options.sessionFile });
    }
  }

  public async close(): Promise<void> {
    await this.context?.close();
    await this.browser?.close();
    this.page = undefined;
    this.context = undefined;
    this.browser = undefined;
    BrowserService.instance = undefined;
  }

  private async fileExists(filePath: string): Promise<boolean> {
    try {
      await access(filePath);
      return true;
    } catch {
      return false;
    }
  }
}
