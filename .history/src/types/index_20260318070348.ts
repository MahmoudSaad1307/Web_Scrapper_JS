export interface ProxyOptions {
  server: string;
  username?: string | undefined;
  password?: string | undefined;
}

export interface BrowserOptions {
  headless: boolean;
  proxy?: ProxyOptions | undefined;
  userAgent?: string | "random" | undefined;
  sessionFile?: string | undefined;
  timeout?: number | undefined;
}

export interface NavigateOptions {
  timeout?: number | undefined;
  respectRobots?: boolean | undefined;
  crawlDelayMs?: number | undefined;
}

export interface NavigationResult {
  url: string;
  statusCode: number | null;
}

export interface CaptureOptions {
  waitFor?: string | undefined;
  timeout?: number | undefined;
}

export interface ExtractedItem {
  text: string;
  href?: string | undefined;
  src?: string | undefined;
  attributes: Record<string, string>;
}

export interface ClickOptions {
  waitForNav?: boolean | undefined;
  timeout?: number | undefined;
}

export interface ScreenshotOptions {
  fullPage?: boolean | undefined;
  output?: string | undefined;
  format?: "png" | "jpeg" | undefined;
}

export interface ScraperState {
  currentUrl?: string | undefined;
  lastCapture?: ExtractedItem[] | undefined;
  historyPointer?: number | undefined;
}

export type ScraperErrorCode =
  | "SELECTOR_NOT_FOUND"
  | "NAVIGATION_FAILED"
  | "TIMEOUT"
  | "SESSION_EXPIRED"
  | "ROBOTS_DISALLOWED"
  | "VALIDATION_ERROR"
  | "NETWORK_ERROR";

export interface WorkflowConfig {
  headless?: boolean;
  delay?: number;
  retries?: number;
  concurrency?: number;
  userAgent?: string | "random";
}

export interface WorkflowContext {
  variables: Record<string, unknown>;
}
