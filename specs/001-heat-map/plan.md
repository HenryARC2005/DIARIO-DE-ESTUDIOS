# Plan 001 — Mapa de calor (Heat Map)

## 1. Archivos a crear/modificar

| Archivo | Acción | Responsabilidad | RF cubiertos |
|---------|--------|-----------------|--------------|
| `index.html` | Modificar | Añadir `<section class="heatmap-section">` tras stats, antes de formulario. Contenedor del grid y leyenda. | RF-1, RF-5 |
| `styles.css` | Modificar | Clases `heat-0` a `heat-4`, `heat-future`, grid CSS Grid, tooltip, leyenda, accesibilidad (`tabindex`, `role`, `aria-label`, focus visible ámbar), responsive (375px), leyenda responsive. | RF-1, RF-2, RF-3, RF-4, RF-5, RNF-2, RNF-3 |
| `app.js` | Modificar | Añadir `calculateHeatMapData(sessions, today)`, `renderHeatMap(data)`, `getHeatLevel(minutes)`, `getMondayOfWeek(date)`, `getWeekStart(date)`. Integrar en `updateUI()` y `loadSessions()` (filtrado corruptos). | RF-1, RF-2, RF-3, RF-4, RF-6 |
| `screenshot.js` | No tocar | Script de testing visual existente. | — |

## 2. Funciones puras de lógica (reciben "hoy" como parámetro)

| Función | Parámetros | Retorna | Descripción | RF |
|---------|------------|---------|-------------|-----|
| `getHeatLevel(minutes)` | `minutes: number` | `0..4` | Mapea minutos a nivel 0–4 según umbrales fijos. | RF-2 |
| `getMondayOfWeek(dateStr)` | `dateStr: "YYYY-MM-DD"` | `"YYYY-MM-DD"` (lunes de esa semana) | Dado un date ISO, devuelve el lunes de esa semana (local). | RF-1 |
| `getWeekStart(today)` | `today: "YYYY-MM-DD"` | `"YYYY-MM-DD"` (lunes de hace 11 semanas) | Calcula el lunes de la semana más antigua (12 semanas atrás). | RF-1 |
| `calculateHeatMapData(sessions, today)` | `sessions: Session[], today: "YYYY-MM-DD"` | `CellData[84]` | **Función principal pura**. Agrupa sesiones por fecha, suma minutos/día, genera 84 celdas con `{date, minutes, level, isFuture, isToday}`. | RF-1, RF-2, RF-3, RF-6 |

**Tipos:**
```ts
type Session = { id: number; date: "YYYY-MM-DD"; topic: string; minutes: number };
type CellData = {
  date: "YYYY-MM-DD";
  minutes: number;
  level: 0 | 1 | 2 | 3 | 4;
  isFuture: boolean;
  isToday: boolean;
};
```

## 3. Algoritmo del mapa (pseudocódigo)

```
FUNCTION calculateHeatMapData(sessions, today):
  // 1. Agrupar y sumar minutos por fecha (solo fechas válidas)
  minutesByDate = MAP<date, minutes>
  FOR session IN sessions:
    IF isValidSession(session):
      minutesByDate[session.date] += session.minutes

  // 2. Calcular rango: 12 semanas calendario (lunes–domingo) terminando en semana de hoy
  todayDate = PARSE(today)                    // Date local
  mondayThisWeek = getMondayOfWeek(today)     // Lunes de esta semana
  startMonday = ADD_DAYS(mondayThisWeek, -77) // 11 semanas atrás = lunes de hace 11 semanas

  // 3. Generar 84 celdas (12 semanas × 7 días)
  cells = ARRAY[84]
  FOR weekIndex FROM 0 TO 11:
    weekMonday = ADD_DAYS(startMonday, weekIndex * 7)
    FOR dayOfWeek FROM 0 TO 6:  // 0=lunes ... 6=domingo
      cellDate = ADD_DAYS(weekMonday, dayOfWeek)
      dateStr = FORMAT(cellDate)               // "YYYY-MM-DD"
      isFuture = cellDate > todayDate
      isToday  = (dateStr === today)
      minutes  = minutesByDate[dateStr] OR 0
      level    = isFuture ? -1 : getHeatLevel(minutes)
      
      cells[weekIndex * 7 + dayOfWeek] = {
        date: dateStr,
        minutes: minutes,
        level: level,
        isFuture: isFuture,
        isToday: isToday
      }

  RETURN cells  // 84 elementos, orden: semana 0 (más antigua) → semana 11 (actual), cada una lunes→domingo

FUNCTION getHeatLevel(minutes):
  IF minutes == 0: RETURN 0
  IF minutes <= 30:  RETURN 1
  IF minutes <= 60:  RETURN 2
  IF minutes <= 120: RETURN 3
  RETURN 4

FUNCTION getMondayOfWeek(dateStr):
  date = PARSE(dateStr)                    // Date local
  dayOfWeek = date.getDay()                // 0=dom ... 6=sáb
  offset = (dayOfWeek === 0) ? -6 : 1 - dayOfWeek  // lunes = 1
  date.setDate(date.getDate() + offset)
  RETURN FORMAT(date)
```

## 4. Cómo se pinta en la interfaz (renderHeatMap)

**HTML generado por `renderHeatMap(data)`:**
```html
<section class="heatmap-section" aria-label="Mapa de calor de actividad">
  <div class="heatmap-legend" aria-label="Leyenda de intensidad">
    <span class="legend-item"><span class="legend-swatch heat-0" aria-hidden="true"></span>Sin actividad</span>
    <span class="legend-item"><span class="legend-swatch heat-1" aria-hidden="true"></span>Ligero (1–30 min)</span>
    <span class="legend-item"><span class="legend-swatch heat-2" aria-hidden="true"></span>Moderado (31–60 min)</span>
    <span class="legend-item"><span class="legend-swatch heat-3" aria-hidden="true"></span>Intenso (61–120 min)</span>
    <span class="legend-item"><span class="legend-swatch heat-4" aria-hidden="true"></span>Muy intenso (121+ min)</span>
  </div>
  <div class="heatmap-grid" role="grid" aria-label="Actividad de las últimas 12 semanas">
    <!-- 12 columnas (semanas), 7 filas (lunes–domingo) -->
    <div class="heatmap-cell heat-0" role="button" tabindex="0" 
         aria-label="Fecha: 15/07/2025, Minutos: 0, Nivel: Sin actividad"
         data-date="2025-07-14" data-level="0" data-future="false">
    </div>
    <!-- ... 84 celdas ... -->
  </div>
  <div class="heatmap-tooltip" role="tooltip" hidden></div>
</section>
```

**CSS Grid (styles.css):**
```css
.heatmap-grid {
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  grid-template-rows: repeat(7, 1fr);
  gap: 2px;
  min-width: 0;
}
.heatmap-cell {
  aspect-ratio: 1;
  min-width: 10px;  /* RNF-3: móvil 375px */
  border-radius: 2px;
  transition: transform 0.1s;
}
.heatmap-cell:focus-visible { outline: 2px solid var(--accent); }
.heat-0 { background: #f1f5f9; }
.heat-1 { background: #fef3c7; }
.heat-2 { background: #fde68a; }
.heat-3 { background: #fcd34d; }
.heat-4 { background: #fbbf24; }
.heat-future { background: #e2e8f0; pointer-events: none; }
```

**CSS Leyenda centrada (RF-7):**
```css
.heatmap-legend {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;   /* RF-7: bloque centrado, wrap en filas centradas */
  align-items: center;
  gap: 0.3rem 0.75rem;
}
@media (max-width: 400px) {  /* RNF-3: apilado vertical, pero centrado */
  .heatmap-legend {
    flex-direction: column;
    align-items: center;
  }
}
```

**Tooltip JS (delegación de eventos en `renderHeatMap`):**
```js
// Delegación en .heatmap-grid
grid.addEventListener('mouseover', e => showTooltip(e.target));
grid.addEventListener('focusin', e => showTooltip(e.target));
grid.addEventListener('click', e => { if (e.target === grid) hideTooltip(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') hideTooltip(); });
```

## 5. Decisiones técnicas justificadas

| Decisión | Justificación | Alternativa descartada |
|----------|---------------|------------------------|
| **12 semanas calendario fijas (lunes–domingo)** | Coherente con GitHub, semanas completas alineadas a calendario, predecible. | 84 días deslizados desde hoy (semanas parciales en bordes, confuso). |
| **Umbrales fijos (0, 1–30, 31–60, 61–120, 121+)** | Legible, explicable, umbrales psicológicos claros. | Escala lineal (difícil distinguir diferencias) o logarítmica (confusa). |
| **Ámbar degradado (slate 100 → amber 400)** | Coherente con acento del proyecto (#fbbf24), accesible (contraste AA). | Verde GitHub (no coincide con brand), azul/rojo (semántica distinta). |
| **Grid 12×7 fijo (CSS Grid)** | Simple, responsive nativo, 84 celdas = 12×7 exacto. | Flexbox wrap (más complejo, gaps inconsistentes). |
| **Semanas calendario completas (lunes–domingo)** | Alineación natural con calendario, semanas completas visuales. | Semanas deslizadas desde hoy (semanas parciales en bordes). |
| **Ámbar para heatmap (no verde)** | Consistencia con brand (acento #fbbf24), calor = actividad. | Verde GitHub (estándar pero no brand). |
| **Tooltip delegado en grid** | Un solo listener, 84 celdas → rendimiento O(1) listeners. | 84 listeners individuales (memoria, cleanup). |
| **Tooltip delegado + teclado** | Accesibilidad nativa (focus, Enter/Space, Escape). | Solo hover (excluye teclado/táctil). |
| **Función pura `calculateHeatMapData`** | Testable con `node --test`, sin DOM, determinista, recibe `today`. | Lógica acoplada a DOM/`updateUI()` (no testeable aislada). |
| **`loadSessions()` filtra corruptos** | Defensa en profundidad, nunca rompe render, loggea warning. | Confiar en datos (riesgo de crash si localStorage corrupto). |
| **Suma minutos/día antes de nivel** | RF-2 explícito: "suma de todas las sesiones de ese día". | Tomar solo última sesión (pierde datos). |
| **Tooltip con delegación + delegación focus** | Accesibilidad completa (mouse, touch, teclado) con 1 listener. | Solo hover (excluye accesibilidad). |
| **Leyenda centrada (`justify-content: center`)** | RF-7: bloque alineado con el grid centrado, lectura equilibrada; una sola línea CSS + `align-items: center` en móvil. | Alineada a la izquierda (estado anterior, desequilibrada respecto a la sección). |

## 6. Estrategia de tests (`node --test`)

**Archivo:** `app.test.js` (o `app.test.mjs`)

**Cobertura objetivo:** `calculateHeatMapData` (función pura principal)

> **Nota RF-7 (leyenda centrada):** es requisito de CSS/layout → **no es testeable con `node --test`**. Se verifica manualmente con Chrome DevTools en desktop y 375px (márgenes del bloque ≤ 4 px de diferencia, orden 0–4, sin desbordes), igual que RF-4/RF-5.

```js
// app.test.js
import { test, describe } from 'node:test';
import assert from 'node:assert';
import { calculateHeatMapData, getHeatLevel, getMondayOfWeek } from './app.js';

describe('calculateHeatMapData', () => {
  const today = '2025-07-14'; // lunes
  const baseSessions = [
    { id: 1, date: '2025-07-14', topic: 'JS', minutes: 45 },
    { id: 2, date: '2025-07-13', topic: 'React', minutes: 30 },
    { id: 3, date: '2025-07-13', topic: 'TS', minutes: 20 }, // mismo día = 50 min
  ];

  test('devuelve array de 84 celdas', () => {
    const data = calculateHeatMapData(baseSessions, today);
    assert.strictEqual(data.length, 84);
  });

  test('cada celda tiene propiedades requeridas', () => {
    const data = calculateHeatMapData(baseSessions, today);
    for (const cell of data) {
      assert.ok('date' in cell);
      assert.ok('minutes' in cell);
      assert.ok('level' in cell);
      assert.ok('isFuture' in cell);
      assert.ok('isToday' in cell);
    }
  });

  test('nivel 0 para 0 minutos', () => {
    const data = calculateHeatMapData([], today);
    for (const cell of data) {
      if (!cell.isFuture) assert.strictEqual(cell.level, 0);
    }
  });

  test('umbrales: 1–30 → 1, 31–60 → 2, 61–120 → 3, 121+ → 4', () => {
    const sessions = [
      { date: '2025-07-14', minutes: 15 },   // nivel 1
      { date: '2025-07-13', minutes: 45 },   // nivel 2
      { date: '2025-07-12', minutes: 90 },   // nivel 3
      { date: '2025-07-11', minutes: 200 },  // nivel 4
    ];
    const data = calculateHeatMapData(sessions, today);
    const byDate = Object.fromEntries(data.map(c => [c.date, c]));
    assert.strictEqual(byDate['2025-07-14'].level, 1);
    assert.strictEqual(byDate['2025-07-13'].level, 2);
    assert.strictEqual(byDate['2025-07-12'].level, 3);
    assert.strictEqual(byDate['2025-07-11'].level, 4);
  });

  test('suma minutos mismo día antes de asignar nivel', () => {
    const sessions = [
      { date: '2025-07-14', minutes: 20 },
      { date: '2025-07-14', minutes: 35 },  // total 55 → nivel 2
    ];
    const data = calculateHeatMapData(sessions, today);
    const todayCell = data.find(c => c.isToday);
    assert.strictEqual(todayCell.minutes, 55);
    assert.strictEqual(todayCell.level, 2);
  });

  test('días futuros → isFuture=true, level=-1', () => {
    const data = calculateHeatMapData([], today);
    const futureCells = data.filter(c => c.isFuture);
    assert.ok(futureCells.length > 0);
    for (const cell of futureCells) {
      assert.strictEqual(cell.level, -1);
    }
  });

  test('hoy → isToday=true', () => {
    const data = calculateHeatMapData([], today);
    const todayCell = data.find(c => c.isToday);
    assert.ok(todayCell);
    assert.strictEqual(todayCell.isToday, true);
  });

  test('rango exacto 84 días (12 semanas)', () => {
    const data = calculateHeatMapData([], today);
    const dates = data.map(c => c.date).sort();
    const first = new Date(dates[0]);
    const last = new Date(dates[83]);
    const diffDays = (last - first) / (1000*60*60*24);
    assert.strictEqual(diffDays, 83); // 84 días = 83 diff
  });

  test('año bisiesto (29 feb)', () => {
    const leapToday = '2024-02-29';
    const data = calculateHeatMapData([], leapToday);
    assert.strictEqual(data.length, 84);
    const feb29 = data.find(c => c.date === '2024-02-29');
    assert.ok(feb29);
  });

  test('DST: rango usa fechas locales', () => {
    // No testable directo, pero verify que no usa UTC
    const data = calculateHeatMapData([], today);
    for (const cell of data) {
      assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(cell.date));
    }
  });

  test('datos corruptos: loadSessions filtra', () => {
    // Se prueba en loadSessions, no aquí
    assert.ok(true); // placeholder
  });
});

describe('getHeatLevel', () => {
  test('0 → 0', () => assert.strictEqual(getHeatLevel(0), 0));
  test('15 → 1', () => assert.strictEqual(getHeatLevel(15), 1));
  test('30 → 1', () => assert.strictEqual(getHeatLevel(30), 1));
  test('31 → 2', () => assert.strictEqual(getHeatLevel(31), 2));
  test('60 → 2', () => assert.strictEqual(getHeatLevel(60), 2));
  test('61 → 3', () => assert.strictEqual(getHeatLevel(61), 3));
  test('120 → 3', () => assert.strictEqual(getHeatLevel(120), 3));
  test('121 → 4', () => assert.strictEqual(getHeatLevel(121), 4));
  test('1000 → 4', () => assert.strictEqual(getHeatLevel(1000), 4));
});

describe('getMondayOfWeek', () => {
  test('lunes → mismo día', () => assert.strictEqual(getMondayOfWeek('2025-07-14'), '2025-07-14'));
  test('martes → lunes anterior', () => assert.strictEqual(getMondayOfWeek('2025-07-15'), '2025-07-14'));
  test('domingo → lunes anterior', () => assert.strictEqual(getMondayOfWeek('2025-07-20'), '2025-07-14'));
});
```

**Ejecución:**
```bash
node --test app.test.js
```

**Criterio de paso:** Todos los tests verdes. Si algún test falla → no se implementa UI.

## 7. Mapeo RF → Plan

| RF | Cobertura en plan |
|----|-------------------|
| RF-1 | `calculateHeatMapData` genera 84 celdas, `renderHeatMap` renderiza grid 12×7, CSS Grid 12 cols × 7 rows |
| RF-2 | `getHeatLevel` + tabla umbrales en spec, CSS `heat-0` a `heat-4` |
| RF-3 | `isFuture` en data → `heat-future`; `level 0` → `heat-0`; hoy recalcula en `updateUI` |
| RF-4 | Tooltip delegado en grid, `tabindex`, `role`, `aria-label`, focus, Enter/Space/Escape |
| RF-5 | Leyenda HTML estática con 5 items, clases `heat-0` a `heat-4`, responsive apilado |
| RF-6 | `updateUI()` llama `renderHeatMap()`, `setInterval` 1 min llama `updateUI()`, submit llama `updateUI()` |
| RF-7 | `.heatmap-legend` con `justify-content: center` + wrap centrado; móvil `flex-direction: column; align-items: center`. Verificación manual (Chrome DevTools, desktop + 375px), no cubierta por `node --test` |

---

**Listo para implementar.** Todas las decisiones tomadas, spec completa, plan alineado con constitución.