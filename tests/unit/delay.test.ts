import { describe, expect, it } from "vitest";
import { jitterDelay } from "../../src/utils/delay.js";

describe("jitterDelay", () => {
  it("waits asynchronously", async () => {
    const start = Date.now();
    await jitterDelay(5, 0);
    const elapsed = Date.now() - start;
    expect(elapsed).toBeGreaterThanOrEqual(5);
  });
});
