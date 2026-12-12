# Workspace Rules — Simulador de Margen IA (`margen-ia`)

- Leer siempre `AGENTS.md` y `MEMORY.md` en la raíz antes de tocar código.
- Cero claves API (ni propias ni del usuario), cero base de datos y cero datos personales.
- Toda tarifa de modelo incluida en `src/domain/models.ts` debe estar verificada en fuente oficial con URL y fecha de revisión.
- **Diseño modo claro financiero-técnico:** fondo `#f6f8fa`, superficies `#ffffff`, acento azul técnico `#0f3d6e`, números tabulares, WCAG 2.1 AA. PROHIBIDO dark mode negro/neón genérico de IA.
- Mantener separación estricta: `src/domain` sin dependencias de Node/HTTP; `public/` con HTML semántico, CSS modular externo y JS externo (sin `<style>` ni `<script>` inline con lógica).
- **Cláusula obligatoria de Relevo Seguro (Handoff):** al continuar trabajo previo o tras cambio de modelo, leer `MEMORY.md`, `AGENTS.md`, correr `git status`, `git log --oneline -5` y `git diff`; prohibido `git checkout <commit/tag> -- <archivo>` o `git restore` sin auditar diff y pedir permiso explícito a Martín.
