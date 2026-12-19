# Spec 001 — Mapa de calor (Heat Map)

Estado: implementada

## Contexto y objetivo
Añadir un mapa de calor tipo GitHub que visualice la actividad de estudio de las últimas 12 semanas (84 días). Cada día es un cuadro cuyo color refleja los minutos estudiados ese día. Objetivo: motivar la consistencia mostrando patrones visuales de actividad.

## Usuarios
- Estudiante autodidacta que registra sesiones diarias.
- Quiere ver de un vistazo su consistencia semanal sin leer números.

## Historias de usuario
- **HU-1**: Como usuario, veo un grid de 12x7 (12 semanas x 7 días) con las semanas en eje horizontal (tiempo) y día de semana (lunes–domingo) en vertical, para ubicar cada día.
- **HU-2**: Como usuario, veo cada día coloreado según minutos estudiados (umbrales fijos), para identificar días intensos vs ligeros.
- **HU-3**: Como usuario, distingo visualmente días pasados sin estudiar (nivel 0) de días futuros (vacíos).
- **HU-4**: Como usuario, paso el ratón o toco un cuadro y veo tooltip con fecha, día de semana, minutos exactos y nivel textual.

## Requisitos funcionales (RF)

### RF-1: Renderizado del grid
**CUANDO** la página carga **EL SISTEMA DEBE** renderizar un grid de 12 columnas (semanas, eje X temporal, más reciente a la derecha) × 7 filas (días lunes–domingo, eje Y, lunes arriba) cubriendo exactamente 12 semanas calendario completas (lunes–domingo) terminando en la semana de hoy. El grid siempre tiene 84 celdas (12 × 7).

### RF-2: Cálculo de color por día
**DADO** un día con N minutos registrados (suma de todas las sesiones de ese día) **EL SISTEMA DEBE** asignar nivel de color según:
| Minutos | Nivel | Clase CSS |
|---------|-------|-----------|
| 0 | 0 | `heat-0` |
| 1–30 | 1 | `heat-1` |
| 31–60 | 2 | `heat-2` |
| 61–120 | 3 | `heat-3` |
| 121+ | 4 | `heat-4` |

### RF-3: Días futuros vs pasados sin datos
**CUANDO** el día es posterior a hoy **EL SISTEMA DEBE** renderizar cuadro con clase `heat-future` (tono apagado oscuro distinguible del nivel 0, sin interacción, sin tooltip).
**CUANDO** el día es hoy o anterior y tiene 0 minutos **EL SISTEMA DEBE** renderizar cuadro con clase `heat-0` (color base del nivel 0, con tooltip mostrando 0 min).
**CUANDO** hoy recibe minutos tras render inicial **EL SISTEMA DEBE** recalcular su nivel en la próxima actualización (máx. 1 min o tras guardar sesión).

### RF-4: Tooltip e interacción
**CUANDO** el usuario pasa el ratón (desktop) o toca (móvil) un cuadro de día pasado o hoy **EL SISTEMA DEBE** mostrar tooltip con: fecha (DD/MM/AAAA), día de semana, minutos exactos, nivel textual (ej. "Intenso").
**CUANDO** el usuario navega por teclado y enfoca un cuadro **EL SISTEMA DEBE** mostrar el mismo tooltip (accesibilidad).
**CUANDO** el usuario hace click fuera o presiona Escape **EL SISTEMA DEBE** cerrar el tooltip.
Los cuadros interactivos son elementos `<button>` nativos (rol `button` y foco/`tabindex` implícitos, equivalente funcional a `role="button"` + `tabindex="0"`), con `aria-label` con "Fecha: DD/MM/AAAA (día), Minutos: N, Nivel: X".

### RF-5: Leyenda visual
**EL SISTEMA DEBE** mostrar leyenda fija con los 5 niveles (0–4), sus rangos de minutos y labels textuales ("Sin actividad", "Ligero", "Moderado", "Intenso", "Muy intenso"), usando las mismas clases CSS que los cuadros.

### RF-6: Actualización automática
**CUANDO** se registra una nueva sesión o cambia el día (polling 1 min) **EL SISTEMA DEBE** actualizar el mapa de calor sin recargar la página invocando `renderHeatMap()` desde `updateUI()`.

### RF-7: Leyenda centrada y acomodada
**EL SISTEMA DEBE** mostrar el bloque de ítems de la leyenda centrado horizontalmente dentro de la sección del mapa (el margen libre izquierdo y el derecho difieren ≤ 4 px), con los niveles en orden 0→4 y separación uniforme entre ítems.
**CUANDO** los 5 ítems caben en una fila **EL SISTEMA DEBE** mostrarlos en una única fila.
**CUANDO** no caben en una fila **EL SISTEMA DEBE** envolverlos en varias filas, cada una centrada horizontalmente, sin desbordar la sección.
**CUANDO** la leyenda se apila verticalmente (móvil, ver RNF-3) **EL SISTEMA DEBE** mantener el bloque centrado horizontalmente y los ítems alineados entre sí.
**EL SISTEMA DEBE** mantener la leyenda separada del grid, sin solaparse con él.

## Requisitos no funcionales
- **RNF-1 (Rendimiento)**: Cálculo y render del mapa < 50 ms en móvil.
- **RNF-2 (Accesibilidad)**: Contraste de luminancia ≥ 1.5:1 entre niveles adyacentes y ≥ 1.3:1 entre nivel 0 y el fondo de la tarjeta. *(Nota: exigir 3:1 entre los 5 niveles adyacentes es matemáticamente imposible —requeriría un rango de luminancia de 3⁴ = 81:1 entre los extremos, mayor que todo el espectro sRGB— por lo que se fija 1.5:1 como umbral verificable que garantiza distinguibilidad visual.)* Cuadros como elementos `<button>` nativos (rol/foco implícitos) con `aria-label`, focus visible ámbar. Tooltip accesible por teclado (Enter/Space abre, Escape cierra).
- **RNF-3 (Responsive)**: Grid se adapta a móvil (375px) reduciendo tamaño de cuadro (mín 10px), mantiene 12x7. Leyenda se apila vertical si no cabe horizontal.
- **RNF-4 (Sin dependencias)**: Solo HTML/CSS/JS vanilla. Sin librerías de gráficos.

## Casos límite

| Caso | Comportamiento |
|------|----------------|
| Usuario no tiene ninguna sesión | Grid todo nivel 0 / futuro según fecha |
| Sesión con minutos > 1000 | Nivel 4 (máximo) |
| Cambio de mes/año en rango | Grid sigue mostrando 12 semanas calendario completas hacia atrás desde semana de hoy |
| Usuario borra todas las sesiones | Mapa se actualiza a todo nivel 0 / futuro |
| Navegador sin localStorage | Degradado grácil: mapa no renderiza, mensaje amable en contenedor |
| Año bisiesto (29 feb) | `formatDateLocal`/`parseDateLocal` manejan 29 feb nativamente |
| Cambio DST (horario verano/invierno) | `new Date()` y `setDate` manejan DST nativamente; rango usa fechas locales |
| Cambio de zona horaria del usuario | `getTodayLocal()` usa zona local actual; próxima actualización recalcula |
| Datos corruptos en localStorage | `loadSessions()` filtra sesiones inválidas (date inválido, minutes ≤ 0, topic vacío); log warning en consola *(función retirada en la spec 004, 19/12/2026: sin llamadores desde que el historial vive por cuenta; el filtrado lo hace `isValidSession` en `calculateHeatMapData` y la clave antigua ya no se consulta — RF-12)* |
| Múltiples sesiones mismo día | Se suman minutos de todas las sesiones del día antes de asignar nivel |
| Semanas parciales en bordes | Grid siempre 12×7 = 84 celdas; semanas calendario completas (lunes–domingo) |
| Accesibilidad teclado | Cuadros `<button>` nativos con `aria-label`, focus visible ámbar, Enter/Space abre tooltip, Escape cierra |
| Móvil 375px: ítems no caben en fila | Wrap/columna centrada, orden 0→4 conservado, sin scroll horizontal |
| Contenedor al ancho máximo (440px) | Fila única si cabe; si no, wrap centrado |
| Ítem con texto largo ("Muy intenso (121+ min)") | No se recorta ni desborda; pasa a la siguiente fila centrada |

## Fuera de alcance (v1)
- Configuración de rango temporal (siempre 12 semanas).
- Configuración de umbrales de color.
- Vista mes/año o zoom.
- Exportar imagen del mapa.
- Comparativa entre períodos.
- Animaciones de transición de color.
- Leyenda interactiva (resaltar o filtrar niveles al pasar el ratón).
- Cambiar textos, orden o número de niveles de la leyenda.
- Leyenda fija (sticky) al hacer scroll.

## Paleta de colores (decisión — tema oscuro)
Cada nivel mantiene ≥ 1.5:1 de luminancia con su vecino (RNF-2); nivel 4 es el ámbar de acento del proyecto.
| Nivel | Color | Contraste vs nivel adyacente |
|-------|-------|------------------------------|
| 0 | `#334155` (slate 700) | base vs fondo `#1e293b`: 1.41:1 |
| 1 | `#7e5105` | 1.51:1 vs nivel 0 |
| 2 | `#a76c07` | 1.56:1 vs nivel 1 |
| 3 | `#d78b09` | 1.58:1 vs nivel 2 |
| 4 | `#fbbf24` (amber 400, acento) | 1.66:1 vs nivel 3 |
| Future | `#101726` (más oscuro que el fondo de tarjeta) | 1.73:1 vs nivel 0 |

## Posición en layout (decisión)
Nueva `<section class="heatmap-section">` inmediatamente **después de la tarjeta de stats (streak + 3 chips)** y **antes del formulario**. Sección visible, no colapsable.

## Orientación del grid (decisión)
- **Columnas (eje X)**: 12 semanas, más reciente a la derecha (columna 11), más antigua a la izquierda (columna 0).
- **Filas (eje Y)**: 7 días semana, lunes fila 0 (arriba), domingo fila 6 (abajo).
- Semanas calendario completas (lunes–domingo). 12 lunes consecutivos terminando en el lunes de la semana de hoy. Grid siempre 12×7 = 84 celdas.

## Criterios de finalización (Definition of Done)
- [x] `calculateHeatMapData(sessions, today)` función pura en `app.js` devuelve array de 84 objetos `{date, minutes, level, isFuture, isToday}`.
- [x] `renderHeatMap(data)` en `app.js` renderiza grid en contenedor dedicado `<section class="heatmap-section">`.
- [x] CSS en `styles.css` con clases `heat-0` a `heat-4`, `heat-future`, tooltip, leyenda, accesibilidad (`<button>` nativo con `aria-label`, focus visible, contraste ≥ 1.5:1 entre niveles adyacentes).
- [x] HTML incluye contenedor `<section class="heatmap-section">` tras tarjeta de stats, antes de formulario.
- [x] `updateUI()` llama a `renderHeatMap()` al final; sin localStorage, el mapa no renderiza y se muestra mensaje amable (degradación grácil).
- [x] Tests `node --test` cubren `calculateHeatMapData` (casos: 0 min, umbrales 1–30/31–60/61–120/121+, futuro, hoy, rango 84 días, año bisiesto, DST, datos corruptos, suma mismo día) y degradación sin `localStorage`.
- [x] Verificación manual móvil (375px): grid legible (mín 10px/cuadro), tooltip touch funciona, colores distinguibles, leyenda apilada vertical si necesario, focus visible ámbar.
- [x] Validación `loadSessions()` filtra sesiones inválidas y loggea warning.
- [x] Leyenda centrada en desktop y 375px (bloque centrado ≤4 px de diferencia de márgenes, orden 0–4, sin desbordes), verificado con Chrome DevTools.

## Dudas resueltas
- Paleta de colores: ámbar degradado (coherente con acento del proyecto).
- Posición en layout: tras tarjeta de stats (streak + 3 chips), antes del formulario. Sección visible, no colapsable.
- Orientación grid: 12 columnas (semanas, eje X, reciente a derecha), 7 filas (lunes–domingo, lunes arriba).
- Tooltip móvil: tap para abrir, tap fuera/Escape para cerrar; teclado: Enter/Space abre, Escape cierra.
- Accesibilidad: `<button>` nativo (rol/foco implícitos) con `aria-label`, focus visible ámbar, Enter/Space/Escape.
- Contraste: umbral verificable ≥ 1.5:1 entre niveles adyacentes (3:1 WCAG 1.4.11 es imposible con 5 niveles: exigiría 81:1 entre extremos, fuera del rango sRGB).