# AGENTS.md — Simulador de Margen IA (`margen-ia`)

> Protocolo técnico oficial del proyecto. Léelo junto con `MEMORY.md` antes de escribir o modificar código.

## 1. Propósito del Proyecto
**Simulador de Margen IA (`margen-ia`)** es una aplicación web **open-source (MIT), 100% determinista, sin claves API (ni propias ni del usuario), sin base de datos y sin datos personales**, pensada para **founders de SaaS IA, CTOs y agencias de automatización**.

Resuelve el dolor real de diciembre de 2026: con el lanzamiento de modelos de alto costo de salida (`GPT-6.3 Astra` a $40/M output y *Persistent Mode* hasta 24h, `Claude Opus 5.5 / Fable 5.2`, `Gemini 4 Neon / Hydrogen`) y agentes con decenas de herramientas MCP, los usuarios intensivos (*power users*) pueden destruir el margen bruto de un plan de tarifa plana sin que el equipo lo note a tiempo.

### Funcionalidades núcleo del MVP
1. **Selector de modelo real actualizado (dic 2026):** `GPT-6.3 Astra`, `Claude Opus 5.5`, `Claude Fable 5.2`, `Gemini 4 Neon`, `Gemini 4 Hydrogen`, `DeepSeek` — cada tarifa de entrada/salida/caché enlazada directamente a la página oficial de pricing del proveedor (cero cifras inventadas).
2. **Simulador de economía unitaria por cliente:**
   - Precio de suscripción mensual del SaaS/servicio (€/$) y coste fijo base opcional.
   - Perfil de uso: mensajes o ejecuciones/día, tokens promedio de entrada/salida, **número de herramientas MCP cargadas** (impacto en tokens de schema por turno) y modo *power user* / sesiones largas (*Persistent Mode*).
3. **Palancas de optimización comparadas en vivo:**
   - **Prompt Caching** (tasa de acierto configurable) y **Tool Retrieval (`defer_loading: true`)** (reducción de schemas cargados en cada turno).
   - Comparativa instantánea: *Sin optimizar vs. Con caché + `defer_loading`*.
4. **Métricas claras en tiempo real:**
   - Coste mensual estimado por cliente, margen bruto (€ y %), **punto de quiebre** (a partir de cuántos mensajes/día se pierde dinero con ese cliente) y tabla comparativa rápida entre modelos para el mismo escenario.
   - Botón de copiar resumen/escenario en Markdown o enlace compartible por query params (`?plan=29&model=...`) para enviarlo por Slack/LinkedIn.

## 2. Stack Tecnológico
- **Backend / Build / Lógica:** Node.js (`>= 20` LTS) + TypeScript (`strict: true`, `exactOptionalPropertyTypes: true`, `noUncheckedIndexedAccess: true`) + servidor HTTP nativo ligero (`node:http`) o bundle estático limpio sin frameworks pesados.
- **Frontend:** HTML5 semántico (`public/`), CSS modular externo con Design Tokens (estética limpia financiero-técnica en **modo claro de alta legibilidad**, WCAG 2.1 AA, tipografía tabular `tabular-nums`, sin `<style>` ni `<script>` inline con lógica), JS ES Modules externo (`public/js/`).
- **Calidad y Testing (Arnés ITV 7/7 desde el día 1):** `tsc --noEmit`, `node:test` + cobertura V8 nativa (`>= 75%` cubriendo fórmulas de coste, caché, `defer_loading` y punto de quiebre), Playwright E2E, `npm audit` (0 CVEs), GitHub Actions CI (`.github/workflows/ci.yml`) y hook `.githooks/pre-push`.

## 3. Arquitectura (Clean Architecture Ligera)
- `src/domain/`: catálogo inmutable de modelos y tarifas oficiales (`models.ts`, con URL oficial y fecha de verificación), tipos puros (`types.ts`) y motor determinista de cálculo de costes, ahorro por caché/`defer_loading` y punto de quiebre (`marginCalculator.ts`). Sin dependencias de Node/DOM/HTTP.
- `src/application/`: casos de uso (`SimulateMargin`, `CompareModels`).
- `src/infrastructure/`: logger estructurado fail-safe (`ErrorLogger.ts`).
- `src/interfaces/web/`: servidor HTTP nativo (`node:http`) con cabeceras de endurecimiento (`nosniff`, `SAMEORIGIN`, `Referrer-Policy`, CSP estricta) + endpoints JSON (`/api/health`, `/api/models`, `/api/simulate`).

## 4. Restricciones de Negocio y Seguridad
- **Cero claves API y cero datos personales:** prohibido pedir API keys, login, emails o cookies de rastreo.
- **Cero tarifas inventadas:** antes de fijar las tarifas en `src/domain/models.ts`, verificar vía búsqueda web oficial los precios públicos vigentes de cada proveedor y guardar la URL oficial y fecha de verificación en cada modelo.
- **Límites de calidad:** ningún archivo >450 líneas ni >75 ramas; separación estricta HTML/CSS/JS; 0 CVEs; cero falsos verdes en CI.
- **Contenido externo:** `README.md` (español neutro estricto, cero voseo) + `README.en.md` (inglés).

## 5. Design System (Estética Financiero-Técnica Limpia — Modo Claro)
- **PROHIBIDO el dark mode genérico de IA** (nada de fondos negros neón, gradientes violeta/cian ni tarjetas futuristas).
- **Modo claro limpio estilo herramienta financiera / SaaS B2B europeo:** fondo `#f6f8fa`, tarjetas `#ffffff`, bordes `#d0d7de`, texto carbón `#111827`, acento azul técnico `#0f3d6e` / `#005ea2`, semántica financiera clara (rentable `#166534`, alerta margen bajo `#92400e`, pérdida `#991b1b`), contraste WCAG 2.1 AA y números tabulares (`font-variant-numeric: tabular-nums`).

## 6. Despliegue
- **Destino:** subdominio aislado en el VPS de Martín (ej. `https://margen.creawebes.com` en puerto dedicado distinto de `4180` y de *Auditor Alfred*) mediante `./bin/deploy.sh` con variables en `.env` local (0 IPs ni credenciales en Git), **solo con aprobación explícita de Martín** tras validar en local con ITV 7/7 APTO.

## 7. Protocolo Obligatorio de Relevo Seguro entre Modelos (Handoff Sin Regresiones)
Al continuar trabajo previo o tras cambio de modelo (`<USER_SETTINGS_CHANGE>`):
1. Leer `MEMORY.md`, `AGENTS.md`, `.agents/AGENTS.md` y correr `git status`, `git log --oneline -5` y `git diff` antes de editar nada.
2. Prohibido `git checkout <commit/tag> -- <archivo>` o `git restore` sin auditar diff línea por línea y pedir permiso explícito a Martín.
3. Verificar integridad de assets/builds antes y después de compilar; cero cambios visuales sin diagnosticar causa raíz.
