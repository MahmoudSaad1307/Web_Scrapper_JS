import { describe, expect, it, vi } from "vitest";
import { withRetry } from "../../src/utils/retry.js";

describe("withRetry", () => {
  it("retries and succeeds", async () => {
    let count = 0;
    const result = await withRetry(async () => {
      count += 1;
      if (count < 2) {
        throw new Error("fail");
      }
      return "ok";
    }, 3, 1);
    expect(result).toBe("ok");
    expect(count).toBe(2);
  });

  it("throws when exhausted", async () => {
    await expect(
      withRetry(async () => {
        throw new Error("always");
      }, 2, 1)
    ).rejects.toThrow("always");
  });
});
