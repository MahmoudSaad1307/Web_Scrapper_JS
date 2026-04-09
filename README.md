# scraper-cli

Production-ready Web Scraper CLI built with Node.js 22, TypeScript, Playwright, Commander, Zod, Drizzle, and SQLite.

## Prerequisites

- Node.js 22+
- npm 10+
- Playwright browser binaries

```bash
npx playwright install
```

## Installation

Local development:

```bash
npm install
npm run build
```

Global install from local checkout:

```bash
npm install -g .
```

## Environment setup

Create `.env` from `.env.example`.

| Variable | Description |
|---|---|
| `SCRAPER_DB_URL` | SQLite URL, defaults to `file:.scraper.db` |
| `SCRAPER_LOG_LEVEL` | Pino level (`info`, `debug`, etc.) |
| `SCRAPER_DEFAULT_HEADLESS` | Default headless mode |
| `SCRAPER_DEFAULT_TIMEOUT` | Default timeout in milliseconds |
| `SCRAPER_PROXY_SERVER` | Proxy server URL |
| `SCRAPER_PROXY_USERNAME` | Proxy username |
| `SCRAPER_PROXY_PASSWORD` | Proxy password |
| `SCRAPER_USERNAME` | Login username fallback |
| `SCRAPER_PASSWORD` | Login password fallback |
| `SCRAPER_RESPECT_ROBOTS` | Respect robots by default |
| `SCRAPER_CRAWL_DELAY_MS` | Crawl delay override in milliseconds |

## Command reference

### `scraper navigate <url>`

- `--headless`
- `--timeout <ms>`
- `--session <file>`
- `--proxy <server>`
- `--respect-robots`
- `--crawl-delay <ms>`

### `scraper show-code`

- `--headless`
- `--timeout <ms>`
- `--session <file>`

### `scraper capture <selector>`

- `--output <file>`
- `--format json|csv`
- `--wait-for <selector>`
- `--headless`
- `--timeout <ms>`
- `--session <file>`

### `scraper click <selector>`

- `--wait-for-nav`
- `--headless`
- `--timeout <ms>`
- `--session <file>`

### `scraper screenshot`

- `--full-page`
- `--output <path>`
- `--format png|jpeg`
- `--headless`
- `--timeout <ms>`
- `--session <file>`

### `scraper history`

- No options

### `scraper save <output>`

- `--format json|csv`
- `--append`

### `scraper run <script.json>`

- `--dry-run`
- `--concurrency <n>`
- `--delay <ms>`
- `--headless`
- `--timeout <ms>`
- `--session <file>`

### `scraper login <url>`

- `--username-selector`
- `--password-selector`
- `--submit-selector`
- `--headless`
- `--timeout <ms>`
- `--session <file>`

## Workflow examples

Three scripts are included under `scripts/`:

- `example-workflow.json`: navigate, wait, capture, save JSON, screenshot.
- `login-and-scrape.json`: authenticated scrape flow.
- `paginate-products.json`: built-in paginate action and CSV save.

Run a workflow:

```bash
scraper run scripts/example-workflow.json --concurrency 2 --delay 1200
```

## Sample outputs

Capture output:

```json
[
  {
    "text": "Product Name",
    "href": "https://example.com/product",
    "src": "https://cdn.example.com/img.jpg",
    "attributes": {
      "data-id": "42",
      "class": "product-card"
    }
  }
]
```

History output:

```text
URL	TIMESTAMP	STATUS
https://example.com/products	2026-03-18T10:12:22.000Z	200
```

## Anti-bot notes

- Uses `playwright-extra` with stealth plugin to improve browser fingerprint realism.
- Simulates human-like mouse movement before click actions.
- Supports proxy configuration via CLI or environment.
- Rotates through curated, real Chrome user agents.
- Honors `robots.txt` policy and crawl delay.

## Architecture diagram

```mermaid
flowchart TD
    CLI[Commander CLI] --> Commands[Command Handlers]
    Commands --> Runtime[Runtime Context]
    Runtime --> BrowserService[BrowserService]
    Runtime --> ScraperService[ScraperService]
    ScraperService --> RobotsService[RobotsService]
    Commands --> State[StateManager]
    Commands --> RulesEngine[RulesEngine]
    RulesEngine --> ScraperService
    Commands --> DB[Drizzle + libSQL]
    DB --> SQLite[(SQLite)]
```

## Scaling guide

- Replace local `p-queue` orchestration with BullMQ on Redis.
- Move workflow execution into worker processes for isolated browser workloads.
- Add job deduplication keys per domain and script hash.
- Aggregate extraction results through a durable result store.
- Run Playwright workers in Docker containers with pinned browser versions.
- Scale horizontally via queue depth and autoscaling workers.

## Implementation notes

### Why Playwright over Puppeteer

- Supports Chromium, Firefox, and WebKit under one API.
- Uses BrowserContext isolation with native `storageState` persistence.
- Provides stronger auto-wait behavior, reducing flaky manual waits.
- Works cleanly with `playwright-extra` stealth integration.
- Has active maintenance and broad ecosystem momentum.

### How to scale to a distributed scraping system

- Introduce BullMQ queues and per-domain routing.
- Run multiple worker pools with configurable proxy regions.
- Persist runs, states, and extraction blobs in shared storage.
- Add centralized retry, dead-letter queues, and observability.
- Containerize workers for reproducible browser environments.

### How to avoid getting blocked at scale

- Pair UA rotation with stealth fingerprint hardening.
- Prefer residential/mobile proxies for sensitive targets.
- Integrate CAPTCHA solve providers behind a policy layer.
- Add behavioral mimicry and adaptive pacing strategies.
- Monitor TLS and transport fingerprints, not just headers.
