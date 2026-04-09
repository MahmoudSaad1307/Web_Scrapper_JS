import { describe, expect, it, vi } from "vitest";

const insertHistory = vi.fn(async () => undefined);
const withCommandContext = vi.fn(async (_options, handler) =>
  handler({
    scraperService: {
      navigate: vi.fn(async () => ({ url: "https://example.com", statusCode: 200 }))
    },
    browserService: {},
    state: {},
    saveState: vi.fn(async () => undefined)
  })
);

vi.mock("../../src/db/queries.js", () => ({ insertHistory }));
vi.mock("../../src/core/runtime.js", () => ({ withCommandContext }));
vi.mock("../../src/schemas/configSchema.js", () => ({ env: { SCRAPER_RESPECT_ROBOTS: "true", SCRAPER_CRAWL_DELAY_MS: "0" } }));

describe("navigate command", () => {
  it("stores history", async () => {
    const { navigateCommand } = await import("../../src/commands/navigate.js");
    await navigateCommand("https://example.com", {});
    expect(insertHistory).toHaveBeenCalledWith("https://example.com", 200);
  });
});
