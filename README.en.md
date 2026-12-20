# AI Margin Simulator (`margen-ia`)

**Language / Idioma:** [Español](README.md) | English

[![CI — Simulador de Margen IA](https://github.com/20Luisma/margen-ia/actions/workflows/ci.yml/badge.svg)](https://github.com/20Luisma/margen-ia/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**Live Demo:** [https://margen.creawebes.com](https://margen.creawebes.com)

An open-source (MIT), deterministic, zero-API-key, zero-database, zero-telemetry web calculator to estimate **direct token costs and partial operating margin per customer** for applications and agents using LLM APIs.

## What It Estimates

Using configurable averages (plan price, base fixed cost per user, model, daily messages, input/output tokens, MCP tool count, and long-session multiplier), it calculates:
- **Estimated monthly API cost per customer** (input, output, and MCP schema overhead).
- **Partial operating margin** (monthly price minus estimated AI cost and base fixed cost).
- **Estimated break-even threshold** (approximate daily messages before a flat-rate customer turns negative).
- **Before/after comparison** applying an average **Prompt Caching** hit rate and deferred tool loading (`defer_loading`), plus a comparison table across the 8 cataloged models.

## Scope and Limitations

This project is a **token-cost and partial-margin simulator**, not a complete business financial model:
- **Excluded costs:** taxes (VAT), payment gateway fees, hosting, storage, support, API retries/failures, embeddings, and multimodal traffic (images, audio, or video).
- **Simplified Prompt Caching:** modeled as a single effective average hit rate on input tokens; provider-specific cache write fees, minimum prefix rules, and TTL behaviors are not individually simulated.
- **DeepSeek Off-Peak vs. Peak:** the catalog uses Off-Peak pricing (~79% of the week); official Peak hours (01:00–04:00 and 06:00–10:00 UTC Mon–Fri) double the rate (2×).
- **Static versioned catalog:** rates are manually stored in [`src/domain/models.ts`](src/domain/models.ts) with review date `2026-12-12` and links to each provider's pricing page; there is no automatic live scraping.

---

## Local Run (Mac / Linux)

Requirements: **Node.js >= 20 LTS** and **npm**.

```bash
git clone https://github.com/20Luisma/margen-ia.git && cd margen-ia && npm install && npm run start
```

Open in your browser:
- **`http://127.0.0.1:4181`** (explanatory landing page with reproducible example and glossary)
- **`http://127.0.0.1:4181/simulador`** (direct interactive simulator)

Optional environment variables (see [`.env.example`](.env.example)):
- `PORT` (defaults to `4181`)
- `HOST` (defaults to `127.0.0.1`)
- `SENTRY_DSN` (optional; fail-safe local-only JSON logging when unset)

---

## Configured Pricing Catalog (`2026-12-12`)

Rates in USD per **1 million tokens**, manually defined in [`src/domain/models.ts`](src/domain/models.ts):

| Model | Provider | Input (`$/1M`) | Cached (`$/1M`) | Output (`$/1M`) | Pricing Reference |
|---|---|---:|---:|---:|---|
| GPT-6.3 Astra | OpenAI | 8.00 | 0.400 | 40.00 | [platform.openai.com/pricing](https://platform.openai.com/pricing) |
| Claude Fable 5.2 | Anthropic | 8.00 | 0.200 | 40.00 | [docs.anthropic.com](https://docs.anthropic.com/en/docs/about-claude/pricing) |
| Claude Opus 5.5 | Anthropic | 4.00 | 0.200 | 20.00 | [docs.anthropic.com](https://docs.anthropic.com/en/docs/about-claude/pricing) |
| Claude Sonnet 5.5 | Anthropic | 2.00 | 0.100 | 10.00 | [docs.anthropic.com](https://docs.anthropic.com/en/docs/about-claude/pricing) |
| Gemini 4 Neon | Google | 3.00 | 0.150 | 15.00 | [ai.google.dev](https://ai.google.dev/gemini-api/docs/pricing) |
| Gemini 4 Hydrogen | Google | 1.50 | 0.075 | 7.50 | [ai.google.dev](https://ai.google.dev/gemini-api/docs/pricing) |
| DeepSeek V4 Pro (Off-Peak) | DeepSeek | 0.66 | 0.022 | 1.98 | [api-docs.deepseek.com](https://api-docs.deepseek.com/quick_start/pricing) |
| DeepSeek V4.1 Flash (Off-Peak) | DeepSeek | 0.15 | 0.003 | 0.60 | [api-docs.deepseek.com](https://api-docs.deepseek.com/quick_start/pricing) |

---

## Architecture

```mermaid
flowchart LR
  UI["Static UI (HTML · CSS · ES Modules)"]
  HTTP["HTTP Server (node:http · CSP · 16 KB · 60 req/min)"]
  APP["Application (SimulateMargin · CompareModels)"]
  DOM["Pure Domain (models.ts · marginCalculator.ts)"]
  OBS["Fail-Safe Observability (JSON ErrorLogger · optional Sentry)"]

  UI --> HTTP
  HTTP --> APP
  APP --> DOM
  HTTP --> OBS
```

**Key engineering decisions:**
- **Zero runtime npm dependencies:** native `node:http` server with strict TypeScript, CSP, path-traversal protection, 16 KB JSON body limit, and IP rate limiting (`429`).
- **Deterministic, versioned pricing:** rates are pinned in `src/domain/models.ts` with explicit review dates and links to official provider pages (no brittle scraping).
- **Fail-safe observability:** structured JSON logger redacts sensitive keys and never crashes the app when `SENTRY_DSN` is unset.

Stateless application with zero runtime npm dependencies (`node:http` + strict TypeScript):

- `src/domain/`: types, pricing catalog, range validation, and deterministic formulas (`marginCalculator.ts`). Zero Node or DOM dependencies.
- `src/application/`: use cases (`SimulateMargin`, `CompareModels`).
- `src/infrastructure/`: fail-safe JSON `ErrorLogger` with automatic redaction of sensitive keys.
- `src/interfaces/web/`: HTTP server with defensive headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `CSP`), path-traversal protection, 16 KB JSON body limit, and IP rate limiting (`60 req/min` on `POST /api/simulate`, HTTP `429`).
- `public/`: static semantic HTML UI, modular CSS, and framework-free ES Modules with zero cookies.

See [`docs/adr/ADR-001-arquitectura-calculo-determinista.md`](docs/adr/ADR-001-arquitectura-calculo-determinista.md) for design notes.

---

## Verification & Tests

```bash
npm run typecheck      # tsc --noEmit (strict, exactOptionalPropertyTypes, noUncheckedIndexedAccess)
npm run build          # Compile to dist/
npm run test:coverage  # node:test + native V8 coverage (>= 75% lines/functions, >= 65% branches)
npm run audit:deps     # npm audit (--audit-level=moderate)
npm run test:e2e       # Playwright E2E suite
```

## VPS Deployment (isolated port `4181`)

The repository includes [`bin/deploy.sh`](bin/deploy.sh) for PM2 + Nginx deployment without committing credentials or server IPs:

1. Copy `.env.example` to a local `.env` (`chmod 600`) and set `DEPLOY_HOST`, `DEPLOY_USER` (defaults to `deploy`), `DEPLOY_SSH_KEY`, `DEPLOY_DIR=/opt/margen-ia`, and `PORT=4181`.
2. Run `./bin/deploy.sh` to sync files, build (`npm run build`), reload PM2 (`margen-ia`), and verify `http://127.0.0.1:4181/api/health`.
3. Configure an Nginx `server` block with `proxy_pass http://127.0.0.1:4181` and enable HTTPS via Certbot once the DNS `A` record is set.

---

## License

Released under the [MIT License](LICENSE).
