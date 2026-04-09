import { describe, expect, it, vi } from "vitest";
import { RobotsService } from "../../src/services/robotsService.js";

describe("RobotsService", () => {
  it("returns disallowed for blocked paths", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        text: async () => "User-agent: *\nDisallow: /private\nCrawl-delay: 2"
      }))
    );
    const service = new RobotsService();
    const result = await service.check("https://example.com/private/page");
    expect(result.allowed).toBe(false);
    expect(result.crawlDelayMs).toBe(2000);
  });
});
