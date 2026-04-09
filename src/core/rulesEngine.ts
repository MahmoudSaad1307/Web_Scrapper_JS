import { randomUUID } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import PQueue from "p-queue";
import { completeRun, createRun, failRun } from "../db/queries.js";
import { WorkflowSchema, type WorkflowStep } from "../schemas/workflowSchema.js";
import type { ScraperService } from "../services/scraperService.js";
import { writeCsvStream } from "../utils/csv.js";
import { jitterDelay } from "../utils/delay.js";
import { logger } from "../utils/logger.js";

interface RunWorkflowOptions {
  dryRun?: boolean | undefined;
  concurrency?: number | undefined;
  delay?: number | undefined;
}

export class RulesEngine {
  public constructor(private readonly scraperService: ScraperService) { }

  public async run(scriptFile: string, options?: RunWorkflowOptions): Promise<Record<string, unknown>> {
    const runId = randomUUID();
    const raw = await readFile(scriptFile, "utf-8");
    const workflow = WorkflowSchema.parse(JSON.parse(raw));
    await createRun(runId, scriptFile);

    const queue = new PQueue({
      concurrency: options?.concurrency ?? workflow.config?.concurrency ?? 2,
      interval: 1000,
      intervalCap: 5
    });
    const variables: Record<string, unknown> = {};

    try {
      for (const step of workflow.steps) {
        await queue.add(async () => {
          if (options?.dryRun) {
            logger.info({ action: step.action }, "dry run step");
            return;
          }
          await this.executeStep(step, variables);
          const delay = options?.delay ?? workflow.config?.delay;
          if (delay && delay > 0) {
            await jitterDelay(delay, 250);
          }
        });
      }
      await completeRun(runId);
      return variables;
    } catch (error) {
      const message = error instanceof Error ? error.message : "workflow failed";
      await failRun(runId, message);
      throw error;
    }
  }

  private async executeStep(step: WorkflowStep, variables: Record<string, unknown>): Promise<void> {
    if (step.action === "navigate") {
      await this.scraperService.navigate(step.url);
      return;
    }
    if (step.action === "waitFor") {
      await this.scraperService.waitFor(step.selector, step.timeout);
      return;
    }
    if (step.action === "capture") {
      const data = await this.scraperService.capture(step.selector);
      if (step.as) {
        if (step.merge) {
          const existing = Array.isArray(variables[step.as]) ? (variables[step.as] as unknown[]) : [];
          variables[step.as] = [...existing, ...data];
        } else {
          variables[step.as] = data;
        }
      }
      return;
    }
    if (step.action === "click") {
      await this.scraperService.click(step.selector, { waitForNav: step.waitForNav });
      return;
    }
    if (step.action === "save") {
      const value = variables[step.variable];
      const rows = Array.isArray(value) ? value : [value];
      if (step.format === "json") {
        await writeFile(step.output, JSON.stringify(rows, null, 2), "utf-8");
      } else {
        const csvRows = rows
          .filter((row): row is Record<string, unknown> => typeof row === "object" && row !== null)
          .map((row) => row);
        await writeCsvStream(step.output, csvRows, false);
      }
      return;
    }
    if (step.action === "screenshot") {
      await this.scraperService.screenshot({ output: step.output, format: "png" });
      return;
    }
    if (step.action === "paginate") {
      const combined: unknown[] = [];
      for (let i = 0; i < step.maxPages; i += 1) {
        const captures = await this.scraperService.capture(step.captureSelector);
        combined.push(...captures);
        if (i < step.maxPages - 1) {
          await this.scraperService.click(step.nextSelector, { waitForNav: true });
        }
      }
      variables[step.as] = combined;
    }
  }
}
