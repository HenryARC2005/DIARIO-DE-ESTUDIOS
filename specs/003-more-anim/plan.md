# Plan 003 — Animación de los contadores secundarios

Estado: aprobada

## 1. Archivos a crear/modificar

| Archivo | Acción | Responsabilidad | RF |
|---|---|---|---|
| `specs/003-more-anim/plan.md` | CREAR | Este documento (fase plan de la spec 003). | — |
| `app.js` | MODIFICAR | 5 bloques: (a) pura nueva `getCounterAnimation`; (b) estado por chip `counterDisplayed`/`counterHandles`; (c) `paintCounter` (decisión + pintado); (d) runners `runCounterCount` / `runCounterPop` / `cancelCounter` con manejador anulable; (e) `updateUI` captura `pendingAction` una vez y la pasa a `paintStreak` y a los tres `paintCounter`; `paintStreak` gana el parámetro `action` (su lógica no cambia); export de `getCounterAnimation`. | RF-1…RF-11, RNF-1, RNF-2, RNF-4 |
| `styles.css` | MODIFICAR | Ampliar los selectores de las clases 002 para reutilizar keyframes (`streak-count-up`/`streak-pop`) con clases de chip `.count-up`/`.pop`; añadir `.count-up, .pop` al `@media (prefers-reduced-motion: reduce)`; `.stat-chip { overflow: hidden }`. Sin tocar tamaños, hover del emoji ni estilos de etiqueta. | RF-3, RF-10, RNF-1, RNF-3 |
| `tests/app.test.js` | MODIFICAR | Suite nueva `getCounterAnimation` (~12 tests, rojo→verde). | RF-1, RF-2, RF-4, RF-5, RF-6, RF-7, RF-11 |
| `index.html` | NO SE TOCA | Los ids `best-streak`, `week-minutes` y `month-days` ya existen; seguimos con los mismos 3 archivos de la constitución (principio 1). | — |
| `MEMORY.md` | MODIFICAR al cierre | Registro de fase (spec aprobada → plan → tareas). | — |

## 2. Funciones puras de lógica

**Nueva — `getCounterAnimation(previous, next, action)`** (espejo de `getStreakAnimation`, sin DOM/localStorage/`new Date()`):

| Condición | Resultado | RF |
|---|---|---|
| `action='reset'` y `previous ≠ null` y `previous > 0` y `next = 0` | `'pop'` | RF-4 (RF-5 cae en `'none'`) |
| `action='save'` y `previous ≠ null` y `next > previous` | `'count'` | RF-1 |
| Cualquier otro caso (`previous=null`, `next ≤ previous`, `action='refresh'`, acción desconocida) | `'none'` | RF-2, RF-6, RF-7, RF-8, RF-11 |

- **No recibe `today`**: la decisión no toca fechas (compara valores ya calculados); pasar un `today` decorativo sería una API mentirosa. Los tres valores siguen saliendo de `calculateBestStreak` / `calculateWeekMinutes` / `calculateMonthDays` **(sessions, today)**, que ya son puras con `today` en el cuerpo (principio 3 ✓).
- `next > previous` (y no `+1` como el héroe): los chips suben importes arbitrarios (+45 min, +1 día…).
- **`getStreakAnimation` de la 002 NO se toca**: su semántica `next = previous + 1` es propia del héroe; la racha queda gobernada por 002 (Fuera de alcance).

## 3. Algoritmo (pseudocódigo)

**Disparo (ya existe, sin cambios):** los handlers siguen seteando `pendingAction = 'save' | 'reset'` antes de llamar a `updateUI()`; por defecto es `'refresh'` (carga, intervalo, otras pestañas).

```
updateUI()                                  → RF-1, RF-2, RF-5…RF-9, RF-11
    si window es undefined → salir
    action   ← pendingAction                // se captura UNA vez: mismo disparo para los 4 números
    sessions ← loadSessions()
    today    ← getTodayLocal()
    paintStreak(calculateStreak(sessions, today), action)     // héroe (002): solo +1 parámetro
    paintCounter('best',  bestStreakDisplay,  calculateBestStreak(sessions, today),  action)
    paintCounter('week',  weekMinutesDisplay, calculateWeekMinutes(sessions, today), action)
    paintCounter('month', monthDaysDisplay,   calculateMonthDays(sessions, today),   action)
    … resto de updateUI intacto (sesiones, mapa de calor, botón) …
    pendingAction ← 'refresh'               // el disparo se consume: cada acción anima 1 sola vez
```

```
paintCounter(key, el, newValue, action)      → RF-1…RF-6, RF-7…RF-11, RNF-1
    prev ← counterDisplayed[key]
    counterDisplayed[key] ← newValue        // el valor real manda SIEMPRE (base de comparación RF-1)
    reducido ← matchMedia('(prefers-reduced-motion: reduce)').matches
    decisión ← reducido ? 'none' : getCounterAnimation(prev, newValue, action)

    si decisión = 'pop':                    // RF-4: el reset manda y cancela un vuelo en curso
        cancelCounter(key); el.textContent ← '0'; runCounterPop(key, el); volver

    si counterHandles[key] ≠ null:          // hay vuelo y no es reset → regla de vuelo (RF-3,
        volver                              //   RNF-1 y caso medianoche): no relanzar ni cancelar;
                                            //   la frontera del runner repintará counterDisplayed[key]
    si decisión = 'count':
        runCounterCount(key, el, prev, newValue)
    en otro caso:
        el.textContent ← String(newValue)   // pintado directo: RF-2, RF-6, RF-7, RF-8
```

```
runCounterCount(key, el, previous, next)     → RF-3 (traspaso ≤ 1 s)
    cancelCounter(key)                      // solo defensa: aquí no debería haber vuelo
    el.textContent ← String(previous)
    el.classList.add('count-up')
    counterHandles[key] ← { el, timers: [] }
    push timer(COUNT_MS/2) → el.textContent ← String(next)               // cambio en el instante invisible
    push timer(COUNT_MS)   → quitar 'count-up'
                              runCounterPop(key, el)                     // cadena: pop ≤ 400 ms (total 1,4 s ≤ 2 s)
    catch → console.warn; el.textContent ← String(counterDisplayed[key]) // degradación grácil

runCounterPop(key, el)                      → RF-4 / cierre de RF-3
    cancelCounter(key)                      // limpia los timers del vuelo en curso: traspaso o pop (reset durante el vuelo)
    el.textContent ← String(counterDisplayed[key])   // el pop nace en el valor REAL (vuelo incluido)
    el.classList.add('pop')
    counterHandles[key] ← { el, timers: [] }
    push timer(POP_MS) → quitar 'pop'
                          el.textContent ← String(counterDisplayed[key]) // frontera final: valor real
                          counterHandles[key] ← null                      // ← libre para la siguiente acción

cancelCounter(key) → clearTimeout de todos los timers del handle, quitar clases, handle ← null
```

- **Regla de vuelo (decision ratificada a)**: mientras exista handle, ninguna acción nueva lanza ni cancela animación (salvo reset, que cancela). Cada frontera de timer repinta `counterDisplayed[key]`, así que el número **acaba siempre en el valor real** sin acumular efectos.
- **Carrera semana/mes + guardado (decision ratificada b)**: no necesita código extra — cada actualización compara `prev` (mostrado) contra `next` (calculado): si baja → `'none'` (silencio); si sube → `'count'`. El resultado es el mismo si el guardado llega antes de que la comprobación pinte el cambio (una sola actualización: manda el neto) o después (compara contra lo ya pintado). La pura lo resuelve.
- **Storage roto (RNF-4)**: `loadSessions` devuelve `[]` → `next = 0 ≤ prev` o acción `'refresh'` → `'none'` → pintado directo en 0.
- **Simultaneidad (RF-9)**: cada chip tiene su propio handle y sus propios timers; no hay cola ni lock compartido. El héroe usa su `streakAnimationHandle` actual → hasta 4 animaciones en paralelo, cada una por su lado.

## 4. Cómo se pinta en la interfaz

- **Clases compartidas con 002** (mismo gesto, una sola fuente de duraciones):
  ```css
  .streak-count-up, .count-up { animation: streak-count-up 1s ease-out; }
  .streak-pop, .pop           { animation: streak-pop 0.4s ease-in-out; transform-origin: center; }
  @media (prefers-reduced-motion: reduce) { .streak-count-up, .streak-pop, .count-up, .pop { animation: none; } }
  ```
  Keyframes existentes sin renombrar: `streak-count-up` (sale arriba / entra abajo, ≤ 1 s) y `streak-pop` (1 → 1,15 → 1, ≤ 400 ms).
- **Solo el número anima (RF-10)**: el JS añade/quita clases exclusivamente sobre el `.stat-value`; emoji, etiqueta, fondo del chip y el resto de la página no reciben transforms ni transiciones. Los repintados normales (lista, mapa) no tocan estas clases.
- **RNF-3**: `.stat-value` se mantiene en 1,5rem/1,25rem (24 px/20 px ≥ 16 px, sin cambios); `.stat-chip { overflow: hidden }` garantiza que el translate vertical del traspaso no cree scroll del documento ni desborde del chip. El pop (escala 1,15×) vive dentro del padding del chip → no se recorta.
- **Doble red de reduced-motion (RNF-1)**: `matchMedia` en JS pinta al instante (precedencia sobre RF-1/RF-3/RF-4) y el `@media` de CSS mata las animaciones en curso (los timers restantes solo sincronizan texto, sin efecto visual).
- **Sin bloqueo (RNF-2)**: todo es `setTimeout` + CSS; el submit no espera a nada y `counterDisplayed[key]` se actualiza al inicio de `paintCounter` → el valor final es correcto aunque haya animación en vuelo.

## 5. Decisiones técnicas justificadas (con su alternativa descartada)

1. **Pura nueva `getCounterAnimation` junto a `getStreakAnimation`.** *Descartada*: reutilizar `getStreakAnimation` (exige `+1` exacto → los chips siempre darían `'none'` y RF-1 no se cumpliría) o una única función con bandera de modo (tocaría la pura verificada de 002 y añade parámetros que solo compliquen los tests).
2. **Estado `counterDisplayed` en módulo (null = primer pintado), espejo de `streakDisplayed`.** *Descartada*: leer `textContent` (durante el vuelo el texto es intermedio → la comparación "valor mostrado" saldría mal y se pierde el `null` que garantiza RF-7).
3. **Capturar `pendingAction` una vez en `updateUI` y pasarlo por parámetro.** *Descartada*: dejar que `paintStreak` lo consuma como hoy (la racha pinta primero y lo pondría en `'refresh'` → los chips **nunca animarían**); cambiar la firma de `updateUI(action)` con sus 5 call sites (más churn en código probado sin beneficio); un `pendingAction` por consumidor (estado redundante y desincronizable).
4. **Regla de vuelo = no relanzar/no cancelar + sincronizar en cada frontera.** *Descartada*: relanzar la animación al llegar un guardado (contradice RF-3 ratificada "termina sin relanzar"); cancelar y pintar directo (contradice "la animación en curso termina" y el caso medianoche).
5. **CSS: ampliar selectores de las clases 002 y reutilizar keyframes.** *Descartada*: renombrar `.streak-*` (obligaría a tocar el código verificado de la racha sin beneficio funcional) o duplicar keyframes para chips (las duraciones ≤ 1 s / ≤ 400 ms vivirían en dos sitios y podrían desincronizarse).
6. **`overflow: hidden` sobre `.stat-chip` para RNF-3.** *Descartada*: `overflow` sobre `.stat-value` (el recorte no aplica al transform del propio elemento) y `body { overflow-x: hidden }` (tapa desbordes globales reales en lugar de resolverlos).
7. **Sin listener `storage` ni sincronización entre pestañas.** *Descartada*: añadir sincronización en vivo (Fuera de alcance de la spec, decisión explícita: RF-8 solo regula cómo pinta una pestaña ajena cuando repinta).
8. **La pura no recibe `today`.** *Descartada*: pasar `today` decorativo (parámetro sin uso = API mentirosa); la constitución pide `today` en los cálculos de fecha, y aquí no los hay (los calculadores ya existentes lo reciben).
9. **Tests en `node --test` solo de la pura; lo visual, en vivo.** *Descartada*: testear la animación en Node (requiere DOM o dependencias → viola principios 1 y 4); el DoD de 002 ya fijó el patrón: decisiones en lógica pura, efectos verificados con Chrome DevTools.

## 6. Estrategia de tests (`node --test`)

**Rojo→verde — suite nueva `getCounterAnimation` en `tests/app.test.js` (~12 tests):**
1. `save` 0 → 45 → `'count'` (RF-1, importe arbitrario).
2. `save` 30 → 60 → `'count'` (RF-1).
3. `save` 10 → 10 → `'none'` (RF-2, mismo día / récord igualado).
4. `save` 120 → 45 → `'none'` (carrera con cambio de semana: manda el resultado neto).
5. `save` con `previous = null` → `'none'` (RF-7, primer pintado).
6. `save` 999 → 1000 → `'count'` (multi-cifra).
7. `reset` 7 → 0 → `'pop'` (RF-4).
8. `reset` 0 → 0 → `'none'` (RF-5 / doble reset).
9. `reset` con `previous = null` → `'none'`.
10. `refresh` 3 → 99 → `'none'` (RF-6/RF-8/RF-11: descensos y aumentos sin acción).
11. `refresh` 99 → 0 → `'none'` (RF-6).
12. acción desconocida → `'none'` (defensa, RF-11).

**Regresión:** las 51 tests existentes (10 suites) siguen en verde → total ≈ 63 tests / 11 suites. `getStreakAnimation` intacta.

**Verificación en vivo (DoD — fuera de `node --test`):**
- Escritorio ≥ 1024 px (MCP Chrome DevTools): guardar con 1/2/3 chips que suben, guardar sin cambio, reset > 0, reset en 0, reset durante el pop, simultaneidad de 4 animaciones; **medir tiempos**: traspaso ≤ 1 s, pop ≤ 400 ms, total ≤ 2 s, una sola reproducción por acción (RF-3); emoji/etiqueta/fondo sin cambios (RF-10); pop ×1,15 sin recortar números multi-cifra (999 → 1000).
- Guardar durante el vuelo → la animación termina y el número acaba en el valor real (RF-3, decisión ratificada a).
- Móvil 375 px (Puppeteer `connect`): ≥ 16 px, etiqueta ± 1 px, sin scroll horizontal (RNF-3).
- `prefers-reduced-motion` emulado: cambio instantáneo; toggled en vuelo → termina y aplica al siguiente (RNF-1).
- 2 pestañas en **contexto aislado** (storage sagrado): solo anima la que guardó; la otra pinta sin animación al repintar (RF-8).
- Carga/refresco (RF-7), fecha/cambio de periodo simulado (RF-6), cambio por consola sin acción (RF-11), storage no disponible en contexto aislado (RNF-4).
- **Regresión 002**: héroe sigue animando count+pop tras los cambios en `paintStreak`/`updateUI`.
- Consola sin errores y **localStorage del usuario intacto** (principio 5).

**Guard de fase:** `node --test` en verde antes de marcar cualquier tarea `[x]` (principio 4).

## 7. Mapeo RF → Plan

| RF | Parte del plan |
|---|---|
| RF-1 (disparo con incremento) | §2 pura (`'save'` + `next > previous` → `'count'`) · §3 `updateUI`/`paintCounter` |
| RF-2 (sin cambio → sin animación) | §2 pura (`next ≤ previous` → `'none'`) · §3 pintado directo |
| RF-3 (traspaso + pop, 1 sola vez, vuelo) | §3 `runCounterCount` (1 s) + cadena `runCounterPop` (400 ms) + regla de vuelo + `pendingAction` único · §6 tiempos |
| RF-4 (reset corte + pop) | §3 decisión `'pop'` con precedencia + `cancelCounter` |
| RF-5 (reset en 0 → nada) | §2 pura (`previous = 0` → `'none'`) |
| RF-6 (descenso de periodo → silencio) | §2/§3 acción `'refresh'` → `'none'` · §6 fecha simulada |
| RF-7 (primer pintado → silencio) | §2 pura (`previous = null` → `'none'`) |
| RF-8 (pestaña ajena → silencio) | §1 sin listener `storage` + `'refresh'` → `'none'` · §6 dos pestañas |
| RF-9 (independiente y simultánea) | §3 handles/timers por clave (3 chips + héroe, sin cola) |
| RF-10 (solo el número) | §4 clases solo sobre `.stat-value`; estilos de etiqueta/emoji/fondo intactos |
| RF-11 (disparos cerrados) | §2 la pura solo devuelve animación con `'save'`/`'reset'` |
| RNF-1 (reduced-motion) | §3 `matchMedia` con precedencia + §4 `@media` CSS (doble red) |
| RNF-2 (sin bloqueo) | §3 todo asíncrono; `counterDisplayed` se actualiza al inicio |
| RNF-3 (responsive ≥16 px) | §4 tamaños actuales + `.stat-chip overflow` · §6 verificación 1024/375 |
| RNF-4 (sin storage → 0) | §3 valores 0 con acción `'refresh'` → `'none'` · §6 contexto aislado |

## Fuera de alcance de este plan

- `index.html`, sincronización entre pestañas, animación del héroe (spec 002), mapa de calor, lista de sesiones y cualquier dependencia o paso de build.
