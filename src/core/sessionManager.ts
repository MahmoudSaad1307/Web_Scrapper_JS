import { access } from "node:fs/promises";

const DEFAULT_SESSION_FILE = ".scraper-session.json";

export class SessionManager {
  public constructor(private readonly sessionFile = DEFAULT_SESSION_FILE) {}

  public getSessionFile(): string {
    return this.sessionFile;
  }

  public async exists(): Promise<boolean> {
    try {
      await access(this.sessionFile);
      return true;
    } catch {
      return false;
    }
  }
}
