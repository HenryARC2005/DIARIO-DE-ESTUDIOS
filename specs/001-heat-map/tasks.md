# Tasks 001 — Mapa de calor (Heat Map)

## Tareas en orden de dependencia

### Fase 1: Lógica pura y tests (puerta de entrada)

- [x] **T1.1** Añadir `getHeatLevel(minutes)` en `app.js`  
  **RF:** RF-2  
  **Hecho cuando:** `node --test` pasa test `getHeatLevel` (0→0, 15→1, 30→1, 31→2, 60→2, 61→3, 120→3, 121→4, 1000→4)

- [x] **T1.2** Añadir `getMondayOfWeek(dateStr)` en `app.js`  
  **RF:** RF-1  
  **Hecho cuando:** `node --test` pasa test `getMondayOfWeek` (lunes→mismo, martes→lunes ant, domingo→lunes ant)

- [x] **T1.3** Añadir `calculateHeatMapData(sessions, today)` en `app.js`  
  **RF:** RF-1, RF-2, RF-3  
  **Hecho cuando:** `node --test` pasa todos los tests de `calculateHeatMapData` (84 celdas, propiedades, nivel 0, umbrales, suma mismo día, future, today, rango 84, bisiesto, DST)

- [x] **T1.4** Modificar `loadSessions()` para filtrar sesiones inválidas y loggear warning  
  **RF:** Caso límite "Datos corruptos"  
  **Hecho cuando:** `node --test` pasa test de filtrado (sesiones con date inválido, minutes ≤ 0, topic vacío se descartan; warning en consola)

### Fase 2: Renderizado y CSS

- [x] **T2.1** Añadir contenedor `<section class="heatmap-section">` en `index.html` tras stats, antes de formulario  
  **RF:** RF-1, RF-5  
  **Hecho cuando:** Al abrir `index.html`, existe `<section class="heatmap-section">` tras `.streak-card` y antes de `.form-section`

- [x] **T2.2** Añadir CSS grid, clases `heat-0` a `heat-4`, `heat-future`, leyenda, tooltip, accesibilidad en `styles.css`  
  **RF:** RF-1, RF-2, RF-3, RF-4, RF-5, RNF-2, RNF-3  
  **Hecho cuando:** En 375px: grid 12×7 visible, celdas ≥10px, 5 niveles con colores ámbar, future gris, leyenda 5 items, focus ámbar visible

- [x] **T2.3** Añadir `renderHeatMap(data)` en `app.js` que genera grid, tooltip delegado, accesibilidad  
  **RF:** RF-1, RF-3, RF-4, RF-5  
  **Hecho cuando:** Al cargar `index.html` con datos: grid 12×7 renderizado, 84 celdas con clases correctas, tooltip hover/focus funciona, teclado Enter/Space/Escape funciona, leyenda 5 items visible

### Fase 3: Integración y actualización

- [x] **T3.1** Integrar `calculateHeatMapData` + `renderHeatMap` en `updateUI()`  
  **RF:** RF-6  
  **Hecho cuando:** Tras `updateUI()`, mapa refleja sesiones actuales; `setInterval` 1 min y submit actualizan mapa sin recargar

- [x] **T3.2** Añadir `isToday` en data y recálculo automático de "hoy" en `updateUI()`  
  **RF:** RF-3 (tercer bullet)  
  **Hecho cuando:** Al añadir sesión hoy, nivel de hoy sube en ≤1 min o tras submit sin recargar

- [x] **T3.3** Añadir validación `loadSessions()` filtrado corruptos y warning  
  **RF:** Caso límite "Datos corruptos"  
  **Hecho cuando:** localStorage con datos corruptos → consola muestra warning, app no crashea, mapa renderiza con datos válidos

### Fase 4: Verificación y cierre

- [x] **T4.1** Ejecutar suite completa `node --test`  
  **RF:** Todos  
  **Hecho cuando:** `node --test` pasa 100% tests (0 fallos)

- [x] **T4.2** Verificación manual móvil (375px) y desktop  
  **RF:** RNF-1, RNF-2, RNF-3, RF-4  
  **Hecho cuando:** En 375px: grid legible, tooltip touch funciona, leyenda apilada, focus ámbar visible; desktop: hover tooltip, teclado Enter/Space/Escape

- [x] **T4.3** Actualizar `MEMORY.md` con decisión de heatmap y aprendizaje  
  **RF:** Constitución §5  
  **Hecho cuando:** `MEMORY.md` actualizado con entrada en "Decisiones" y "Aprendizajes"

- [x] **T4.4** Captura de pantalla final `resultado-heatmap.png`  
  **RF:** Verificación  
  **Hecho cuando:** `resultado-heatmap.png` existe en carpeta proyecto con grid 12×7 visible, colores ámbar, leyenda, tooltip

### Fase 5: Cambio RF-7 — Leyenda centrada

- [x] **T5.1** CSS leyenda centrada en `styles.css`: `.heatmap-legend` con `justify-content: center` (wrap en filas centradas) y, en móvil `≤400px`, columna con `align-items: center`  
  **RF:** RF-7, RNF-3  
  **Hecho cuando:** en desktop y 375px el bloque de leyenda queda centrado (márgenes libre izquierdo y derecho difieren ≤ 4 px), orden 0→4 conservado, sin scroll horizontal — ✅ verificado: 1280px filas diff 0,0px; 375px diff 0,0px; sin overflow; `node --test` 43/43; consola 0 errores/warnings

- [x] **T5.2** Verificación con Chrome DevTools (desktop + 375px), captura `resultado-heatmap.png` y actualización de `MEMORY.md`  
  **RF:** RF-7  
  **Hecho cuando:** medidas correctas en ambas vistas, screenshot renovado, `MEMORY.md` actualizado y DoD de RF-7 marcado `[x]` en `spec.md` — ✅ 1280px: 2 filas diff 0,0px; 375px: columna diff 0,0px; sin overflow; consola 0 errores; capturas `resultado-heatmap.png` y `resultado-heatmap-mobile.png` renovadas; DoD RF-7 `[x]`
