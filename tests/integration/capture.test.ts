import { describe, expect, it, vi } from "vitest";

const captureMock = vi.fn(async () => [{ text: "X", attributes: {} }]);
const withCommandContext = vi.fn(async (_options, handler) =>
  handler({
    scraperService: {
      navigate: vi.fn(async () => ({ url: "https://example.com", statusCode: 200 })),
      capture: captureMock
    },
    browserService: {},
    state: { currentUrl: "https://example.com" },
    saveState: vi.fn(async () => undefined)
  })
);

vi.mock("../../src/core/runtime.js", () => ({ withCommandContext }));
vi.mock("../../src/db/queries.js", () => ({ insertExtraction: vi.fn(async () => undefined) }));

describe("capture command", () => {
  it("captures selector", async () => {
    const { captureCommand } = await import("../../src/commands/capture.js");
    await captureCommand(".item", {});
    expect(captureMock).toHaveBeenCalledWith(".item", { waitFor: undefined, timeout: undefined });
  });
});
