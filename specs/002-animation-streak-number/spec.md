# Spec 002 — Animación del número de racha

Estado: implementada (RF-5 y "Fuera de alcance (v1)" enmendados por specs/003-more-anim)

## Contexto y objetivo
El número de racha actual es el "héroe" visual de la app, pero hoy cambia de valor en
silencio. Se quiere celebrar el avance con una pequeña animación para reforzar el hábito
y hacer visible el progreso. Por claridad, el reseteo a 0 también se marca con un gesto.

## Usuarios
- Estudiante autodidacta que registra sesiones diarias y sigue su racha.
- Quiere sentir la recompensa del día cumplido al instante.

## Historias de usuario
- HU-1: Como usuario, quiero que al guardar la sesión de hoy mi racha "suba" con una
  pequeña animación, para celebrar el día de racha conseguido.
- HU-2: Como usuario, quiero que al "Eliminar todo" el número baje a 0 con un gesto
  visual, para que el reseteo se sienta intencional y no un fallo.

## Definiciones
- Incremento: la racha actual pasa de N a N+1 como resultado de guardar una sesión.
- Reset: "Eliminar todo" deja la racha en 0.
- Cambio de valor: el número mostrado pasa a ser distinto al mostrado anteriormente.
  El primer pintado de la página no cuenta como cambio de valor.
- Contador: transición en la que el valor anterior sale hacia arriba y el valor nuevo
  entra desde abajo. Fase de duración ≤ 1 s.
- Pop: el número escala a 1,15× y regresa a su tamaño base en ≤ 400 ms, sin mover la
  tarjeta (posición de la etiqueta y de los chips estable).

## Requisitos funcionales (RF)

### RF-1: Disparo
**CUANDO** el usuario guarda una sesión de hoy y, como resultado, la racha actual incrementa (comparación: valor mostrado antes del guardado vs. valor tras recalcular en esa misma actualización) **EL SISTEMA DEBE** reproducir exactamente una vez la animación de incremento sobre el número de racha actual.
**CUANDO** el usuario guarda una sesión de hoy y la racha no cambia (día ya registrado o racha viva sin subir) **EL SISTEMA DEBE** mostrar el número sin animación.

### RF-2: Forma del incremento
**CUANDO** se produce un incremento **EL SISTEMA DEBE** ejecutar la fase de contador (≤ 1 s) y, a continuación, el pop (≤ 400 ms), dentro de una duración total ≤ 2 s.
**CUANDO** termina la animación **EL SISTEMA DEBE** mostrar exactamente el valor real de la racha, con la tarjeta en su posición y tamaño originales.

### RF-3: Reset a 0
**CUANDO** el usuario confirma "Eliminar todo" y la racha mostrada es mayor que 0 **EL SISTEMA DEBE** cambiar el número directamente a 0 y reproducir el pop, exactamente una vez.
**CUANDO** el usuario confirma "Eliminar todo" estando la racha en 0 **EL SISTEMA DEBE** no reproducir animación (el valor no cambia).

### RF-4: Una sola reproducción y disparos cerrados
**CUANDO** la interfaz se actualiza sin que el valor mostrado haya cambiado (actualización automática cada minuto, paso de día, fallo de almacenamiento) **EL SISTEMA DEBE NO** reproducir animación.
**CUANDO** la página carga o recarga **EL SISTEMA DEBE** mostrar el valor directamente: el primer pintado no es un cambio de valor.
Solo las acciones de RF-1 (guardar con incremento) y RF-3 (reset) animan, y cada una se anima exactamente una vez. Ningún otro cambio de valor anima (incluidas recargas, otras pestañas o fallos de almacenamiento).

### RF-5: Alcance exclusivo
**EL SISTEMA DEBE** animar únicamente el número de racha actual: historial y mapa de calor cambian de valor sin animación.
> **Enmendado por `specs/003-more-anim/spec.md`**: los tres contadores secundarios (mejor racha, minutos de la semana, días del mes) pasan a animarse según RF-1, RF-3 y RF-4 de la spec 003. El resto de este RF se mantiene.

## Requisitos no funcionales
- **RNF-1 (Accesibilidad de movimiento)**: Si el sistema tiene `prefers-reduced-motion` activo, EL SISTEMA DEBE cambiar el número instantáneamente, sin animación. RNF-1 tiene precedencia sobre RF-2 y RF-3: con reduced-motion activo se cumple el cambio de valor sin animación.
- **RNF-2 (Duración y no bloqueo)**: Duración total ≤ 2 s; la interfaz debe seguir siendo utilizable durante la animación (guardar otra sesión debe funcionar).
- **RNF-3 (Responsive)**: En 375 px la animación se ve completa sin desbordes de la tarjeta, el número mantiene un tamaño ≥ 16 px y la etiqueta "RACHA ACTUAL" no se desplaza (±1 px).

## Casos límite
| Caso | Comportamiento |
|------|----------------|
| Segunda sesión el mismo día | Racha no cambia → sin animación |
| Primer día (0→1) | Animación de incremento normal |
| Racha viva desde ayer + sesión hoy | Incrementa → animación |
| "Eliminar todo" con racha > 0 | Corte a 0 + pop, una vez |
| "Eliminar todo" con racha ya en 0 | Sin cambio → sin animación |
| "Eliminar todo" durante una animación en curso | Gana el reset: cancela la animación y ejecuta corte a 0 + pop una vez |
| Segunda sesión guardada durante la animación | La animación en curso termina; no se lanza otra |
| Recarga tras un incremento | Sin animación (el primer pintado no es cambio de valor) |
| Actualización automática cada minuto | Sin animación (el valor no cambia) |
| Dos incrementos en días consecutivos | Cada uno anima una vez, en su día |
| Varias pestañas abiertas | Solo anima la pestaña donde ocurre la acción; las demás actualizan el número sin animación |
| Pestaña oculta al ocurrir el cambio | La animación se ejecuta igual (invisible) y no se reprueba al volver |
| Incremento multi-dígito (9→10, 99→100) | Contador con valores visibles en traspaso; tarjeta y etiqueta sin moverse |
| `prefers-reduced-motion` activo | Cambio instantáneo, sin efectos |
| `prefers-reduced-motion` cambiado a mitad de la animación | La animación en curso termina; el modo aplica al siguiente cambio |
| Medianoche durante la animación | La termina con normalidad; el paso de día no la reinicia ni la corta |
| Sin localStorage (degradación) | Racha en 0, sin animación |

## Fuera de alcance (v1)
- Animar otros números o componentes (mejor racha, chips, historial, mapa de calor). *(Enmendado por la spec 003: los tres chips —mejor racha, min/semana y días/mes— quedan animados por esa spec; historial y mapa de calor siguen fuera.)*
- Animación al bajar gradualmente la racha (no existe acción que la provoque).
- Animación al cargar la página por primera vez.
- Sonidos, confeti, vibración o notificaciones.
- Tocar la animación existente del emoji de fuego.

## Criterios de finalización (Definition of Done)
- [x] Guardar sesión que incrementa → contador N-1→N (fase ≤ 1 s) + pop (1,15× en ≤ 400 ms), exactamente una vez.
- [x] Segunda sesión del mismo día → sin animación.
- [x] "Eliminar todo" con racha > 0 → corte a 0 + pop una vez; con racha en 0 → nada; durante animación → cancela y ejecuta el reset.
- [x] Recarga, actualización automática, paso de día, fallo de almacenamiento y otras pestañas → sin animación.
- [x] Solo el número de racha actual animado; el resto de la interfaz intacta. *(Verificado en 002; la spec 003 amplía después la animación a los tres chips.)*
- [x] `prefers-reduced-motion` → cambio instantáneo (precede a RF-2/RF-3).
- [x] 375 px: número ≥ 16 px, etiqueta "RACHA ACTUAL" sin desplazar (±1 px), tarjeta sin desbordes.
- [x] `node --test` en verde: la decisión de disparo (acción + cambio de valor) vive en lógica pura con tests rojo→verde; lo visual (contador/pop) se verifica con Chrome DevTools en desktop y 375 px.
- [x] localStorage del usuario intacto tras la auditoría (verificado en T3.3; vacío por el borrado del perfil temporal, restaurado a 4 sesiones por decisión del usuario).

## Dudas resueltas
- Disparo: solo al incrementar y al resetear a 0 (no en cambios intermedios).
- Incremento: contador ascendente + pop. Reset: corte a 0 + pop (sin cuenta atrás).
- Solo la racha actual; mejor racha y demás chips quedan fuera. *(Decisión vigente en 002; enmendada por la spec 003, que anima los tres chips.)*
- Exactamente una vez por cambio de valor; sin re-disparos.
- Duración ≤ 2 s (fases: contador ≤ 1 s, pop ≤ 400 ms).
- QA previo resuelto: "pop" y "contador" glosados en Definiciones con umbrales medibles; RF-4 con baseline de primer pintado y disparos cerrados; precedencia de RNF-1; 7 casos límite añadidos (interrupciones, pestañas, multi-dígito, reduced-motion en curso, medianoche); DoD de tests acotado a la decisión de disparo.
