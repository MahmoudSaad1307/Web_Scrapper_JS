import { ScraperError } from "../core/errors.js";
import type {
  CaptureOptions,
  ClickOptions,
  ExtractedItem,
  NavigateOptions,
  NavigationResult,
  ScreenshotOptions
} from "../types/index.js";
import { jitterDelay } from "../utils/delay.js";
import { logger } from "../utils/logger.js";
import { withRetry } from "../utils/retry.js";
import type { BrowserService } from "./browserService.js";
import { RobotsService } from "./robotsService.js";

interface ElementData {
  text: string;
  href?: string | undefined;
  src?: string | undefined;
  attributes: Record<string, string>;
}

interface PageLike {
  url(): string;
  content(): Promise<string>;
  goto(
    url: string,
    options?: { timeout?: number | undefined; waitUntil?: "load" | "domcontentloaded" | "networkidle" | undefined }
  ): Promise<{ status(): number } | null>;
  waitForSelector(selector: string, options?: { timeout?: number | undefined }): Promise<unknown>;
  $$eval<T>(selector: string, pageFunction: (elements: Element[]) => T): Promise<T>;
  screenshot(options?: { fullPage?: boolean; path?: string; type?: "png" | "jpeg" }): Promise<Buffer>;
  waitForLoadState(
    state: "load" | "domcontentloaded" | "networkidle",
    options?: { timeout?: number | undefined }
  ): Promise<void>;
  waitForNavigation(
    options?: { timeout?: number | undefined; waitUntil?: "load" | "domcontentloaded" | "networkidle" | undefined }
  ): Promise<unknown>;
  waitForURL?(urlOrPattern: string | RegExp, options?: { timeout?: number | undefined }): Promise<void>;
  mouse: {
    move(x: number, y: number, options?: { steps?: number }): Promise<void>;
    click(x: number, y: number): Promise<void>;
  };
  locator(selector: string): {
    boundingBox(): Promise<{ x: number; y: number; width: number; height: number } | null>;
  };
}

export class ScraperService {
  private readonly robots = new RobotsService();

  public constructor(
    private readonly browserService: BrowserService,
    private readonly retryCount = 3,
    private readonly baseDelayMs = 300
  ) { }

  public async navigate(url: string, options?: NavigateOptions): Promise<NavigationResult> {
    return withRetry(async () => {
      const page = (await this.browserService.getPage()) as unknown as PageLike;
      if (options?.respectRobots ?? true) {
        const robots = await this.robots.check(url);
        if (!robots.allowed) {
          throw new ScraperError(
            `robots disallow this URL: ${url}`,
            "ROBOTS_DISALLOWED"
          );
        }
        const crawlDelayMs = options?.crawlDelayMs ?? robots.crawlDelayMs;
        if (crawlDelayMs > 0) {
          await jitterDelay(crawlDelayMs, 250);
        }
      }
      logger.info({ action: "navigate", url }, "navigating page");
      const response = await page.goto(url, {
        timeout: options?.timeout,
        waitUntil: "networkidle"
      });
      const statusCode = response?.status() ?? null;
      return { url, statusCode };
    }, this.retryCount, this.baseDelayMs).catch((error) => {
      throw this.mapError(error, "NAVIGATION_FAILED");
    });
  }

  public async capture(selector: string, options?: CaptureOptions): Promise<ExtractedItem[]> {
    return withRetry(async () => {
      const page = (await this.browserService.getPage()) as unknown as PageLike;
      if (options?.waitFor) {
        await page.waitForSelector(options.waitFor, { timeout: options.timeout });
      }
      await page.waitForSelector(selector, { timeout: options?.timeout });
      logger.info({ action: "capture", selector }, "capturing selector");
      const data = await page.$$eval<ElementData[]>(selector, (elements) =>
        elements.map((element) => {
          const attributes = Array.from(element.attributes).reduce<Record<string, string>>(
            (acc, attr) => {
              acc[attr.name] = attr.value;
              return acc;
            },
            {}
          );
          const anchor = element.closest("a") ?? element.querySelector("a");
          const image = element.querySelector("img");
          return {
            text: (element.textContent ?? "").trim(),
            href: anchor?.getAttribute("href") ?? undefined,
            src: image?.getAttribute("src") ?? undefined,
            attributes
          };
        })
      );
      if (data.length === 0) {
        throw new ScraperError(
          `No elements matched "${selector}" on ${page.url()}`,
          "SELECTOR_NOT_FOUND"
        );
      }
      return data;
    }, this.retryCount, this.baseDelayMs).catch((error) => {
      throw this.mapError(error, "SELECTOR_NOT_FOUND");
    });
  }

  public async click(selector: string, options?: ClickOptions): Promise<void> {
    await withRetry(async () => {
      const page = (await this.browserService.getPage()) as unknown as PageLike;
      await page.waitForSelector(selector, { timeout: options?.timeout });
      logger.info({ action: "click", selector }, "clicking selector");
      const box = await page.locator(selector).boundingBox();
      if (!box) {
        throw new ScraperError(`No clickable element matched "${selector}"`, "SELECTOR_NOT_FOUND");
      }
      const beforeUrl = page.url();
      const targetX = box.x + box.width / 2;
      const targetY = box.y + box.height / 2;
      await page.mouse.move(targetX - 24, targetY - 16, { steps: 8 });
      await jitterDelay(80, 120);
      await page.mouse.move(targetX, targetY, { steps: 12 });
      if (options?.waitForNav) {
        // "networkidle" is unreliable on many real sites; prefer DOM/URL-change waits.
        const clickAndWaitDom = Promise.all([
          page.waitForNavigation({ waitUntil: "domcontentloaded", timeout: options.timeout }),
          page.mouse.click(targetX, targetY)
        ]);
        if (typeof page.waitForURL === "function") {
          const clickAndWaitUrl = Promise.all([
            page.waitForURL(/.*/, { timeout: options.timeout }),
            page.mouse.click(targetX, targetY)
          ]);
          await Promise.race([clickAndWaitDom, clickAndWaitUrl]);
        } else {
          await clickAndWaitDom;
        }
        // Best-effort: settle network after nav, but don't fail the command if it never idles.
        try {
          await page.waitForLoadState("networkidle", { timeout: Math.min(options?.timeout ?? 30000, 10000) });
        } catch {
          // ignore
        }
      } else {
        await page.mouse.click(targetX, targetY);
        await page.waitForLoadState("networkidle", { timeout: options?.timeout });
      }
    }, this.retryCount, this.baseDelayMs).catch((error) => {
      throw this.mapError(error, "SELECTOR_NOT_FOUND");
    });
  }

  public async waitFor(selector: string, timeout?: number): Promise<void> {
    const page = (await this.browserService.getPage()) as unknown as PageLike;
    await page.waitForSelector(selector, { timeout });
    logger.info({ action: "waitFor", selector }, "wait completed");
  }

  public async screenshot(options?: ScreenshotOptions): Promise<string> {
    const page = (await this.browserService.getPage()) as unknown as PageLike;
    const output = options?.output ?? `screenshot-${Date.now()}.${options?.format ?? "png"}`;
    await page.screenshot({
      fullPage: options?.fullPage ?? false,
      path: output,
      type: options?.format ?? "png"
    });
    logger.info({ action: "screenshot", output }, "saved screenshot");
    return output;
  }

  public async getPageHTML(): Promise<string> {
    const page = (await this.browserService.getPage()) as unknown as PageLike;
    return page.content();
  }

  public async getCurrentUrl(): Promise<string> {
    const page = (await this.browserService.getPage()) as unknown as PageLike;
    return page.url();
  }

  private mapError(error: unknown, fallbackCode: "SELECTOR_NOT_FOUND" | "NAVIGATION_FAILED"): ScraperError {
    if (error instanceof ScraperError) {
      return error;
    }
    const message = error instanceof Error ? error.message : "Unknown scraper failure";
    if (message.toLowerCase().includes("timeout")) {
      return new ScraperError(message, "TIMEOUT");
    }
    return new ScraperError(message, fallbackCode);
  }
}
