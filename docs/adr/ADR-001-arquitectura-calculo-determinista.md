# ADR-001: Arquitectura de Cálculo Determinista sin API Keys ni Base de Datos

- **Fecha:** 2026-12-12
- **Estado:** Propuesto / Base del MVP

## Contexto
Los founders de SaaS de IA y CTOs necesitan estimar rápidamente el impacto en margen bruto de nuevos modelos de diciembre de 2026 (`GPT-6.3 Astra`, `Claude Opus 5.5 / Fable 5.2`, `Gemini 4 Neon / Hydrogen`, `DeepSeek`), el coste oculto de cargar schemas de herramientas MCP en cada turno y el ahorro real de *Prompt Caching* y *Tool Retrieval* (`defer_loading: true`).

## Decisión
1. **Cero claves API y cero llamadas externas en tiempo de ejecución:** el catálogo de tarifas oficiales se versiona en `src/domain/models.ts` con URL oficial y fecha de verificación explícita.
2. **Motor determinista puro en `src/domain/marginCalculator.ts`:** todas las fórmulas (tokens de entrada/salida, overhead de schemas MCP, ahorro por `promptCaching` y `defer_loading`, margen bruto y punto de quiebre en mensajes/día) son funciones puras testeadas con `node:test` + cobertura V8 nativa (>= 75% cobertura).
3. **Cero base de datos y cero datos personales:** los escenarios se pueden compartir mediante parámetros de URL (`query string`) sin almacenar información del usuario en el servidor.

## Consecuencias
- **Positivas:** latencia instantánea (<5 ms), 0 € de coste variable ante picos de tráfico viral (ej. LinkedIn), superficie de ataque mínima (sin SQL ni credenciales) y 100% reproducible en tests.
- **A vigilar:** las tarifas públicas de los proveedores cambian periódicamente; se mostrará visiblemente la fecha de última verificación junto a los enlaces oficiales para transparencia total.
