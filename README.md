# Simulador de Margen IA (`margen-ia`)

**Idioma / Language:** Español | [English](README.en.md)

[![CI — Simulador de Margen IA](https://github.com/20Luisma/margen-ia/actions/workflows/ci.yml/badge.svg)](https://github.com/20Luisma/margen-ia/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**Demo en vivo:** [https://margen.creawebes.com](https://margen.creawebes.com)

Calculadora web **open-source (MIT), 100 % determinista, sin claves API, sin base de datos y sin telemetría** para estimar la economía unitaria real de aplicaciones SaaS y agentes de IA.

Diseñada para fundadores de SaaS IA, CTOs y agencias de automatización que necesitan medir en segundos:
- El **coste mensual real por cliente** según modelo, volumen diario y tokens de entrada/salida.
- El **impuesto oculto de las herramientas MCP** al cargar schemas en cada turno (`mcpToolsCount * tokensPerMcpTool`) y el impacto de sesiones largas (*Persistent Mode*).
- El **punto de quiebre exacto** (a partir de cuántos mensajes diarios un *power user* vuelve negativo un plan de tarifa plana).
- El **ahorro comparativo real** al activar **Prompt Caching** y **Tool Retrieval (`defer_loading: true`)**, más una tabla comparativa entre 8 modelos verificados.

---

## Ejecución rápida en local (Mac / Linux)

Requisitos: **Node.js >= 20 LTS** y **npm**.

```bash
git clone https://github.com/20Luisma/margen-ia.git && cd margen-ia && npm install && npm run start
```

Luego abre en tu navegador:
- **`http://127.0.0.1:4181`** (portada explicativa con caso de uso y glosario)
- **`http://127.0.0.1:4181/simulador`** (simulador interactivo directo)

Variables opcionales (ver [`.env.example`](.env.example)):
- `PORT` (por defecto `4181`)
- `HOST` (por defecto `127.0.0.1`)
- `SENTRY_DSN` (opcional; el sistema funciona en modo local fail-safe si está vacío)

---

## Tarifas oficiales verificadas (`2026-12-12`)

Todos los precios están en USD por cada **1 millón de tokens** e incluyen enlace directo a la página oficial de cada proveedor en [`src/domain/models.ts`](src/domain/models.ts):

| Modelo | Proveedor | Input (`$/1M`) | Caché (`$/1M`) | Output (`$/1M`) | Fuente oficial |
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

## Arquitectura

Clean Architecture ligera sin dependencias externas en tiempo de ejecución (`node:http` nativo + TypeScript estricto):

- `src/domain/`: tipos puros, catálogo inmutable de precios, validación estricta y motor matemático (`marginCalculator.ts`). Sin dependencias de Node ni DOM.
- `src/application/`: casos de uso (`SimulateMargin`, `CompareModels`).
- `src/infrastructure/`: `ErrorLogger` JSON estructurado fail-safe con redacción automática de posibles credenciales.
- `src/interfaces/web/`: servidor HTTP endurecido (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `CSP`), protección anti path-traversal y límite de cuerpo JSON (`16 KB`).
- `public/`: interfaz en modo claro financiero-técnico accesible (WCAG 2.1 AA), CSS modular y ES Modules sin frameworks ni rastreo.

Consulta [`docs/adr/ADR-001-arquitectura-calculo-determinista.md`](docs/adr/ADR-001-arquitectura-calculo-determinista.md) para los detalles de diseño.

---

## Verificación y calidad

```bash
npm run typecheck      # tsc --noEmit (strict, exactOptionalPropertyTypes, noUncheckedIndexedAccess)
npm run build          # Compila a dist/
npm run test:coverage  # node:test + cobertura V8 nativa con umbral >= 75%
npm run audit:deps     # Auditoría npm (0 CVEs)
npm run test:e2e       # Suite Playwright E2E
```

## Despliegue en VPS (aislado en puerto `4181`)

El proyecto incluye el script oficial [`bin/deploy.sh`](bin/deploy.sh) para desplegar de forma aislada con PM2 y Nginx (sin credenciales ni IPs en Git):

1. Copia `.env.example` a `.env` local (`chmod 600`) y completa `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`, `DEPLOY_DIR=/opt/margen-ia` y `PORT=4181`.
2. Ejecuta `./bin/deploy.sh` para sincronizar el código, compilar TypeScript (`npm run build`), levantar PM2 (`margen-ia`) y verificar `http://127.0.0.1:4181/api/health`.
3. Configura el bloque `server` de Nginx haciendo `proxy_pass` a `http://127.0.0.1:4181` y activa HTTPS con Certbot (`certbot --nginx -d margen.creawebes.com`) una vez apuntado el registro DNS `A`.

---

## Licencia

Distribuido bajo licencia [MIT](LICENSE).
