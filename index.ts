#!/usr/bin/env node
import { Command } from "commander";
import { captureCommand } from "./src/commands/capture.js";
import { clickCommand } from "./src/commands/click.js";
import { historyCommand } from "./src/commands/history.js";
import { loginCommand } from "./src/commands/login.js";
import { navigateCommand } from "./src/commands/navigate.js";
import { runCommand } from "./src/commands/run.js";
import { saveCommand } from "./src/commands/save.js";
import { screenshotCommand } from "./src/commands/screenshot.js";
import { showCodeCommand } from "./src/commands/showCode.js";
import { ScraperError } from "./src/core/errors.js";
import { logger } from "./src/utils/logger.js";

const program = new Command();

program.name("scraper").description("Production web scraper CLI").version("1.0.0");

program
  .command("navigate")
  .argument("<url>")
  .option("--headless", "run browser in headless mode")
  .option("--timeout <ms>", "navigation timeout", parseIntValue)
  .option("--session <file>", "session file path")
  .option("--proxy <server>", "proxy server")
  .option("--respect-robots", "respect robots.txt")
  .option("--crawl-delay <ms>", "crawl delay ms", parseIntValue)
  .action(wrap(async (url, options) => navigateCommand(url, options)));

program
  .command("show-code")
  .option("--headless", "run browser in headless mode")
  .option("--timeout <ms>", "navigation timeout", parseIntValue)
  .option("--session <file>", "session file path")
  .action(wrap(async (options) => showCodeCommand(options)));

program
  .command("capture")
  .argument("<selector>")
  .option("--output <file>", "output path")
  .option("--format <format>", "json|csv", "json")
  .option("--wait-for <selector>", "wait for selector before capture")
  .option("--headless", "run browser in headless mode")
  .option("--timeout <ms>", "timeout in ms", parseIntValue)
  .option("--session <file>", "session file path")
  .action(wrap(async (selector, options) => captureCommand(selector, options)));

program
  .command("click")
  .argument("<selector>")
  .option("--wait-for-nav", "wait for navigation after click")
  .option("--headless", "run browser in headless mode")
  .option("--timeout <ms>", "timeout in ms", parseIntValue)
  .option("--session <file>", "session file path")
  .action(wrap(async (selector, options) => clickCommand(selector, options)));

program
  .command("screenshot")
  .option("--full-page", "capture full page")
  .option("--output <path>", "output path")
  .option("--format <format>", "png|jpeg", "png")
  .option("--headless", "run browser in headless mode")
  .option("--timeout <ms>", "timeout in ms", parseIntValue)
  .option("--session <file>", "session file path")
  .action(wrap(async (options) => screenshotCommand(options)));

program.command("history").action(wrap(async () => historyCommand()));

program
  .command("save")
  .argument("<output>")
  .option("--format <format>", "json|csv", "json")
  .option("--append", "append to file")
  .action(wrap(async (output, options) => saveCommand(output, options)));

program
  .command("run")
  .argument("<script>")
  .option("--dry-run", "dry run")
  .option("--concurrency <n>", "concurrency", parseIntValue)
  .option("--delay <ms>", "delay between steps", parseIntValue)
  .option("--headless", "run browser in headless mode")
  .option("--timeout <ms>", "timeout in ms", parseIntValue)
  .option("--session <file>", "session file path")
  .action(wrap(async (script, options) => runCommand(script, options)));

program
  .command("login")
  .argument("<url>")
  .option("--username-selector <selector>", "username selector")
  .option("--password-selector <selector>", "password selector")
  .option("--submit-selector <selector>", "submit selector")
  .option("--headless", "run browser in headless mode")
  .option("--timeout <ms>", "timeout in ms", parseIntValue)
  .option("--session <file>", "session file path")
  .action(wrap(async (url, options) => loginCommand(url, options)));

await program.parseAsync(process.argv);

function parseIntValue(value: string): number {
  const parsed = Number(value);
  if (Number.isNaN(parsed)) {
    throw new Error(`Expected numeric value, got ${value}`);
  }
  return parsed;
}

function wrap<TArgs extends unknown[]>(
  handler: (...args: TArgs) => Promise<void>
): (...args: TArgs) => Promise<void> {
  return async (...args: TArgs): Promise<void> => {
    try {
      await handler(...args);
    } catch (error) {
      handleError(error);
      process.exitCode = 1;
    }
  };
}

function handleError(error: unknown): void {
  if (error instanceof ScraperError) {
    process.stderr.write(`❌ [${error.code}] ${error.message}\n`);
    if (error.code === "SELECTOR_NOT_FOUND") {
      process.stderr.write("💡 Tip: Use --wait-for to wait for dynamic content to load\n");
    }
    return;
  }
  const message = error instanceof Error ? error.message : "Unknown error";
  logger.error({ message }, "command failed");
  process.stderr.write(`❌ [NETWORK_ERROR] ${message}\n`);
}
