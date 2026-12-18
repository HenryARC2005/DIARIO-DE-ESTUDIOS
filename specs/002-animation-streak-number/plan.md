# Plan 002 — Animación del número de racha

## 1. Archivos a crear/modificar

| Archivo | Acción | Responsabilidad | RF cubiertos |
|---------|--------|-----------------|--------------|
| `app.js` | Modificar | Función pura `getStreakAnimation()`, ejecutadores `runStreakCount()` / `runStreakPop()`, estado `streakDisplayed` y `pendingAction`, integración en `updateUI()`, submit y "Eliminar todo". | RF-1, RF-2, RF-3, RF-4, RF-5, RNF-1, RNF-2 |
| `styles.css` | Modificar | Keyframes/clases del traspaso vertical del contador y del pop (`transform: scale`); regla `prefers-reduced-motion` que deshabilita ambos. | RF-2, RF-3, RNF-1, RNF-3 |
| `app.test.js` | Modificar | Tests rojo→verde de `getStreakAnimation()` (decisión de disparo). | RF-1, RF-3, RF-4 |
| `index.html` | No tocar | El elemento `#current-streak` ya existe y es el único objetivo. | — |
| `screenshot.js` | No tocar | Script de capturas existente. | — |

## 2. Funciones puras de lógica

| Función | Parámetros | Retorna | Descripción | RF |
|---------|------------|---------|-------------|-----|
| `getStreakAnimation(previous, next, action)` | `previous: number\|null` (último valor pintado; `null` = primer pintado), `next: number` (racha recién calculada por `calculateStreak(sessions, today)`), `action: 'save'\|'reset'\|'refresh'` | `'count' \| 'pop' \| 'none'` | Decide la animación: `reset` y `previous > 0 && next === 0` → `'pop'`; `save` y `next === previous + 1` → `'count'`; cualquier otro caso (incluido `previous === null`) → `'none'`. | RF-1, RF-3, RF-4 |

- **Feos "hoy":** la función no recibe `today` porque opera sobre dos *valores* que ya salen de `calculateStreak(sessions, today)` (única fuente de verdad de rachas); añadiría un parámetro sin uso. Sin `new Date()` en su cuerpo (constitución §3).
- **Constantes de duración** (config, no lógica): `COUNT_MS = 1000`, `POP_MS = 400`, `POP_SCALE = 1.15` → total ≤ `RNF-2` (2 s).

## 3. Algoritmo (pseudocódigo)

```
── 3.1 Decisión (pura) ────────────────────────────────────────────
función getStreakAnimation(previous, next, acción):
    si acción = "reset" y previous ≠ null y previous > 0 y next = 0:
        devolver "pop"                     // RF-3
    si acción = "save" y previous ≠ null y next = previous + 1:
        devolver "count"                   // RF-1 (solo +1 exacto)
    devolver "none"                        // RF-1 cláusula 2, RF-4

── 3.2 Flujo ──────────────────────────────────────────────────────
al cargar página:
    streakDisplayed ← null; pendingAction ← "refresh"   // primer pintado
    updateUI() → pinta número directo (nunca anima)     // RF-4

al guardar sesión (submit):      pendingAction ← "save";  updateUI()
al pulsar "Eliminar todo":       pendingAction ← "reset"; updateUI()
actualización automática (1 min) y refresco de otras pestañas:
                                 pendingAction ← "refresh" (valor por defecto)

updateUI():
    anterior  ← streakDisplayed
    nueva     ← calculateStreak(sessions, today)        // ya existente
    animación ← getStreakAnimation(anterior, nueva, pendingAction)
    si animación = "none":
        pintar(nueva); streakDisplayed ← nueva          // sin efecto
    si no:
        si animación = "pop": cancelar animación en curso (si la hay)
        ejecutar animación (3.3) y, al terminar o al cancelarla,
        pintar el valor que corresponda; streakDisplayed ← nueva
    pendingAction ← "refresh"                           // consume el disparo

── 3.3 Ejecución en interfaz ──────────────────────────────────────
si matchMedia("(prefers-reduced-motion: reduce)").matches:
    pintar(nueva) directamente                          // RNF-1 (precede)

"count"  (≤ 1 s):  valor anterior sale hacia arriba y el nuevo entra
                   desde abajo, sobre el mismo `#current-streak`
"pop"    (≤ 400 ms): transform scale(1 → 1.15 → 1); sin reflow
si llega un "reset" mientras corre una animación:
    cancelarla (handle en memoria) y ejecutar "pop"      // caso límite
si una segunda sesión no cambia la racha:               // RNF-2
    la animación en curso sigue; no se lanza otra
```

## 4. Cómo se pinta en la interfaz

- **Objetivo único**: `#current-streak` (RF-5). Nada más se toca: mejor racha, chips, historial y mapa cambian de valor tal como hoy.
- **`styles.css`**:
  - `.streak-count-up` → keyframes de traspaso vertical (sale arriba / entra desde abajo), duración `COUNT_MS`.
  - `.streak-pop` → keyframes `scale(1) → scale(1.15) → scale(1)` con `transform-origin` centrado; `will-change: transform` solo durante la animación.
  - `@media (prefers-reduced-motion: reduce)` → ambos keyframes con `animation: none` (doble red con RNF-1).
- **`app.js`**: `runStreakCount(el, anterior, nueva)` y `runStreakPop(el, nueva)` añaden/quitan las clases y guardan el `Animation`/`setTimeout` en un manejador anulable; la pintura del número ocurre aunque la animación falle (`try/catch` → degradación grácil: se ve el número, sin efecto). El pop usa `transform`, no `font-size` → la etiqueta "RACHA ACTUAL" no se mueve (±1 px, RNF-3) y en 375 px no hay desbordes (número hero ≥ 16 px).

## 5. Decisiones técnicas justificadas

| Decisión | Justificación | Alternativa descartada |
|----------|---------------|------------------------|
| **Decisión en función pura `getStreakAnimation(prev, next, action)`** | Cumple constitución §3 y §4: testeable con `node --test`, sin DOM, red→verde. | Comparar valores dentro de `updateUI()` con lógica inline acoplada al DOM (imposible de testear aislada). |
| **Disparo identificado por `action` ('save'/'reset'/'refresh')** | Carga, intervalo y otras pestañas caen en 'refresh' → RF-4 y "primer pintado" gratis, sin estado persistido. | Guardar "último valor animado" en localStorage (dato innecesario, riesgo para principio 5: compatibilidad de datos). |
| **Traspaso vertical con `transform` (no contador de valores intermedios)** | Con incrementos de +1 solo hay un paso; `transform` no provoca reflow → etiqueta estable (RNF-3) y un solo timer (RNF-2). | `setInterval` recorriendo números intermedios (con +1 no hay intermedios; timers encadenados y bloqueantes). |
| **Pop con `transform: scale`** | No altera layout: tarjeta, etiqueta y chips sin moverse; sin desbordes en 375 px. | Animar `font-size` o dimensiones (desplaza la tarjeta, viola RF-2 y RNF-3). |
| **Manejador anulable de animación** | Caso límite "Eliminar todo durante animación": cancela y manda el reset (RF-3). | Superponer animaciones (número inconsistente y efectos dobles). |
| **`matchMedia('(prefers-reduced-motion: reduce)')` consultado al disparar + regla CSS** | RNF-1 con precedencia sobre RF-2/RF-3, doble red JS+CSS. | Solo CSS: los timers de JS seguirían corriendo aunque el navegador oculte el efecto. |
| **Duraciones como constantes con tope** | DoD verificable (≤1 s, ≤400 ms, total ≤2 s). | Duraciones arbitrarias sin tope (no verificables). |

## 6. Estrategia de tests (`node --test`)

**Archivo:** `app.test.js` (suite nueva `getStreakAnimation`), sin dependencias.

**Proceso:** 1) escribir los tests → **rojo** (la función no existe); 2) implementar en `app.js` → **verde**; 3) `node --test` completo en verde antes de marcar cada tarea.

```js
describe('getStreakAnimation', () => {
  // RF-1: disparo por guardar
  it('save + N→N+1 → count');               // (3,4,'save') → 'count'
  it('save + 0→1 → count');                 // primer día
  it('save sin cambio → none');             // (4,4,'save') → 'none'
  it('save con salto no +1 → none');        // (4,6,'save') y (4,3,'save')
  // RF-3: reset
  it('reset >0→0 → pop');                   // (5,0,'reset') → 'pop'
  it('reset estando en 0 → none');          // (0,0,'reset') → 'none'
  // RF-4: cualquier otro contexto no anima
  it('refresh con cambio → none');          // (3,4,'refresh') → 'none' (otras pestañas/intervalo)
  it('primer pintado (null) → none');       // (null,7,'refresh'|'save') → 'none'
  it('reset durante... no aplica a la pura',// cancelación → verificación en interfaz
});
```

- **Cubierto por tests**: RF-1 (decisión), RF-3 (decisión), RF-4 (disparos cerrados y primer pintado).
- **No testeable con `node --test` → Chrome DevTools** (desktop + 375 px con Puppeteer): RF-2 (fases y duraciones), RF-5 (solo `#current-streak`), RNF-1 (reduced-motion), RNF-2 (interacción durante animación), RNF-3 (±1 px, ≥16 px, sin desbordes).
- **Datos**: las pruebas usan valores numéricos, nunca localStorage real del usuario (principio 5).

## 7. Mapeo RF → Plan

| RF | Cobertura en plan |
|----|-------------------|
| RF-1 | `getStreakAnimation('save', +1)` → `'count'`; acción `save` solo en submit; tests rojo→verde (§6) |
| RF-2 | `runStreakCount` (≤1 s) + `runStreakPop` (≤400 ms) con keyframes en `styles.css`; constante `POP_SCALE 1.15`; verificación DevTools |
| RF-3 | `getStreakAnimation('reset', >0→0)` → `'pop'`; manejador anulable cancela animación en curso; test + interfaz |
| RF-4 | Acción por defecto `'refresh'` (carga, intervalo, otras pestañas) → `'none'`; `previous === null` en primer pintado → `'none'`; tests |
| RF-5 | Animación atada exclusivamente a `#current-streak` (§4); inspección DevTools |
| RNF-1 | `matchMedia` al disparar + `@media (prefers-reduced-motion: reduce)`; precedencia declarada |
| RNF-2 | Constantes con tope (≤2 s), animación asíncrona sin bloquear el form |
| RNF-3 | `transform` sin reflow; verificación 375 px (número ≥16 px, etiqueta ±1 px, sin desbordes) |

---

**Listo para implementar.** Spec `Estado: aprobada`, sin dudas abiertas; decisiones tomadas y tests definidos.
