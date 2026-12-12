# AI Margin Simulator (`margen-ia`)

**Language / Idioma:** [Español](README.md) | English

[![CI — Simulador de Margen IA](https://github.com/20Luisma/margen-ia/actions/workflows/ci.yml/badge.svg)](https://github.com/20Luisma/margen-ia/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**Live Demo:** [https://margen.creawebes.com](https://margen.creawebes.com)

An **open-source (MIT), 100% deterministic, zero-API-key, zero-database, zero-telemetry** web simulator to calculate real unit economics for AI SaaS products and agentic workflows.

Built for AI SaaS founders, CTOs, and automation agencies to quantify in seconds:
- **Real monthly AI cost per customer** based on model pricing, daily usage, and input/output token shapes.
- The **hidden MCP tool-schema tax** (`mcpToolsCount * tokensPerMcpTool` per turn) and long-session overhead (*Persistent Mode*).
- Exact **break-even daily message limit** (where a power user turns a flat-rate subscription unprofitable).
- Side-by-side **real savings** from enabling **Prompt Caching** and **Tool Retrieval (`defer_loading: true`)**, plus an instant comparison across 8 verified models.

---

## Quick Local Run (Mac / Linux)

Requirements: **Node.js >= 20 LTS** and **npm**.

```bash
git clone https://github.com/20Luisma/margen-ia.git && cd margen-ia && npm install && npm run start
```

Open in your browser:
- **`http://127.0.0.1:4181`** (explanatory landing page with concrete example and glossary)
- **`http://127.0.0.1:4181/simulador`** (direct interactive simulator)

Optional environment variables (see [`.env.example`](.env.example)):
- `PORT` (defaults to `4181`)
- `HOST` (defaults to `127.0.0.1`)
- `SENTRY_DSN` (optional; fail-safe local-only JSON logging when unset)

---

## Verified Official Model Pricing (`2026-12-12`)

All rates are in USD per **1 million tokens** and link directly to each provider's official pricing page in [`src/domain/models.ts`](src/domain/models.ts):

| Model | Provider | Input (`$/1M`) | Cached (`$/1M`) | Output (`$/1M`) | Official Source |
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

Lightweight Clean Architecture with zero runtime npm dependencies (`node:http` + strict TypeScript):

- `src/domain/`: pure types, immutable verified pricing catalog, strict payload validation, and deterministic unit economics engine (`marginCalculator.ts`).
- `src/application/`: use cases (`SimulateMargin`, `CompareModels`).
- `src/infrastructure/`: fail-safe structured JSON `ErrorLogger` with automatic secret/token redaction.
- `src/interfaces/web/`: hardened HTTP server (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `CSP`), path-traversal protection, and 16 KB JSON body limit.
- `public/`: WCAG 2.1 AA light-mode financial UI, modular CSS tokens, and framework-free ES Modules.

See [`docs/adr/ADR-001-arquitectura-calculo-determinista.md`](docs/adr/ADR-001-arquitectura-calculo-determinista.md) for architecture notes.

---

## Verification & Quality Checks

```bash
npm run typecheck      # tsc --noEmit (strict, exactOptionalPropertyTypes, noUncheckedIndexedAccess)
npm run build          # Compile to dist/
npm run test:coverage  # node:test + native V8 coverage (>= 75% thresholds)
npm run audit:deps     # npm audit (0 CVEs)
npm run test:e2e       # Playwright E2E suite
```

## VPS Deployment (isolated on port `4181`)

The repository includes [`bin/deploy.sh`](bin/deploy.sh) for isolated PM2 + Nginx deployment (zero credentials or server IPs committed to Git):

1. Copy `.env.example` to a local `.env` (`chmod 600`) and set `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`, `DEPLOY_DIR=/opt/margen-ia`, and `PORT=4181`.
2. Run `./bin/deploy.sh` to sync source files, build TypeScript (`npm run build`), start/reload PM2 (`margen-ia`), and verify `http://127.0.0.1:4181/api/health`.
3. Point your Nginx `server` block to `http://127.0.0.1:4181` and enable HTTPS via Certbot (`certbot --nginx -d margen.creawebes.com`) once the DNS `A` record is live.

---

## License

Released under the [MIT License](LICENSE).
