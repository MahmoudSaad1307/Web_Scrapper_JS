import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { SessionManager } from "../../src/core/sessionManager.js";
import { StateManager } from "../../src/core/stateManager.js";

const saveSessionMock = vi.fn(async () => undefined);
const closeMock = vi.fn(async () => undefined);
const getInstanceMock = vi.fn(() => ({
  saveSession: saveSessionMock,
  close: closeMock
}));
const scraperServiceCtor = vi.fn();

vi.mock("../../src/services/browserService.js", () => ({
  BrowserService: { getInstance: getInstanceMock }
}));
vi.mock("../../src/services/scraperService.js", () => ({
  ScraperService: function MockScraperService(...args: unknown[]) {
    scraperServiceCtor(...args);
  }
}));
vi.mock("../../src/schemas/configSchema.js", () => ({
  env: {
    SCRAPER_PROXY_SERVER: "",
    SCRAPER_DEFAULT_HEADLESS: "true",
    SCRAPER_DEFAULT_TIMEOUT: "30000",
    SCRAPER_PROXY_USERNAME: "",
    SCRAPER_PROXY_PASSWORD: ""
  }
}));

describe("core state/session/runtime", () => {
  it("reads and writes state file", async () => {
    const dir = await mkdtemp(join(tmpdir(), "scraper-state-"));
    const file = join(dir, "state.json");
    const manager = new StateManager(file);
    await manager.save({ currentUrl: "https://a.com" });
    const loaded = await manager.load();
    expect(loaded.currentUrl).toBe("https://a.com");
    const raw = await readFile(file, "utf-8");
    expect(raw.includes("currentUrl")).toBe(true);
  });

  it("returns false for missing session and true for existing", async () => {
    const dir = await mkdtemp(join(tmpdir(), "scraper-session-"));
    const file = join(dir, "session.json");
    const manager = new SessionManager(file);
    expect(await manager.exists()).toBe(false);
    const stateManager = new StateManager(file);
    await stateManager.save({});
    expect(await manager.exists()).toBe(true);
  });

  it("builds runtime context and persists state/session", async () => {
    const { withCommandContext } = await import("../../src/core/runtime.js");
    const result = await withCommandContext({ timeout: 1234 }, async (ctx) => {
      await ctx.saveState({ currentUrl: "https://next.example.com" });
      return "ok";
    });
    expect(result).toBe("ok");
    expect(getInstanceMock).toHaveBeenCalledTimes(1);
    expect(scraperServiceCtor).toHaveBeenCalledTimes(1);
    expect(saveSessionMock).toHaveBeenCalledTimes(1);
    expect(closeMock).toHaveBeenCalledTimes(1);
    const manager = new StateManager();
    const loaded = await manager.load();
    expect(loaded.currentUrl).toBe("https://next.example.com");
  });
});
