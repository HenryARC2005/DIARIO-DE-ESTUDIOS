# Spec 003 — Animación de los contadores secundarios

Estado: implementada

## Contexto y objetivo
La spec 002 dio animación al contador héroe (racha actual), pero los tres contadores
secundarios —🏆 mejor racha, ⏱️ minutos de la semana y 📅 días del mes— cambian de valor
en silencio. El usuario percibe el progreso solo a medias: la racha celebra el avance y
el resto no. Se quiere dar a los tres chips el mismo gesto visual que la racha para que
cualquier incremento y el reseteo total se noten al instante, reforzando el hábito.

## Usuarios
- Estudiante autodidacta que registra sesiones diarias y vigila sus métricas.
- Quiere reconocer de un vistazo qué contadores avanzaron y cuándo se ha reiniciado todo.

## Historias de usuario
- HU-1: Como usuario, quiero que al guardar una sesión los contadores que suban lo
  celebren con la misma animación que la racha, para percibir el progreso completo de un
  vistazo.
- HU-2: Como usuario, quiero que al "Eliminar todo" los tres contadores bajen a 0 con el
  mismo gesto visual que la racha, para que el reseteo total se sienta intencional y
  coherente.

## Definiciones
- **Contador secundario**: uno de los tres valores numéricos 🏆 mejor racha, ⏱️ min/semana
  o 📅 días/mes. No incluye el contador de racha actual, que gobierna la spec 002. Donde
  este documento dice "contador" se refiere siempre a un contador secundario.
- **Valor mostrado**: el valor vigente que el sistema considera pintado. Cuando un
  contador tiene una animación en curso, el valor mostrado es el valor real al que apunta
  la animación; el texto en tránsito no se tiene en cuenta para las comparaciones.
- **Incremento**: el número mostrado pasa a ser mayor que el mostrado anteriormente.
- **Traspaso**: transición de ≤ 1 s en la que el valor anterior sale desplazándose hacia
  arriba y el valor nuevo entra desde abajo; los dos valores se ven durante la transición.
  Mismo gesto que el contador de la spec 002.
- **Pop**: el número escala hasta 1,15× y regresa a su tamaño base en ≤ 400 ms, sin mover
  la etiqueta ni el resto del chip.
- **Acción**: un guardado de sesión (confirmar el formulario) o un reset (confirmar
  "Eliminar todo"). Cada acción anima a lo sumo una vez cada contador implicado.
- **Reset**: confirmar "Eliminar todo" deja todos los contadores en 0.
- **Primer pintado**: la carga o recarga de la página; no cuenta como cambio de valor.

## Requisitos funcionales
- RF-1: CUANDO el usuario guarda una sesión y, como resultado, el valor mostrado de uno o
  más contadores secundarios aumenta (comparación: valor mostrado antes del guardado vs.
  valor calculado en esa misma actualización), EL SISTEMA anima exactamente los
  contadores que aumentaron, salvo que ese contador aún esté animando, en cuyo caso manda
  RF-3 (sin relanzar). La comparación y la decisión son por contador, independientes
  entre sí.
- RF-2: SI al guardar una sesión el valor de un contador no cambia, ENTONCES EL SISTEMA
  lo mantiene en pantalla sin animación.
- RF-3: CUANDO un guardado aumenta el valor mostrado de un contador secundario (RF-1),
  EL SISTEMA reproduce sobre cada contador afectado, exactamente una vez, el traspaso
  (≤ 1 s) y a continuación el pop (≤ 400 ms), con duración total ≤ 2 s. Si la acción
  llega mientras ese contador aún anima, la animación en curso termina y el número acaba
  mostrando el valor real, sin lanzar una segunda animación (misma regla que la spec 002).
- RF-4: CUANDO el usuario confirma "Eliminar todo" y el valor mostrado de un contador
  secundario es mayor que 0, EL SISTEMA cancela la animación en curso de ese contador
  (traspaso o pop, si la hubiera), cambia su número directamente a 0 (sin traspaso) y
  ejecuta un pop de ≤ 400 ms, una sola vez.
- RF-5: SI al confirmar "Eliminar todo" el valor mostrado de un contador ya es 0, ENTONCES
  EL SISTEMA lo deja en 0 sin animación.
- RF-6: CUANDO la comprobación automática periódica detecta un cambio de semana o de mes
  que hace bajar el valor de un contador secundario, EL SISTEMA actualiza el número
  pintándolo directamente, sin animación.
- RF-7: CUANDO la página se carga o se refresca (primer pintado), EL SISTEMA pinta los
  tres contadores directamente con su valor final, sin animación.
- RF-8: CUANDO una pestaña que no realizó la acción repinta sus números (cambio de fecha,
  recarga u otro motivo), EL SISTEMA los pinta sin animación; solo anima la pestaña donde
  ocurrió el guardar o el reset. Que una pestaña ajena llegue a repintarse no es
  responsabilidad de esta spec (ver Fuera de alcance).
- RF-9: CUANDO varios contadores secundarios cambian de valor a la vez (un guardar que
  incrementa varios, o un reset), EL SISTEMA anima cada uno de forma independiente y
  simultánea: la animación de un contador no espera, retrasa ni cancela la de otro.
- RF-10: EL SISTEMA anima únicamente el número de cada chip: durante la animación, el
  emoji, la etiqueta, el fondo del chip y el resto de la página no cambian su apariencia
  por culpa de la animación; la racha actual puede animar a la vez, gobernada por la spec
  002. Los repintados normales de la app (lista de sesiones, mapa de calor) no son parte
  de la animación y quedan fuera de este requisito.
- RF-11 (disparos cerrados): EL SISTEMA anima únicamente en respuesta a RF-1 (guardar con
  incremento) y RF-4 (reset con valor), una sola vez por acción; ningún otro cambio de
  valor anima (recargas, paso de día, cambio de semana o mes, otras pestañas, fallo de
  almacenamiento o manipulación externa del almacenamiento). Si un contador tiene una
  animación en curso, ese repintado sin acción no la corta ni la reinicia: la animación
  termina y el número acaba en el valor vigente.

## Requisitos no funcionales
- RNF-1: SI el sistema operativo reporta movimiento reducido
  (`prefers-reduced-motion: reduce`), ENTONCES todo cambio de valor de los contadores
  ocurre de forma instantánea, sin animación, con precedencia sobre RF-1, RF-3 y RF-4. Si
  el modo se activa con una animación en curso, esta termina y el modo se aplica al
  siguiente cambio (criterio de la spec 002).
- RNF-2: MIENTRAS un contador anima, EL SISTEMA permanece operable: una acción del
  usuario (guardar otra sesión o confirmar un reset) responde de inmediato, sin esperar a
  que la animación termine, y al finalizar los números muestran los valores correctos.
- RNF-3: EL SISTEMA muestra los números de los contadores con al menos 16 px, sin scroll
  horizontal y sin desplazar la etiqueta del chip más de ±1 px durante la animación,
  verificado en escritorio (ancho ≥ 1024 px) y en móvil de 375 px.
- RNF-4: SI el almacenamiento no está disponible, ENTONCES los contadores muestran 0 sin
  animación, conservando la degradación actual.

## Casos límite
- Dos sesiones el mismo día: min/semana sube y anima; días/mes no cambia y no anima;
  mejor racha anima solo si supera el récord previo.
- Mejor racha que iguala (no supera) el récord: sin cambio y sin animación (RF-2).
- Reset con valor en los tres chips: los tres animan en paralelo (RF-9) y, a la vez, la
  racha actual anima por la regla de la spec 002: cuatro animaciones simultáneas, cada una
  gobernada por su spec, sin coordinación entre ellas.
- Reset con algunos contadores ya en 0: solo animan los que mostraban más que 0 (RF-5).
- Reset durante el traspaso de un chip: gana el reset — cancela el traspaso y ejecuta
  corte a 0 + pop una vez (RF-4; mismo criterio que la spec 002).
- Reset durante la fase de pop de un chip (ya con el traspaso terminado): el reset cancela
  el pop en curso, corta a 0 y ejecuta un único pop (RF-4; mismo criterio que la spec 002
  para el héroe).
- Guardado repetido mientras un contador aún anima: la animación en curso termina y el
  número acaba en el valor real nuevo; no se lanza una segunda animación ni se acumulan
  efectos (RF-3).
- `prefers-reduced-motion` cambiado a mitad de la animación: la animación en curso termina;
  el modo aplica al siguiente cambio (RNF-1).
- Medianoche o cambio de semana/mes durante la animación de un chip: la animación en
  curso no se corta ni se reinicia y el número acaba mostrando el valor recalculado en
  silencio (RF-6).
- Pestaña oculta al ocurrir el cambio: la animación se ejecuta igual (invisible) y no se
  reprueba al volver (criterio de la spec 002).
- Cambio de semana o de mes coincidiendo con un guardado: si el guardado llega antes de
  que la comprobación periódica pinte el cambio, es una sola actualización y manda el
  resultado neto — si el valor calculado sube respecto al mostrado, anima (RF-1); si
  baja, pinta en silencio (RF-11). Si la comprobación ya pintó el cambio, son dos
  actualizaciones: el guardado compara contra el valor ya pintado y anima solo si sube
  (RF-1, RF-2).
- Número multi-cifra (p. ej. 999 → 1000 min/semana): el traspaso se ve con los dos
  valores y el pop ×1,15 no desborda ni corta el texto del chip.
- Cambio de semana o de mes sin acción del usuario: en un cambio de semana baja solo
  min/semana; en un cambio de mes baja días/mes (y min/semana si la semana también
  cambia); mejor racha no cambia por cambio de periodo (solo baja con reset). Lo que
  baja se pinta en silencio (RF-6).
- Sesión guardada que incrementa la racha actual y varios chips a la vez: los chips animan
  en paralelo (RF-9) y la racha actual por su cuenta (spec 002); hasta cuatro animaciones
  simultáneas sin interferencias.
- Aumento de un contador sin guardado (p. ej. datos añadidos desde la consola): sin
  animación; los disparos están cerrados en RF-1 y RF-4 (RF-11).
- Otra pestaña guarda mientras esta está abierta: esta pestaña conserva su valor hasta su
  próximo repintado (cambio de fecha o recarga) y, cuando repinta, lo hace sin animación
  (RF-8).
- Doble clic o reset repetido: tras el primer reset los contadores ya están en 0 (RF-5);
  un segundo intento no lanza animación ni acumula otro pop.

## Relación con la spec 002
La spec 002 está implementada y contiene dos textos que esta spec enmienda (el cambio se
aplica primero en las specs, luego en el plan/tareas y al final en el código — principio 2
de `docs/constitution.md`):
- **RF-5 "Alcance exclusivo"**: dejaba de exigir que *solo* la racha actual animara.
  A partir de 003, los tres contadores secundarios animan según RF-1, RF-3 y RF-4 de esta
  spec. La racha actual sigue regida por 002 sin cambios, e historial y mapa de calor
  siguen sin animar.
- **Fuera de alcance (v1)**, punto "Animar otros números o componentes (mejor racha,
  chips…"): ese punto queda cubierto por esta spec.
Los textos de 002 se actualizan con una nota de enmienda. El resto de 002 (disparos
cerrados, duraciones, interrupciones, reduced-motion, responsive) se mantiene íntegro y
sirve de referencia.

## Fuera de alcance
- Animación del contador de racha actual y de la tarjeta de racha: la gobierna la spec
  002 (ver Relación con la spec 002).
- Sincronización de valores o de estado de animación entre pestañas (en vivo o
  persistida): la app no la tiene y esta spec no la añade; RF-8 solo regula cómo pinta sin
  animación una pestaña ajena a la acción cuando repinta.
- Mapa de calor, lista de sesiones, emoji 🔥, cabecera y textos: permanecen intactos.
- Animación en primera carga o refresco (RF-7 no anima).
- Descensos automáticos por cambio de semana o de mes (RF-6 no anima).
- Sonido, vibración o notificaciones al incrementar.

## Criterios de finalización
- [x] `node --test` en verde con la decisión de animación (qué contador anima, cuándo y
  cuántas veces por acción) cubierta por lógica pura con tests rojo→verde.
- [x] Verificación en escritorio: RF-1, RF-2, RF-4, RF-5 y RF-9 observados en vivo
  (guardar, guardar sin cambio, reset >0, reset en 0, simultaneidad).
- [x] RF-3 medido en vivo: traspaso ≤ 1 s, pop ≤ 400 ms, duración total ≤ 2 s y una sola
  reproducción por acción.
- [x] RF-6 y RF-11 comprobados: cambio de semana/mes y cambios sin acción (incluida
  manipulación de consola) pintados sin animación.
- [x] RF-10 comprobado: durante la animación solo cambia el número; emoji, etiqueta,
  fondo del chip y resto de la página intactos.
- [x] Verificación en móvil de 375 px: RNF-3 (≥16 px, etiqueta ±1 px, sin scroll).
- [x] RNF-1 comprobado con movimiento reducido activo: cambio instantáneo en los tres
  contadores.
- [x] RF-7 y RF-8 comprobados: carga/refresco y pestaña que repinta tras una acción ajena,
  sin animación.
- [x] RNF-2: durante la animación, guardar otra sesión responde de inmediato y el valor
  final mostrado es correcto.
- [x] RNF-4: con almacenamiento no disponible, los contadores en 0 sin animación.
- [x] Consola sin errores y localStorage del usuario intacto tras la auditoría.
- [x] Todos los RF/RNF verificados y `MEMORY.md` actualizado.

## Dudas abiertas
- Ninguna tras la revisión QA: glosados traspaso, pop y acción; acotado el instante de
  comparación; cerrada la lista de disparos (RF-11); enmendada la spec 002 (ver Relación
  con la spec 002); y añadidos 8 casos límite de interrupción y concurrencia.
- Decisiones de diseño **ratificadas por el usuario** (3 alternativas evaluadas en cada
  caso; elegida la opción 1): (a) guardado durante vuelo → termina sin relanzar, igual que
  la 002 (RF-3); (b) carrera semana/mes + guardado → manda el resultado neto de la única
  actualización (caso límite; en la 2.ª revisión QA se describió también el orden de los
  dos disparos); (c) escritorio ≥ 1024 px (RNF-3). Ya están aplicadas en el texto de esta
  spec.
- 2.ª revisión QA (12 correcciones, decisión del usuario en las 12): definido "valor
  mostrado" en vuelo; excepción de RF-3 y decisión por contador en RF-1; RF-4 cancela
  traspaso o pop; excepción del héroe en RF-10; repintados sin acción no cortan vuelos
  (RF-11); RNF-3 acotado a los dos checkpoints; carrera de periodo descrita por órdenes y
  citando RF-11; estado final (no secuencia) en vuelo interrumpido; caso de periodo
  reescrito con lo que realmente baja; reset durante el pop cubierto; y pop ×1,15 sin
  recorte en multi-cifra.
