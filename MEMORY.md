# MEMORY.md — Diario de Estudio
Memoria entre sesiones (≤50 líneas). Al empezar, léela; al terminar, actualícala.

## Estado actual
- App estática (HTML/CSS/JS puros, doble clic `file://`): cuentas con PIN (spec 004),
  sesiones, racha actual/mejor racha, minutos de semana, días del mes, mapa de calor
  12 semanas y animaciones con `prefers-reduced-motion`.
- Specs 001–004 CERRADAS (`Estado: implementada`); README.md en la raíz.
- `node --test` → **150/150 (30 suites)**; suite en `tests/app.test.js`.
- localStorage: `diario-estudio-cuentas` + `diario-estudio-activa`; la clave antigua
  `diario-estudio-sesiones` queda LATENTE (RF-12: no se lee ni se borra jamás).

## Decisiones (y por qué)
- Sin backend ni dependencias: se abre con doble clic (`file://`).
- **Fecha local**: `getTodayLocal()` única fuente de verdad; helpers
  `formatDateLocal`/`parseDateLocal`/`buildDateLocal` evitan UTC.
- **«Eliminar todo» por cuenta** (RF-10): `clearAccountData` vacía solo la activa, nunca
  `removeItem` global; la cuenta entera se borra con la frase `ELIMINAR MI CUENTA`.
- **Dark mode** slate #0f172a + ámbar #fbbf24, mono para datos; racha = hero, resto =
  chips; solo el número anima y `prefers-reduced-motion` lo desactiva.
- **Fecha de sesión** = hoy, `readonly` + `setInterval` 1 min (sin desfase al cruzar
  medianoche).
- **MCP chrome-devtools SOLO en el proyecto** (`opencode.json`, `mcp.servers`).

## Aprendizajes y errores a evitar
- **Bug UTC (3 veces)**: `toISOString()` y `new Date("AAAA-MM-DD")` dan UTC → +1 día.
  Regla: fechas solo con helpers locales; si la firma recibe `today`, nada de
  `new Date()` en el cuerpo (derívalo de `parseDateLocal(today)`).
- **`.hidden` faltante**: si el JS añade una clase, que exista en styles.css.
- **Mock de localStorage en tests**: restaurar en `after()`, no a nivel de módulo.
- **Contrato literal test↔código**: el texto que busca un test debe ser idéntico.
- **Mejor racha**: excluye fechas futuras; devuelve 0 si no hay fechas válidas.
- **Sin storage**: `try/catch` + `isStorageAvailable()`; avisar, no simular éxitos.
- **Verificación en vivo**: SOLO `new_page({ isolatedContext })`; `list_pages` antes de
  cada `evaluate`; cerrar la pestaña; jamás tocar el perfil real (principio 5).
- **Chrome DevTools**: `resize_page` no baja de ~490px (375px → Puppeteer); pestaña
  oculta recorta timers a ≥1s → `bringToFront()` antes de medir.
- **«ELIMINAR TODO» es lo único que borra** la clave vieja (no hay borrado al salir);
  recuperación de datos: grep en la BD/WAL de OpenCode.
- **Mapa de calor**: ratio ≥1.5:1 entre niveles (3:1 WCAG imposible en dark sRGB);
  celdas futuras inertes, días reales en `<button>` con `aria-label`.

## Próximos pasos
- Specs 001–004 cerradas; sin pendientes. Cambio nuevo = spec → plan → tasks → código
  (skill `sdd`), tests rojo→verde y verificación en vivo con el MCP.
