# Simulador de Margen IA (`margen-ia`)

**Idioma / Language:** Español | [English](README.en.md)

[![CI — Simulador de Margen IA](https://github.com/20Luisma/margen-ia/actions/workflows/ci.yml/badge.svg)](https://github.com/20Luisma/margen-ia/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**Demo en vivo:** [https://margen.creawebes.com](https://margen.creawebes.com)

Calculadora web open-source (MIT), determinista, sin claves API, sin base de datos y sin telemetría para estimar el **coste directo de tokens y el margen operativo parcial por cliente** en aplicaciones y agentes que consumen modelos de IA.

## Qué calcula

A partir de promedios configurables (precio del plan, coste fijo base por usuario, modelo, mensajes diarios, tokens de entrada/salida, número de herramientas MCP y multiplicador de sesiones largas), estima:
- **Coste mensual estimado de API por cliente** (entrada, salida y sobrecarga de esquemas MCP).
- **Margen operativo parcial** (precio mensual menos coste estimado de IA y coste fijo base).
- **Punto de equilibrio estimado** (mensajes diarios aproximados a partir de los cuales el cliente entra en negativo).
- **Comparativa antes/después** aplicando una tasa media de **Prompt Caching** y reducción por carga diferida (`defer_loading`), además de la tabla comparativa entre los 8 modelos del catálogo.

## Alcance y limitaciones

Esta herramienta es un **simulador de coste de tokens y margen parcial**, no un modelo financiero completo de empresa:
- **Costes no incluidos:** impuestos (IVA), comisiones de pasarela de pago, hosting, almacenamiento, soporte, reintentos o errores de API, embeddings ni tráfico multimodal (imagen, audio o vídeo).
- **Prompt Caching simplificado:** se modela mediante una tasa media efectiva de acierto sobre la entrada; no reproduce reglas específicas de escritura en caché, prefijos mínimos ni TTL de cada proveedor.
- **DeepSeek valle/punta:** el catálogo usa tarifa Off-Peak (~79 % de la semana); en horas Peak oficiales (01:00–04:00 y 06:00–10:00 UTC L–V) el coste se duplica (2×).
- **Catálogo estático versionado:** las tarifas están fijadas manualmente en [`src/domain/models.ts`](src/domain/models.ts) con fecha de revisión `2026-12-12` y enlace a la página de precios de cada proveedor; no hay actualización automática en tiempo real.

---

## Ejecución en local (Mac / Linux)

Requisitos: **Node.js >= 20 LTS** y **npm**.

```bash
git clone https://github.com/20Luisma/margen-ia.git && cd margen-ia && npm install && npm run start
```

Luego abre en el navegador:
- **`http://127.0.0.1:4181`** (portada explicativa con ejemplo reproducible y glosario)
- **`http://127.0.0.1:4181/simulador`** (simulador interactivo directo)

Variables opcionales (ver [`.env.example`](.env.example)):
- `PORT` (por defecto `4181`)
- `HOST` (por defecto `127.0.0.1`)
- `SENTRY_DSN` (opcional; funciona en modo local fail-safe si está vacío)

---

## Catálogo de tarifas configurado (`2026-12-12`)

Precios en USD por cada **1 millón de tokens**, definidos manualmente en [`src/domain/models.ts`](src/domain/models.ts):

| Modelo | Proveedor | Input (`$/1M`) | Caché (`$/1M`) | Output (`$/1M`) | Referencia de pricing |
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

```mermaid
flowchart LR
  UI["Interfaz Estática (HTML · CSS · ES Modules)"]
  HTTP["Servidor HTTP (node:http · CSP · 16 KB · 60 req/min)"]
  APP["Aplicación (SimulateMargin · CompareModels)"]
  DOM["Dominio Puro (models.ts · marginCalculator.ts)"]
  OBS["Observabilidad Fail-Safe (ErrorLogger JSON · Sentry opcional)"]

  UI --> HTTP
  HTTP --> APP
  APP --> DOM
  HTTP --> OBS
```

**Decisiones técnicas clave:**
- **Cero dependencias de runtime:** servidor `node:http` nativo con TypeScript estricto, CSP, anti path-traversal, límite JSON de 16 KB y rate limiting por IP (`429`).
- **Cálculo 100 % determinista y versionado:** las tarifas viven en `src/domain/models.ts` con fecha de revisión explícita y enlace oficial a cada proveedor (sin scraping frágil ni alucinaciones).
- **Observabilidad fail-safe:** el logger JSON redacta claves sensibles y nunca rompe la aplicación si `SENTRY_DSN` está vacío.

Aplicación stateless sin dependencias externas en tiempo de ejecución (`node:http` nativo + TypeScript estricto):

- `src/domain/`: tipos, catálogo de precios, validación de rangos y fórmulas deterministas (`marginCalculator.ts`). Sin dependencias de Node ni DOM.
- `src/application/`: casos de uso (`SimulateMargin`, `CompareModels`).
- `src/infrastructure/`: `ErrorLogger` JSON fail-safe con redacción de claves sensibles.
- `src/interfaces/web/`: servidor HTTP con cabeceras de seguridad (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `CSP`), protección anti path-traversal, límite de cuerpo JSON (`16 KB`) y rate limiting por IP (`60 req/min` en `POST /api/simulate`, HTTP `429`).
- `public/`: interfaz estática en HTML semántico, CSS modular y ES Modules sin frameworks ni cookies.

Consulta [`docs/adr/ADR-001-arquitectura-calculo-determinista.md`](docs/adr/ADR-001-arquitectura-calculo-determinista.md) para las decisiones de diseño.

---

## Verificación y pruebas

```bash
npm run typecheck      # tsc --noEmit (strict, exactOptionalPropertyTypes, noUncheckedIndexedAccess)
npm run build          # Compila a dist/
npm run test:coverage  # node:test + cobertura V8 nativa (umbrales >= 75% líneas/funciones, >= 65% ramas)
npm run audit:deps     # Auditoría npm (--audit-level=moderate)
npm run test:e2e       # Suite Playwright E2E
```

## Despliegue en VPS (puerto aislado `4181`)

El repositorio incluye [`bin/deploy.sh`](bin/deploy.sh) para desplegar con PM2 y Nginx sin almacenar credenciales ni IPs en Git:

1. Copia `.env.example` a `.env` local (`chmod 600`) y completa `DEPLOY_HOST`, `DEPLOY_USER` (por defecto `deploy`), `DEPLOY_SSH_KEY`, `DEPLOY_DIR=/opt/margen-ia` y `PORT=4181`.
2. Ejecuta `./bin/deploy.sh` para sincronizar el código, compilar (`npm run build`), recargar PM2 (`margen-ia`) y comprobar `http://127.0.0.1:4181/api/health`.
3. Configura un bloque `server` en Nginx con `proxy_pass http://127.0.0.1:4181` y activa HTTPS con Certbot una vez configurado el registro DNS `A`.

---

## Licencia

Distribuido bajo licencia [MIT](LICENSE).
