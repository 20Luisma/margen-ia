# MEMORY.md — Simulador de Margen IA (`margen-ia`)

## Contexto General
- **Proyecto:** Simulador Real de Margen para SaaS y Agentes IA (`margen-ia`).
- **Origen:** Identificado el `2026-12-12` mediante `/radar_ia` tras el lanzamiento de **GPT-6.3 Astra + Persistent Mode (24h)** (11 dic 2026), **Gemini API Tool Retrieval (`defer_loading: true`)** y el análisis en Hacker News sobre *power users* destruyendo el margen bruto de SaaS IA con tarifa plana.
- **Propuesta de valor:** Herramienta web abierta (MIT), 100% determinista, **sin claves API, sin BD y sin datos personales**, para simular en segundos:
  - Coste real mensual por cliente según modelo (`2026-12-12`), uso diario y herramientas MCP cargadas.
  - Punto de quiebre exacto en mensajes/día.
  - Ahorro real activando **Prompt Caching** y **`defer_loading: true`** (Tool Retrieval).
  - Comparativa directa entre 8 modelos con enlaces verificables a sus páginas oficiales de pricing.
- **Repo GitHub público:** `https://github.com/20Luisma/margen-ia` (licencia MIT).
- **Puerto asignado:** `PORT=4181` en local y futuro despliegue aislado en `https://margen.creawebes.com` (respetando el puerto `4180` ocupado en el VPS).

## Arquitectura Técnica
- **Stack implementado:** Node.js (`>= 20`) + TypeScript (`strict`, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`) + servidor HTTP nativo (`node:http`) + Frontend HTML5/CSS/JS modular en `public/` (modo claro financiero-técnico, WCAG 2.1 AA, `tabular-nums`, cero frameworks).
- **Testing y calidad:** `tsc --noEmit`, `node:test` + cobertura V8 nativa (**98,24 %** en líneas, 17/17 tests en verde), Playwright E2E (**4/4** en verde), `npm audit` (**0 CVEs**), `.github/workflows/ci.yml` sin falsos verdes, `itv.config.json` y `.githooks/pre-push` activo.
- **ADRs:** `docs/adr/ADR-001-arquitectura-calculo-determinista.md`.

## Estado Actual y Próximos Pasos
- **Estado actual:** **Desplegado en VPS (aislado en puerto `4181`) + ITV 7/7 APTO + repo público en GitHub.**
  - Repo público: `https://github.com/20Luisma/margen-ia` (`main`).
  - VPS (`/opt/margen-ia`): PM2 `margen-ia` (`online` en `127.0.0.1:4181`), Nginx configurado para `margen.creawebes.com` (HTTP 200 verificado vía `Host: margen.creawebes.com` en `/`, `/api/health` y `/api/simulate`), sin tocar `pulso-ine-mcp` (`4180`).
- **Próximos pasos (pendiente de DNS de Martín):**
  - Crear registro DNS `A` para `margen.creawebes.com` apuntando a la IP del VPS y correr `certbot --nginx -d margen.creawebes.com` para activar HTTPS.

## Historial de Sesiones
- **2026-12-12 (Despliegue aislado en VPS — puerto `4181`):** Creación de `bin/deploy.sh` y `.env` local (`chmod 600`), despliegue a `/opt/margen-ia` con PM2 (`margen-ia` online en `127.0.0.1:4181`), configuración de Nginx (`/etc/nginx/sites-available/margen.creawebes.com`) y verificación HTTP 200 post-deploy respetando `pulso-ine-mcp` en `4180`.
- **2026-12-12 (MVP completo + ITV 7/7 APTO):** Implementación completa (`src/domain`, `src/application`, `src/infrastructure`, `src/interfaces/web`, `public/`, `tests/`, `e2e/`), migración de suite unitaria a `node:test` + cobertura V8 nativa (98,24 %), README bilingüe (`README.md` / `README.en.md`), CI + hook `pre-push`, ITV 7/7 APTO y publicación en `20Luisma/margen-ia`.
- **2026-12-12 (Bootstrap documental inicial):** Creación de carpeta `/Users/admin/Desktop/Proyectos/margen-ia` y estructura documental base.
