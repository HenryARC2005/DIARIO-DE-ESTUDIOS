# Tasks 002 — Animación del número de racha

## Tareas en orden de dependencia

### Fase 1: Lógica pura y tests (puerta de entrada)

- [x] **T1.1** Escribir la suite `getStreakAnimation` en `app.test.js` (8 casos:
      save→count (incl. 0→1), save sin cambio→none, save salto no +1→none,
      reset >0→0→pop, reset en 0→none, refresh con cambio→none, primer pintado null→none)
  **RF:** RF-1, RF-3, RF-4
  **Hecho cuando:** `node --test` queda en **rojo** (la función no existe aún) y los
  nombres/valores de espera coinciden con la spec.

- [x] **T1.2** Implementar `getStreakAnimation(previous, next, action)` en `app.js`
  (función pura, sin DOM/localStorage ni `new Date()`)
  **RF:** RF-1, RF-3, RF-4
  **Hecho cuando:** `node --test` pasa los 8 tests nuevos y la suite completa
  (43 + 8 = 51) en verde, 0 fallos.

### Fase 2: Interfaz de la animación

- [x] **T2.1** Añadir en `styles.css` los keyframes del traspaso vertical
  (`.streak-count-up`, ≤1 s) y del pop (`.streak-pop`, scale 1→1,15→1, ≤400 ms),
  más `@media (prefers-reduced-motion: reduce)` que los deshabilita
  **RF:** RF-2, RF-3, RNF-1, RNF-3
  **Hecho cuando:** ambas clases y la media query existen; con DevTools aplicando la
  clase, el pop escala sin cambiar la posición de "RACHA ACTUAL" (±1 px).

- [x] **T2.2** Añadir en `app.js` `runStreakCount()` y `runStreakPop()` con manejador
  anulable (cancela animación en curso) y `try/catch` (si falla, se pinta el número)
  **RF:** RF-2, RF-3, RNF-2
  **Hecho cuando:** en DevTools, el incremento muestra traspaso + pop con total
  ≤ 2 s, y llamar al reset durante una animación la cancela y ejecuta corte a 0 + pop.

- [x] **T2.3** Integrar en `updateUI()`: estado `streakDisplayed` (null = primer
  pintado) y `pendingAction` ('save' en submit, 'reset' en "Eliminar todo",
  'refresh' por defecto), con consulta de `matchMedia` antes de animar
  **RF:** RF-1, RF-4, RNF-1
  **Hecho cuando:** en vivo: guardar sesión que incrementa → anima **una vez**;
  segunda sesión mismo día, recarga, intervalo de 1 min → **sin** animación;
  con reduced-motion → cambio instantáneo.

### Fase 3: Verificación y cierre

- [x] **T3.1** Verificación funcional en Chrome DevTools desktop: disparos, casos
  límite (reset en 0, reset durante animación, 9→10 multi-dígito) y RF-5 (solo
  `#current-streak`; mejor racha/chips/historial/heatmap sin efecto)
  **RF:** RF-1, RF-3, RF-4, RF-5
  **Hecho cuando:** todos los casos de la tabla de la spec se comportan como está
  escrito y ningún otro elemento se anima.

- [x] **T3.2** Verificación móvil 375 px (Puppeteer) + reduced-motion + no bloqueo
  **RF:** RNF-1, RNF-2, RNF-3
  **Hecho cuando:** animación completa sin desbordes, número ≥ 16 px, etiqueta
  sin desplazar (±1 px), se puede guardar otra sesión durante la animación y
  reduced-motion (emulado) cambia sin efecto.

- [x] **T3.3** Cierre: suite completa `node --test` en verde, capturas
  `resultado-streak-animation.png` (desktop) y móvil, `MEMORY.md` actualizado y
  DoD de la spec marcado
  **RF:** DoD (todos)
  **Hecho cuando:** 51/51 tests en verde, capturas en la carpeta del proyecto,
  localStorage del usuario intacto (3 sesiones) y los 9 puntos del DoD en `[x]`.
