import pino from "pino";

export const logger = pino({
  level: process.env.SCRAPER_LOG_LEVEL ?? "info",
  base: undefined
});
