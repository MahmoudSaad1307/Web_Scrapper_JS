import type { ScraperErrorCode } from "../types/index.js";

export class ScraperError extends Error {
  public readonly code: ScraperErrorCode;

  public constructor(message: string, code: ScraperErrorCode) {
    super(message);
    this.name = "ScraperError";
    this.code = code;
  }
}
