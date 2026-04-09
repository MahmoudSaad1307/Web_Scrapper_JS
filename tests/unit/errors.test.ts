import { describe, expect, it } from "vitest";
import { ScraperError } from "../../src/core/errors.js";

describe("ScraperError", () => {
  it("stores code and message", () => {
    const error = new ScraperError("missing selector", "SELECTOR_NOT_FOUND");
    expect(error.message).toBe("missing selector");
    expect(error.code).toBe("SELECTOR_NOT_FOUND");
  });
});
