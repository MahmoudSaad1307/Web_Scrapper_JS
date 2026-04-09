import { access, readFile, writeFile } from "node:fs/promises";
import type { ScraperState } from "../types/index.js";

const DEFAULT_STATE_FILE = ".scraper-state.json";

export class StateManager {
  public constructor(private readonly stateFile = DEFAULT_STATE_FILE) {}

  public async load(): Promise<ScraperState> {
    try {
      await access(this.stateFile);
      const raw = await readFile(this.stateFile, "utf-8");
      const state = JSON.parse(raw) as ScraperState;
      return state;
    } catch {
      return {};
    }
  }

  public async save(state: ScraperState): Promise<void> {
    await writeFile(this.stateFile, JSON.stringify(state, null, 2), "utf-8");
  }
}
