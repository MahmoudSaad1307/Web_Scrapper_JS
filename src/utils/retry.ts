import { logger } from "./logger.js";

export async function withRetry<T>(
  operation: () => Promise<T>,
  retries = 3,
  baseDelayMs = 300
): Promise<T> {
  let attempt = 0;
  let lastError: unknown;
  while (attempt < retries) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      attempt += 1;
      if (attempt >= retries) {
        break;
      }
      const delayMs = baseDelayMs * 2 ** (attempt - 1);
      logger.warn({ attempt, delayMs }, "retrying operation");
      await new Promise((resolve) => {
        setTimeout(resolve, delayMs);
      });
    }
  }
  throw lastError;
}
