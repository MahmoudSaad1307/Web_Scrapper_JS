import "dotenv/config";
import envSchema from "env-schema";
import { z } from "zod";

export interface ScraperEnv {
  SCRAPER_DB_URL: string;
  SCRAPER_LOG_LEVEL: string;
  SCRAPER_DEFAULT_HEADLESS: string;
  SCRAPER_DEFAULT_TIMEOUT: string;
  SCRAPER_PROXY_SERVER: string;
  SCRAPER_PROXY_USERNAME: string;
  SCRAPER_PROXY_PASSWORD: string;
  SCRAPER_USERNAME: string;
  SCRAPER_PASSWORD: string;
  SCRAPER_RESPECT_ROBOTS: string;
  SCRAPER_CRAWL_DELAY_MS: string;
}

export const env = envSchema({
  dotenv: true,
  schema: {
    type: "object",
    required: [],
    properties: {
      SCRAPER_DB_URL: { type: "string", default: "file:.scraper.db" },
      SCRAPER_LOG_LEVEL: { type: "string", default: "info" },
      SCRAPER_DEFAULT_HEADLESS: { type: "string", default: "true" },
      SCRAPER_DEFAULT_TIMEOUT: { type: "string", default: "30000" },
      SCRAPER_PROXY_SERVER: { type: "string", default: "" },
      SCRAPER_PROXY_USERNAME: { type: "string", default: "" },
      SCRAPER_PROXY_PASSWORD: { type: "string", default: "" },
      SCRAPER_USERNAME: { type: "string", default: "" },
      SCRAPER_PASSWORD: { type: "string", default: "" },
      SCRAPER_RESPECT_ROBOTS: { type: "string", default: "true" },
      SCRAPER_CRAWL_DELAY_MS: { type: "string", default: "0" }
    }
  }
}) as ScraperEnv;

export const CommonCliSchema = z.object({
  headless: z.boolean().optional(),
  timeout: z.number().int().positive().optional(),
  session: z.string().optional()
});
