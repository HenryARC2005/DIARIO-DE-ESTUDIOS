# Tasks 003 — Animación de los contadores secundarios

## Tareas en orden de dependencia

### Fase 1: Lógica pura y tests (puerta de entrada)

- [x] **T1.1** Escribir la suite `getCounterAnimation` en `tests/app.test.js` (12 casos:
      save 0→45 y 30→60→count, save sin cambio→none, save 120→45→none (neto),
      save previous null→none, save 999→1000→count, reset 7→0→pop, reset 0→0→none,
      reset null→none, refresh 3→99 y 99→0→none, acción desconocida→none)
  **RF:** RF-1, RF-2, RF-4, RF-5, RF-6, RF-7, RF-11
  **Hecho cuando:** `node --test` queda en **rojo** (la función no existe aún) y los
  nombres/valores de espera coinciden con la spec.

- [x] **T1.2** Implementar `getCounterAnimation(previous, next, action)` en `app.js`
      (pura: sin DOM/localStorage/`new Date()`) y exportarla en `module.exports`
  **RF:** RF-1, RF-2, RF-4, RF-5, RF-6, RF-7, RF-11
  **Hecho cuando:** `node --test` pasa los 12 tests nuevos y la suite completa
  (51 + 12 = 63) en verde, 0 fallos.

### Fase 2: Interfaz de la animación (chips)

- [x] **T2.1** Ampliar en `styles.css` los selectores 002 con `.count-up` y `.pop`
      (reutilizando keyframes `streak-count-up` ≤1 s y `streak-pop` ≤400 ms), añadirlos
      al `@media (prefers-reduced-motion: reduce)` y aplicar `.stat-chip { overflow: hidden }`
  **RF:** RF-3, RF-10, RNF-1, RNF-3
  **Hecho cuando:** las clases nuevas comparten keyframes (cero duraciones duplicadas),
  el media query las incluye y la inspección confirma que etiqueta, emoji y fondo no
  reciben transforms nuevos.

- [x] **T2.2** Añadir en `app.js` el estado `counterDisplayed`/`counterHandles` y los
      runners `runCounterCount()`, `runCounterPop()`, `cancelCounter()` con manejador
      anulable, `try/catch` y sincronización del valor real en cada frontera de timer
      (cadena traspaso → pop)
  **RF:** RF-3, RF-4, RF-9, RNF-2
  **Hecho cuando:** cada chip tiene manejador propio e independiente; el reset cancela
  solo su chip; la cadena dura ≤ 1,4 s; nada espera un temporizador (todo `setTimeout`).

### Fase 3: Integración con updateUI

- [x] **T3.1** Integrar `paintCounter(key, el, newValue, action)` en `updateUI`:
      capturar `pendingAction` una vez, pasarla a `paintStreak(newStreak, action)`
      (solo +1 parámetro, su lógica no cambia) y a los tres contadores, consumir
      `pendingAction = 'refresh'` al final, con `matchMedia` precedente y regla de vuelo
      (no relanzar ni cancelar salvo reset)
  **RF:** RF-1, RF-2, RF-5, RF-6, RF-7, RF-11, RNF-1
  **Hecho cuando:** al guardar animan exactamente los chips que suben (una vez);
  al refrescar o cambiar de periodo nada anima; la racha del héroe sigue animando
  (regresión 002); `node --test` en verde y consola sin errores.

### Fase 4: Verificación en vivo (DoD)

- [x] **T4.1** Verificar en escritorio ≥ 1024 px (Chrome DevTools): guardar con 1/2/3
      chips que suben, guardar sin cambio, reset >0, reset en 0, reset durante el pop,
      guardado durante el
      vuelo, 4 animaciones simultáneas; medir tiempos
  **RF:** RF-1, RF-2, RF-3, RF-4, RF-5, RF-9, RF-10
  **Hecho cuando:** traspaso ≤ 1 s, pop ≤ 400 ms, total ≤ 2 s y una sola reproducción
  por acción; el vuelo termina sin relanzar y acaba en el valor real; emoji/etiqueta/
  fondo intactos; el pop ×1,15 no recorta números multi-cifra (999→1000); capturas
  `resultado-more-anim.png` y consola limpia.

- [x] **T4.2** Verificar móvil 375 px (Puppeteer `connect`) y `prefers-reduced-motion`
      (emulado: activo y activado a mitad de vuelo)
  **RF:** RNF-1, RNF-3
  **Hecho cuando:** números ≥ 16 px, etiqueta ± 1 px y sin scroll horizontal; con
  reduced-motion los tres cambios son instantáneos; en vuelo la animación termina y el
  modo aplica al siguiente; captura móvil guardada.

- [x] **T4.3** Verificar disparos cerrados y contextos: 2 pestañas en contexto aislado,
      refresco, cambio de fecha/periodo simulado, cambio por consola, storage no
      disponible; comprobar datos sagrados
  **RF:** RF-6, RF-7, RF-8, RF-11, RNF-4
  **Hecho cuando:** solo anima la pestaña que guardó; refresco/fecha/consola/pestaña
  ajena pintan sin animación; sin storage los chips quedan en 0; consola limpia y
  **localStorage del usuario intacto (4 sesiones)**.

### Fase 5: Cierre

- [x] **T5.1** Cierre: recorrer los 12 Criterios de finalización con su evidencia y
      actualizar `MEMORY.md`
  **RF:** todos (RF-1…RF-11, RNF-1…RNF-4)
  **Hecho cuando:** DoD 12/12 marcado, `node --test` (63 tests) en verde y
  `MEMORY.md` con el estado final (≤ 50 líneas).
