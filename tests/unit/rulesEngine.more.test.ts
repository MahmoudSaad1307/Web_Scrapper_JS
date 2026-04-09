import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createRun: vi.fn(async () => undefined),
  completeRun: vi.fn(async () => undefined),
  failRun: vi.fn(async () => undefined)
}));

vi.mock("../../src/db/queries.js", () => ({
  createRun: mocks.createRun,
  completeRun: mocks.completeRun,
  failRun: mocks.failRun
}));

describe("RulesEngine branches", () => {
  it("runs paginate and screenshot steps", async () => {
    const dir = await mkdtemp(join(tmpdir(), "scraper-rules-more-"));
    const script = join(dir, "script.json");
    await writeFile(
      script,
      JSON.stringify({
        name: "pagination",
        steps: [
          { action: "navigate", url: "https://example.com" },
          { action: "waitFor", selector: ".grid", timeout: 1000 },
          {
            action: "paginate",
            nextSelector: ".next",
            maxPages: 2,
            captureSelector: ".item",
            as: "products"
          },
          { action: "screenshot", output: "out.png" },
          { action: "save", variable: "products", output: join(dir, "out.json"), format: "json" }
        ]
      }),
      "utf-8"
    );
    const scraperService = {
      navigate: vi.fn(async () => ({ url: "https://example.com", statusCode: 200 })),
      waitFor: vi.fn(async () => undefined),
      capture: vi.fn(async () => [{ text: "A", attributes: {} }]),
      click: vi.fn(async () => undefined),
      screenshot: vi.fn(async () => "out.png")
    };
    const { RulesEngine } = await import("../../src/core/rulesEngine.js");
    const engine = new RulesEngine(scraperService as never);
    const vars = await engine.run(script, { delay: 1, concurrency: 1 });
    expect(Array.isArray(vars.products)).toBe(true);
    expect(scraperService.click).toHaveBeenCalledTimes(1);
    expect(mocks.completeRun).toHaveBeenCalledTimes(1);
  });

  it("supports dry run and marks run as complete", async () => {
    const dir = await mkdtemp(join(tmpdir(), "scraper-rules-dry-"));
    const script = join(dir, "script.json");
    await writeFile(
      script,
      JSON.stringify({
        name: "dry",
        steps: [{ action: "navigate", url: "https://example.com" }]
      }),
      "utf-8"
    );
    const scraperService = {
      navigate: vi.fn(async () => ({ url: "https://example.com", statusCode: 200 }))
    };
    const { RulesEngine } = await import("../../src/core/rulesEngine.js");
    const engine = new RulesEngine(scraperService as never);
    await engine.run(script, { dryRun: true });
    expect(scraperService.navigate).not.toHaveBeenCalled();
    expect(mocks.completeRun).toHaveBeenCalled();
  });

  it("marks run as failed on execution error", async () => {
    const dir = await mkdtemp(join(tmpdir(), "scraper-rules-fail-"));
    const script = join(dir, "script.json");
    await writeFile(
      script,
      JSON.stringify({
        name: "fail",
        steps: [{ action: "navigate", url: "https://example.com" }]
      }),
      "utf-8"
    );
    const scraperService = {
      navigate: vi.fn(async () => {
        throw new Error("boom");
      })
    };
    const { RulesEngine } = await import("../../src/core/rulesEngine.js");
    const engine = new RulesEngine(scraperService as never);
    await expect(engine.run(script)).rejects.toThrow("boom");
    expect(mocks.failRun).toHaveBeenCalled();
  });
});
