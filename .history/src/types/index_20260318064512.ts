export interface ProxyOptions {
  server: string;
  username?: string;
  password?: string;
}

export interface BrowserOptions {
  headless: boolean;
  proxy?: ProxyOptions;
  userAgent?: string | "random";
  sessionFile?: string;
  timeout?: number;
}

export interface NavigateOptions {
  timeout?: number;
  respectRobots?: boolean;
  crawlDelayMs?: number;
}

export interface NavigationResult {
  url: string;
  statusCode: number | null;
}

export interface CaptureOptions {
  waitFor?: string;
  timeout?: number;
}

export interface ExtractedItem {
  text: string;
  href?: string;
  src?: string;
  attributes: Record<string, string>;
}

export interface ClickOptions {
  waitForNav?: boolean;
  timeout?: number;
}

export interface ScreenshotOptions {
  fullPage?: boolean;
  output?: string;
  format?: "png" | "jpeg";
}

export interface ScraperState {
  currentUrl?: string;
  lastCapture?: ExtractedItem[];
  historyPointer?: number;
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
