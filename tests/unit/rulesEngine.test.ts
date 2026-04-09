import { mkdtemp, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { describe, expect, it, vi } from "vitest";
import { RulesEngine } from "../../src/core/rulesEngine.js";

describe("RulesEngine", () => {
  it("runs capture and save workflow", async () => {
    const dir = await mkdtemp(join(tmpdir(), "scraper-rules-"));
    const script = join(dir, "script.json");
    const output = join(dir, "out.json");
    await writeFile(
      script,
      JSON.stringify({
        name: "test",
        steps: [
          { action: "navigate", url: "https://example.com" },
          { action: "capture", selector: ".item", as: "items" },
          { action: "save", variable: "items", output, format: "json" }
        ]
      }),
      "utf-8"
    );

    const scraperService = {
      navigate: vi.fn(async () => ({ url: "https://example.com", statusCode: 200 })),
      waitFor: vi.fn(),
      capture: vi.fn(async () => [{ text: "A", attributes: {} }]),
      click: vi.fn(),
      screenshot: vi.fn(),
      getPageHTML: vi.fn(),
      getCurrentUrl: vi.fn()
    };
    const engine = new RulesEngine(scraperService as never);
    const vars = await engine.run(script);
    expect(Array.isArray(vars.items)).toBe(true);
    expect(scraperService.capture).toHaveBeenCalledTimes(1);
  });
});
