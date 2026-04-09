import { describe, expect, it, vi } from "vitest";
import { ScraperError } from "../../src/core/errors.js";
import { ScraperService } from "../../src/services/scraperService.js";

describe("ScraperService branches", () => {
  it("blocks navigation when robots disallow", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        text: async () => "User-agent: *\nDisallow: /blocked"
      }))
    );
    const page = {
      url: () => "https://example.com/blocked",
      content: vi.fn(async () => "<html></html>"),
      goto: vi.fn(async () => ({ status: () => 200 })),
      waitForSelector: vi.fn(async () => undefined),
      $$eval: vi.fn(async () => []),
      screenshot: vi.fn(async () => Buffer.from("x")),
      waitForLoadState: vi.fn(async () => undefined),
      waitForNavigation: vi.fn(async () => undefined),
      mouse: {
        move: vi.fn(async () => undefined),
        click: vi.fn(async () => undefined)
      },
      locator: vi.fn(() => ({
        boundingBox: vi.fn(async () => ({ x: 1, y: 2, width: 3, height: 4 }))
      }))
    };
    const browserService = { getPage: vi.fn(async () => page) };
    const service = new ScraperService(browserService as never);
    await expect(service.navigate("https://example.com/blocked")).rejects.toBeInstanceOf(
      ScraperError
    );
  });

  it("clicks with navigation and captures metadata", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, text: async () => "" })));
    const page = {
      url: () => "https://example.com/products",
      content: vi.fn(async () => "<html><body>ok</body></html>"),
      goto: vi.fn(async () => ({ status: () => 201 })),
      waitForSelector: vi.fn(async () => undefined),
      $$eval: vi.fn(async () => [{ text: "Item", href: "/p", src: "/i.jpg", attributes: {} }]),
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

    const nav = await service.navigate("https://example.com/products");
    expect(nav.statusCode).toBe(201);
    await service.click(".next", { waitForNav: true, timeout: 1000 });
    await service.waitFor(".product-card", 1200);
    const shot = await service.screenshot({ output: "a.png", fullPage: true, format: "png" });
    expect(shot).toBe("a.png");
    expect(await service.getPageHTML()).toContain("ok");
    expect(await service.getCurrentUrl()).toContain("example.com");
  });
});
