export interface RobotsResult {
  allowed: boolean;
  crawlDelayMs: number;
}

interface RuleGroup {
  userAgents: string[];
  disallow: string[];
  crawlDelay?: number;
}

export class RobotsService {
  public async check(url: string, userAgent = "*"): Promise<RobotsResult> {
    const target = new URL(url);
    const robotsUrl = `${target.origin}/robots.txt`;
    try {
      const response = await fetch(robotsUrl);
      if (!response.ok) {
        return { allowed: true, crawlDelayMs: 0 };
      }
      const text = await response.text();
      const groups = this.parse(text);
      const matched = this.findGroup(groups, userAgent);
      if (!matched) {
        return { allowed: true, crawlDelayMs: 0 };
      }
      const disallowed = matched.disallow.some((path) =>
        target.pathname.startsWith(path)
      );
      return {
        allowed: !disallowed,
        crawlDelayMs: matched.crawlDelay ? matched.crawlDelay * 1000 : 0
      };
    } catch {
      return { allowed: true, crawlDelayMs: 0 };
    }
  }

  private parse(content: string): RuleGroup[] {
    const lines = content.split(/\r?\n/).map((line) => line.trim());
    const groups: RuleGroup[] = [];
    let current: RuleGroup | undefined;
    for (const line of lines) {
      if (!line || line.startsWith("#")) {
        continue;
      }
      const [rawKey, ...values] = line.split(":");
      const key = rawKey?.trim().toLowerCase();
      const value = values.join(":").trim();
      if (!key) {
        continue;
      }
      if (key === "user-agent") {
        if (!current || current.disallow.length > 0 || current.crawlDelay) {
          current = { userAgents: [], disallow: [] };
          groups.push(current);
        }
        current.userAgents.push(value.toLowerCase());
      } else if (key === "disallow" && current) {
        if (value) {
          current.disallow.push(value);
        }
      } else if (key === "crawl-delay" && current) {
        const numeric = Number(value);
        if (!Number.isNaN(numeric) && numeric >= 0) {
          current.crawlDelay = numeric;
        }
      }
    }
    return groups;
  }

  private findGroup(groups: RuleGroup[], userAgent: string): RuleGroup | undefined {
    const normalized = userAgent.toLowerCase();
    return (
      groups.find((group) => group.userAgents.some((ua) => normalized.includes(ua))) ??
      groups.find((group) => group.userAgents.includes("*"))
    );
  }
}
