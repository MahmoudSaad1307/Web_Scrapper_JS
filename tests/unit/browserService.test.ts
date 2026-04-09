import { describe, expect, it, vi } from "vitest";

const accessMock = vi.fn();
const storageStateMock = vi.fn(async () => undefined);
const setDefaultTimeoutMock = vi.fn();
const setDefaultNavigationTimeoutMock = vi.fn();
const page = {
  setDefaultTimeout: setDefaultTimeoutMock,
  setDefaultNavigationTimeout: setDefaultNavigationTimeoutMock
};
const context = {
  newPage: vi.fn(async () => page),
  storageState: storageStateMock,
  close: vi.fn(async () => undefined)
};
const browser = {
  newContext: vi.fn(async () => context),
  close: vi.fn(async () => undefined)
};
const launchMock = vi.fn(async () => browser);
const useMock = vi.fn();

vi.mock("node:fs/promises", () => ({
  access: accessMock
}));
vi.mock("playwright-extra", () => ({
  chromium: {
    use: useMock,
    launch: launchMock
  }
}));
vi.mock("puppeteer-extra-plugin-stealth", () => ({
  default: vi.fn(() => ({}))
}));

describe("BrowserService", () => {
  it("initializes browser and saves session", async () => {
    accessMock.mockResolvedValue(undefined);
    const { BrowserService } = await import("../../src/services/browserService.js");
    const service = BrowserService.getInstance({
      headless: true,
      timeout: 1200,
      sessionFile: ".scraper-session.json",
      userAgent: "random",
      proxy: { server: "http://proxy.local:9000" }
    });
    const resultPage = await service.getPage();
    expect(resultPage).toBe(page);
    expect(useMock).toHaveBeenCalledTimes(1);
    expect(launchMock).toHaveBeenCalledTimes(1);
    expect(setDefaultTimeoutMock).toHaveBeenCalledWith(1200);
    await service.saveSession();
    expect(storageStateMock).toHaveBeenCalledTimes(1);
    await service.close();
  });

  it("creates context without storage file when missing", async () => {
    accessMock.mockRejectedValue(new Error("missing"));
    const { BrowserService } = await import("../../src/services/browserService.js");
    const service = BrowserService.getInstance({
      headless: true,
      sessionFile: ".missing-session.json",
      userAgent: "random"
    });
    await service.getContext();
    expect(browser.newContext).toHaveBeenCalledTimes(2);
    await service.close();
  });
});
