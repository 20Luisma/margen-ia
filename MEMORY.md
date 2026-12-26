# MEMORY.md — Simulador de Margen IA (`margen-ia`)

## Contexto General
- **Proyecto:** Simulador Real de Margen para SaaS y Agentes IA (`margen-ia`).
- **Origen:** Identificado el `2026-12-12` mediante `/radar_ia` tras el lanzamiento de **GPT-6.3 Astra + Persistent Mode (24h)** (11 dic 2026), **Gemini API Tool Retrieval (`defer_loading: true`)** y el análisis en Hacker News sobre *power users* destruyendo el margen bruto de SaaS IA con tarifa plana.
- **Propuesta de valor:** Herramienta web abierta (MIT), 100% determinista, **sin claves API, sin BD y sin datos personales**, para simular en segundos:
  - Coste real mensual por cliente según modelo (`2026-12-12`), uso diario y herramientas MCP cargadas.
  - Punto de quiebre exacto en mensajes/día.
  - Ahorro real activando **Prompt Caching** y **`defer_loading: true`** (Tool Retrieval).
  - Comparativa directa entre 11 modelos con enlaces verificables a sus páginas oficiales de pricing (`2026-12-21`).
- **Repo GitHub público:** `https://github.com/20Luisma/margen-ia` (licencia MIT).
- **Puerto asignado:** `PORT=4181` en local y futuro despliegue aislado en `https://margen.creawebes.com` (respetando el puerto `4180` ocupado en el VPS).

## Arquitectura Técnica
- **Stack implementado:** Node.js (`>= 20`) + TypeScript (`strict`, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`) + servidor HTTP nativo (`node:http`) + Frontend HTML5/CSS/JS modular en `public/` (modo claro financiero-técnico, WCAG 2.1 AA, `tabular-nums`, cero frameworks).
- **Testing y calidad:** `tsc --noEmit`, `node:test` + cobertura V8 nativa (**98,17 %** en líneas, 25/25 tests en verde incluyendo invariantes de punto de quiebre, round-trip de enlaces al `1 %` y HTTP `429` rate limiting), **11 modelos** verificados (`2026-12-21`), Playwright E2E (**4/4** en verde), `npm audit` (**0 CVEs**), `.github/workflows/ci.yml` en verde en PR #2, PR #4 y PR #7, `itv.config.json` y `.githooks/pre-push` activo.
- **ADRs:** `docs/adr/ADR-001-arquitectura-calculo-determinista.md`.

## Estado Actual y Próximos Pasos
- **Estado actual:** **En producción con HTTPS en vivo en [`https://margen.creawebes.com`](https://margen.creawebes.com)** + **ITV 7/7 APTO** + repo público en GitHub.
  - Repo público: `https://github.com/20Luisma/margen-ia` (`main`).
  - VPS (`/opt/margen-ia`): PM2 `margen-ia` (`online` en `127.0.0.1:4181`), Nginx + HTTPS Let's Encrypt activo en `https://margen.creawebes.com` (expira `2027-03-12`, renovación automática Certbot), sin tocar `pulso-ine-mcp` (`4180`).
- **Próximos pasos (opcionales):**
  - Fijar checkpoint estable con `/tag` (`v1.0.0` / `v-estable-2026-12-12`) si Martín lo aprueba, y actualizar homepage del repo en GitHub (`gh repo edit --homepage https://margen.creawebes.com`).

## Historial de Sesiones
- **2026-12-26 (Auditoría ITV v1.2 + Issue #6 / PR #7 + deploy a producción):** Pasada completa de ITV 7/7 **APTO** (nota: falso positivo `EU AI Act` con perfil `compliance: ["eu"]` por literal `'OpenAI'` en `src/domain/models.ts`). `prepare_domain_invariant_audit` detectó 3 bugs deterministas resueltos vía `Issue #6 → rama fix/domain-invariants → PR #7` (`CI` en verde, squash-merge `953d7b3`): (1) `exactCostPerRequest` por turno sin cuantización prematura de `aiCost` (eliminando deriva y falso `"Ilimitado"` en `breakEvenMessagesPerDay`), (2) `Math.floor(rawExact + 1e-9)` en `computeBreakEven` (sin sobreestimar `+1` a pérdida neta y protegiendo enteros exactos ante ruido IEEE-754), y (3) `normalizeRateParam` (`>= 1 ? value / 100 : value`) en `public/js/presets.js` para round-trip válido al `1 %`. Añadidos 6 tests de regresión (`marginCalculator.test.ts` + `presets.test.ts` → **25/25**, **98,17 %** líneas). Desplegado vía `./bin/deploy.sh` en `https://margen.creawebes.com` y verificado HTTP 200 en `/`, `/simulador`, `/api/health`, `POST /api/simulate` (`breakEvenMessagesPerDay: 12`) y `https://pulso.creawebes.com/`.
- **2026-12-12 (Auditoría externa + PR #2 y PR #4 con CI verde):** Circuito profesional `Issue #1 → PR #2` (paridad UI/API `saas-b2b`, cifras exactas Power User `399,27 €` / `-372,27 €` en portada y sección *Alcance y supuestos del cálculo*) e `Issue #3 → PR #4` (`InMemoryRateLimiter` 60 req/min/IP en `/api/simulate` → HTTP `429` + `Retry-After` y `DEPLOY_USER=deploy` por defecto en `.env.example`/`bin/deploy.sh`). Todo mergeado a `main` (`d1ce741`), desplegado en `https://margen.creawebes.com` y verificado 200 OK junto a `pulso.creawebes.com`.
- **2026-12-12 (Portada explicativa en `/` + simulador dedicado en `/simulador`):** Separación de la experiencia en portada explicativa con ejemplo numérico real y glosario llano (`public/index.html`, `public/css/landing.css`) y calculadora dedicada en `/simulador` (`public/simulador.html`, soporte `?preset=` y redirección `302` desde `/?...`); `node:test` **18/18** (98,16 % líneas), Playwright E2E **4/4**, redesplegado en `https://margen.creawebes.com`.
- **2026-12-12 (Producción HTTPS en vivo en `https://margen.creawebes.com`):** Registro DNS `A` configurado (`188.241.16.151`), certificado Let's Encrypt emitido vía Certbot (`--nginx --redirect`), verificación HTTP 200 en HTTPS (`/api/health`, `/`) y redirección 301 desde HTTP, manteniendo `https://pulso.creawebes.com` operativo.
- **2026-12-12 (Despliegue aislado en VPS — puerto `4181`):** Creación de `bin/deploy.sh` y `.env` local (`chmod 600`), despliegue a `/opt/margen-ia` con PM2 (`margen-ia` online en `127.0.0.1:4181`), configuración de Nginx (`/etc/nginx/sites-available/margen.creawebes.com`) y verificación HTTP 200 post-deploy respetando `pulso-ine-mcp` en `4180`.
- **2026-12-12 (MVP completo + ITV 7/7 APTO):** Implementación completa (`src/domain`, `src/application`, `src/infrastructure`, `src/interfaces/web`, `public/`, `tests/`, `e2e/`), migración de suite unitaria a `node:test` + cobertura V8 nativa (98,24 %), README bilingüe (`README.md` / `README.en.md`), CI + hook `pre-push`, ITV 7/7 APTO y publicación en `20Luisma/margen-ia`.
- **2026-12-12 (Bootstrap documental inicial):** Creación de carpeta `/Users/admin/Desktop/Proyectos/margen-ia` y estructura documental base.
