import { describe, expect, it, vi } from "vitest";
import { ScraperService } from "../../src/services/scraperService.js";

describe("ScraperService", () => {
  it("captures selector data", async () => {
    const page = {
      url: () => "https://example.com",
      content: vi.fn(async () => "<html></html>"),
      goto: vi.fn(async () => ({ status: () => 200 })),
      waitForSelector: vi.fn(async () => undefined),
      $$eval: vi.fn(async () => [{ text: "Item", href: undefined, src: undefined, attributes: {} }]),
      screenshot: vi.fn(async () => Buffer.from("x")),
      waitForLoadState: vi.fn(async () => undefined),
      waitForNavigation: vi.fn(async () => undefined),
      mouse: {
        move: vi.fn(async () => undefined),
        click: vi.fn(async () => undefined)
      },
      locator: vi.fn(() => ({
        boundingBox: vi.fn(async () => ({ x: 10, y: 10, width: 20, height: 20 }))
      }))
    };
    const browserService = { getPage: vi.fn(async () => page) };
    const service = new ScraperService(browserService as never);
    const result = await service.capture(".item");
    expect(result).toHaveLength(1);
    expect(page.waitForSelector).toHaveBeenCalledWith(".item", { timeout: undefined });
  });
});
