import { withCommandContext, type CommandCommonOptions } from "../core/runtime.js";
import { RulesEngine } from "../core/rulesEngine.js";

interface RunCommandOptions extends CommandCommonOptions {
  dryRun?: boolean;
  concurrency?: number;
  delay?: number;
}

export async function runCommand(scriptFile: string, options: RunCommandOptions): Promise<void> {
  await withCommandContext(options, async ({ scraperService }) => {
    const engine = new RulesEngine(scraperService);
    const vars = await engine.run(scriptFile, {
      dryRun: options.dryRun,
      concurrency: options.concurrency,
      delay: options.delay
    });
    process.stdout.write(`${JSON.stringify(vars, null, 2)}\n`);
  });
}
