# AGENTS.md — Diario de Estudio
Web estática para registrar sesiones de estudio y motivarse viendo la racha de días
seguidos. Proyecto didáctico: el código debe poder entenderlo alguien que empieza a
programar.

## Stack y estructura
- HTML, CSS y JavaScript puros: sin frameworks, librerías, npm, bundler ni build.
- `index.html` (estructura), `styles.css` (estilos), `app.js` (lógica y datos),
`README.md` (documentación del proyecto para quien lo reciba).
- Debe funcionar abriendo `index.html` con doble clic (`file://`): nada de módulos ES
(`type="module"`), `fetch` a archivos locales ni nada que requiera servidor.

## Convenciones
- Textos de la interfaz en español.
- Código simple, nombres descriptivos y comentarios solo donde aporten.
- Diseño limpio y responsive; cualquier pantalla nueva debe verse bien en el móvil.
- **UI dark mode** (slate #0f172a), acento ámbar (#fbbf24), tipografía mono para datos (SF Mono/Fira Code).
- **Streak = hero visual** (número grande, mono, ámbar). Métricas secundarias = chips compactos.
- **Motion respetuosa**: fire emoji + número de racha (animación, spec 002); `prefers-reduced-motion` desactiva todo.

## Datos (spec 004, cuentas con PIN)
- localStorage con dos claves: `diario-estudio-cuentas`: array de
`{ name, pin, sessions }` (cada `sessions` es un array de `{ date: "AAAA-MM-DD", topic,
minutes }`), y `diario-estudio-activa`: nombre de la cuenta iniciada (o ausente).
- La clave antigua `diario-estudio-sesiones` es **latente**: RF-12 prohíbe leerla o
borrarla jamás (el historial previo no pertenece a ninguna cuenta).
- Si cambias la forma de los datos, mantén compatibilidad con lo ya guardado o el usuario
perderá sus sesiones.

## Fechas y racha (fácil equivocarse)
- Trabaja siempre con la fecha local del usuario. Nunca uses `toISOString()` ni `new
Date("AAAA-MM-DD")`: se interpretan en UTC y desplazan el día.
- **NUNCA uses `toISOString()` ni `new Date("YYYY-MM-DD")` para obtener "hoy" local**: devuelven UTC. Usa `getFullYear()/getMonth()/getDate()` (métodos locales). `getTodayLocal()` es la única fuente de verdad.
- **Helper único `formatDateLocal(date)`** para YYYY-MM-DD local. Prohibido `toISOString()` en cualquier cálculo de fecha local (incluye `getMondayThisWeek`, `calculateStreak`, etc.).
- **Helpers de parsing/construcción**: `parseDateLocal(str)` y `buildDateLocal(year, month, day)` para manipular fechas sin UTC.
- **Racha actual** = días consecutivos con al menos 1 sesión que terminan hoy. Si hoy no hay sesión pero ayer sí, la racha sigue viva y se cuenta desde ayer.
- **Mejor racha** = secuencia consecutiva más larga en todo el historial (fechas únicas ordenadas, salto de 1 día = consecutivo). Se recalcula al cargar.
- Varias sesiones el mismo día cuentan como un solo día. Las fechas futuras no suman.
- **Fecha de sesión**: siempre hoy (local), no editable. Se muestra formateada `DD/MM/AAAA` en campo `readonly`.
- **Fecha auto-actualizada**: `setInterval` 1 min comprueba `getTodayLocal()` y actualiza display si cambió. Garantiza sincronía con reloj local sin user action.
- **Minutos esta semana**: suma de minutos de sesiones desde el lunes actual (local) hasta hoy. Semana ISO (lun-dom). Se recalcula en cada updateUI().
- **Días este mes**: fechas únicas con sesión desde día 1 hasta hoy (local). Usa `getFirstDayOfMonth()` + `formatDateLocal()`. Se recalcula en cada updateUI().

## Reset total (por cuenta, RF-10)
- Botón "Eliminar todo" en la tarjeta de racha (rojo, deshabilitado si no hay datos).
- `confirm()` nativo antes de borrar.
- Acción: `clearAccountData(cuentas, activa)` → vacía SOLO las sesiones de la cuenta
activa (las demás cuentas quedan byte idénticas) + UI a cero. No se borra la cuenta.
- Para borrar la cuenta entera está el formulario «¿Olvidaste tu PIN?» con la frase
exacta `ELIMINAR MI CUENTA` (RF-11, `resetAccount`).

## Forma de trabajar
- **Config del proyecto**: la configuración vive en la carpeta del proyecto —
`opencode.json` (servidores MCP), `.opencode/commands/` (comandos) y
`.agents/skills/` (skills). El MCP chrome-devtools se define SOLO en `opencode.json`
(forma `mcp.servers`), nunca en la config global del usuario.
- Haz solo lo que se pide: no añadas funcionalidades por tu cuenta.
- Cambios pequeños y enfocados; no reescribas lo que ya funciona.
- Al terminar, resume qué has cambiado y cualquier decisión que deba revisar.

## Comandos
- Tests: `node --test`

## Reglas
- Lee `docs/constitution.md` y la spec activa (`specs/NNN-*/`) antes de tocar código. 

## Límites
- ✅ Siempre: respetar las reglas de fechas y racha, mantener los textos en español.
- ✅ Siempre: actualizar `MEMORY.md` al terminar cada tarea.
- ⚠️ Pregunta antes: crear archivos nuevos, cambiar el formato de los datos guardados.
- 🚫 Nunca: añadir dependencias, frameworks o un paso de build.

## Verificación
- Tests de lógica pura: `node --test` (suite en `tests/app.test.js`). Ritmo SDD: tests
rojo → código → verde.
- Además, verifica en vivo con el MCP de Chrome DevTools: abre `index.html`, prueba la
funcionalidad, revisa la consola y comprueba la vista móvil (375 px y ≥1024 px).
Hazlo en un contexto aislado (`new_page({ isolatedContext })`) y cierra la pestaña;
nunca toques el `localStorage` real del perfil (principio 5).

## Memoria
- Al empezar, lee `MEMORY.md` para conocer el estado del proyecto y las decisiones
tomadas.
- Al terminar una tarea, actualízalo: estado actual, decisiones importantes (con su
por qué) y errores a evitar.
- Mantenlo breve (máximo ~50 líneas): resume o elimina lo que ya no aporte.
- Si algo se convierte en una regla permanente, propón moverlo a `AGENTS.md` en lugar de
dejarlo en la memoria.
- No guardes nunca datos sensibles (claves, tokens, datos personales).
