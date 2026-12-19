# Tasks 004 — Registro e inicio de sesión de usuarios

> Fuente: `spec.md` (implementada) + `plan.md`. 10 tareas, en orden de dependencia.
> Ritmo por tarea: tests en rojo → código → `node --test` en verde → marcar → parar.

- [x] **T1. Funciones puras de identidad y validación.** Implementar en `app.js`
  `normalizeName` (trim + minúsculas), `isValidName` (no vacío tras trim, ≤ 30
  caracteres, solo letras/números/espacios/`._-`), `isValidPin` (exactamente 4
  dígitos) y `findAccount`, con sus tests en `tests/app.test.js`. RF-2, RF-3
- Hecho cuando: `node --test` en verde cubriendo nombre vacío, solo espacios, con
  mayúsculas, de más de 30 caracteres, con caracteres no permitidos (emoji/símbolo),
  PIN de 3/4/5 dígitos, con letras, con espacios y `0000` válido.

- [x] **T2. Función pura de registro.** `registerAccount(cuentas, name, pin)` →
  `{ ok, cuentas, error }`: valida (RF-2), rechaza duplicado sin distinguir
  mayúsculas (RF-3) y crea la cuenta sin tocar a las demás (RF-1). Tests primero.
  RF-1, RF-2, RF-3
- Hecho cuando: `node --test` en verde: registro válido devuelve `ok` con la cuenta
  nueva; nombre vacío/PIN inválido/duplicado (exacto y con distinta capitalización)
  devuelven `ok: false` con error en español; las cuentas previas quedan intactas.

- [x] **T3. Funciones puras de acceso y de sesión.** `login(cuentas, name, pin)` con
  error ÚNICO idéntico para «nombre inexistente» y «PIN incorrecto» (RF-5) y
  `resolveSession(cuentas, activa)` → `'acceso' | 'app'` (RF-6, RF-7, RF-8). Tests
  primero. RF-4, RF-5, RF-6, RF-7, RF-8
- Hecho cuando: `node --test` en verde: login correcto devuelve el nombre
  normalizado; los dos fallos devuelven la MISMA cadena de error; `resolveSession`
  da `'acceso'` sin activa, con activa inexistente o sin cuentas, y `'app'` con
  activa válida.

- [x] **T4. Capa de almacenamiento y arranque de vistas.** En `app.js`:
  `leerCuentas`/`guardarCuentas` (clave `diario-estudio-cuentas`) y
  `leerActiva`/`guardarActiva`/`borrarActiva` (clave `diario-estudio-activa`), todo
  con `try/catch`; y el arranque que llama a `resolveSession` y conmuta las vistas.
  La clave `diario-estudio-sesiones` NO se lee ni se borra (RF-12). RF-6, RF-7,
  RF-12
- Hecho cuando: en vivo con MCP: con la clave vieja presente y sin cuentas, al abrir
  aparece SOLO la pantalla de acceso; registrándose, la app queda visible con lista
  vacía (no aparece el historial previo); recargando con sesión activa se entra
  directo sin pedir PIN. Consola sin errores.
  *Nota T4 (18/12/2026): verificado lo alcanzable ahora — capa de almacenamiento
  (11 tests + vivo en contexto aislado), RF-12 (clave vieja ignorada e intacta byte a
  byte), consola limpia y `initViews` sin caídas con el guardia de elementos
  ausentes. Los controles visibles de este «cuando» (pantalla de acceso visible,
  registro, recarga) se cierran en T5/T6 y T10, porque la pantalla y el cableado
  llegan en esas tareas. Nombres en inglés (`loadAccounts`…) por constitución §6.*

- [x] **T5. Pantalla de acceso en HTML y CSS.** Añadir en `index.html` la sección de
  acceso (formularios de registro, inicio de sesión y eliminar/restablecer cuenta,
  cada uno con su `<p class="error">` con `role="alert"` y un mensaje **por campo
  incorrecto**), el campo PIN
  (`type="password" maxlength="4" inputmode="numeric" autocomplete="off"`) y el
  contenedor ocultable del contenido de la app; en `styles.css`, estilo dark mode +
  responsive 375 px / ≥1024 px. RF-6, RNF-1, RNF-3, RNF-4
- Hecho cuando: verificado en vivo: sin sesión solo se ve el acceso; sin scroll
  horizontal a 375 px ni a ≥1024 px con todos los controles visibles (también con un
  nombre de 30 caracteres); todos los textos de la pantalla de acceso en español; los
  dígitos del PIN no se ven mientras se teclean y el campo no ofrece autocompletado.
  *Nota T5 (18/12/2026): verificado lo alcanzable hoy — a 390 px sin scroll
  horizontal, pantalla de acceso sola con la app oculta (sin destello), 3 formularios,
  6 `role="alert"`, frase visible, PIN `password`+`maxlength 4`+`autocomplete off`+`inputmode numeric`, consola limpia y captura en móvil. Pendiente de cerrar en
  T10: 375 px exacto (resize_page no baja de ~490 px; usar Puppeteer), ≥1024 px y el
  caso del nombre de 30 caracteres.*
  *Refinamiento T6 (18/12/2026): el formulario de acceso usa un único mensaje general
  `#login-error` (RF-5 manda mensaje único) — se retiraron los `<p>` por campo de
  login (`login-name-error`/`login-pin-error`, que jamás se pintaban y reservaban
  hueco), los dos inputs apuntan `aria-describedby` a ese mensaje y el test de
  estructura actualiza su lista de ids (sigue siendo 6 mensajes con `role="alert"`).*

- [x] **T6. Cableado de registro e inicio de sesión.** Handlers de submit en
  `app.js`: errores por campo en español (RF-2), duplicado (RF-3), registro que crea
  + activa sesión + pinta la app vacía (RF-1), login correcto que pinta las sesiones
  de esa cuenta (RF-4) e incorrecto con el mensaje único (RF-5). RF-1, RF-2, RF-3,
  RF-4, RF-5
- Hecho cuando: en vivo: registro válido entra a la app; registro con nombre vacío,
  PIN de 3 dígitos y nombre duplicado muestran su error y no crean nada; login con
  PIN mal y con nombre inexistente muestran EXACTAMENTE el mismo mensaje; doble clic
  en «Iniciar sesión» no duplica efectos. `node --test` sigue en verde.
  *Nota T6 (18/12/2026): verificado en vivo (contexto aislado, 7 escenarios): todo
  lo anterior ✓ + error por campo (vacío → nombre; PIN 3 dígitos → PIN), duplicado
  « aNA » sin crear nada, PIN limpio al entrar a la app, doble envío idempotente y
  la clave vieja jamás creada (RF-12); consola limpia en prueba y en el perfil real
  recargado. Lógica de flujo en `processRegister`/`processLogin` (puras, con la
  persistencia inyectada como callback: decisión 9) + mensajes generales
  `#register-error`/`#login-error` añadidos al HTML. `updateUI()` pasa a leer SOLO
  las sesiones de la cuenta activa (`getVisibleSessions`) → **hasta T7 el formulario
  de sesiones sigue escribiendo en la clave vieja y hasta T8 «Eliminar todo» la
  borra** (reorientados en esas tareas).
  *Revisión T6 (18/12/2026, las 3 decisiones quedan cerradas): (1) el callback de
  persistencia se MANTIENE (decisión 9 del plan) y su rama de fallo quedó verificada
  EN VIVO con la escritura bloqueada: registro → «No se pudo guardar la cuenta…»
  sin crear nada (RF-1) y login → «No se pudo iniciar sesión…» sin activar sesión
  (RF-4), con restauración y éxito posterior; (2) `<p>` por campo de login retirados
  (RF-5 = mensaje único, ver nota en T5); (3) estado interino verificado en vivo:
  guardar una sesión escribe en la clave vieja y no se pinta (contador «0 sesiones»),
  y «Eliminar todo» está **deshabilitado** mientras la cuenta no tenga sesiones → el
  riesgo de tocar la clave latente solo existe entre T7 y T8: cerrarlo en ese orden.*

- [x] **T7. Guardado de sesiones por cuenta (aislamiento).** Función pura
  `addSessionToAccount(cuentas, nombreActivo, sesion, hoy)` (fechas solo por
  parámetro) + reorientar el submit del formulario de sesiones para que escriba en la
  cuenta activa y haga `updateUI` con SUS sesiones. Tests primero. RF-9
- Hecho cuando: `node --test` en verde: añadir a la cuenta activa deja las demás
  cuentas byte idénticas y no cambia nada si el nombre activo no existe; en vivo, con
  dos cuentas, guardar una sesión en B no cambia nada de A (rachas, chips y heatmap de
  A intactos al volver).
  *Nota T7 (18/12/2026): `addSessionToAccount` valida en 3 pasos — sin cuenta activa
  («No hay sesión iniciada.»), sesión inválida («La sesión no es válida.») y fecha > hoy
  («La fecha no puede ser futura.»: uso del parámetro `hoy`, principio 3) — y es
  inmutable (array nuevo; solo se sustituye el objeto de la cuenta activa, el resto
  queda con la MISMA referencia). El handler ya NO toca la clave vieja: escribe con
  `saveAccounts` y si la escritura falla no simula el éxito (el formulario queda para
  reintentar). Verificado en vivo con dos cuentas: A con 2 sesiones (75 min) → B con 1
  (20 min) → vuelta a A con login real → lista, racha, chips y heatmap de A idénticos
  byte a byte, sin rastro de B en pantalla, clave vieja jamás creada y consola limpia.
  Ojo: aún no existe «Cerrar sesión» (T9), así que el cambio de cuenta en la prueba se
  hizo borrando la clave activa a mano.*

- [x] **T8. «Eliminar todo» aislado por cuenta.** Función pura
  `clearAccountData(cuentas, nombreActivo)` + reorientar el botón (sigue con
  `confirm()` nativo) para vaciar solo la cuenta activa, sin `removeItem` global.
  Tests primero. RF-10
- Hecho cuando: `node --test` en verde: vacía solo la activa, las demás conservan sus
  sesiones y es idempotente; en vivo, «Eliminar todo» en B deja A con sus datos y la
  clave vieja `diario-estudio-sesiones` sigue intacta.
  *Nota T8 (18/12/2026): `clearAccountData` devuelve un array nuevo donde solo la
  cuenta activa pasa a `sessions: []` (las demás conservan la MISMA referencia); sin
  activa válida devuelve el array intacto (misma referencia) y es idempotente. El
  botón (`#clear-btn`) sigue con `confirm()` nativo y ya NO hace `removeItem` de la
  clave vieja: escribe con `saveAccounts` (escritura fallida → aviso en consola y sin
  éxito aparente). Esto CIERRA el riesgo sobre la clave latente documentado en T6/T7:
  `app.js` ya no tiene ningún `removeItem(STORAGE_KEY)` en los flujos. Verificado en
  vivo: confirm falso → nada cambia; borrar en Ana → «0 sesiones», racha 0, botón
  deshabilitado, cuenta sigue presente; borrar en Luis dejando a Ana con 1 sesión →
  Ana intacta byte a byte en disco y al volver con login real; clave vieja jamás
  creada; consola limpia.
  *Ampliación T8 (19/12/2026, cabo suelto cerrado): `loadSessions`/`saveSessions` y
  la constante `STORAGE_KEY` fueron RETIRADOS — sin llamadores en la UI desde T7/T8
  eran código muerto y eran lo único que aún leía/escribía la clave latente. Fuera
  también su suite (7 tests que probaban ese código: filtrado de corruptos + tests de
  degradación de esas dos funciones); `isStorageAvailable` se mantiene (la usa
  `updateUI`). `node --test` → 130/130 (25 suites). Protección equivalente: la clave
  vieja ya no se consulta (RF-12) y `calculateHeatMapData` sigue filtrando con
  `isValidSession`.*

- [x] **T9. Cerrar sesión y eliminar cuenta («restablecer PIN»).** Botón «Cerrar
  sesión» (borra la activa y vuelve al acceso con datos intactos, RF-8) + función pura
  `resetAccount` (frase exacta `ELIMINAR MI CUENTA` + nombre existente → borra la
  cuenta y cierra su sesión si era la activa; frase errónea o nombre inexistente → no
  borra nada, RF-11) + formulario de eliminación cableado. Tests primero. RF-8, RF-11
- Hecho cuando: `node --test` en verde (frase exacta, errónea, a medias, nombre
  inexistente, nombre reutilizable tras borrar); en vivo: cerrar sesión vuelve al
  acceso y reentrar conserva los datos; frase correcta elimina la cuenta y permite
  registrar ese nombre de nuevo; eliminar la cuenta activa devuelve al acceso; frase
  incorrecta muestra error y NO borra nada.
  *Nota T9 (19/12/2026): `resetAccount(cuentas, name, frase, fraseEsperada)` es
  inmutable (array nuevo; en fallo devuelve MISMA referencia = cero cambios) con
  `campo` ('frase'|'nombre') para pintar el error en su hueco; `FRASE_ELIMINAR` se
  acepta con `trim()` en extremos pero sensible a mayúsculas (decisión 6).
  `processReset(cuentas, nombre, frase, guardar)` sigue la decisión 9 (persistencia
  inyectada): escritura fallida → error en español sin éxito aparente. «Cerrar
  sesión» (`#logout-btn`, type=button) solo llama `clearActiveAccount()` +
  `initViews()` — nunca toca cuentas; la cabecera pinta `#account-name`. Errores por
  campo: frase → `#reset-phrase-error`, nombre → `#reset-name-error`, escritura →
  `#reset-error`; éxito → `#reset-ok` «Cuenta eliminada.» (huecos con
  `role="alert"`; `paintAccessErrors` ampliada con guarda `if (el)`).
  **Bug encontrado en vivo y corregido**: se pintaba `${prefijo}-frase-error` cuando
  el id real es `reset-phrase-error` → el guarda lo saltaba en silencio; test de
  regresión añadido (rojo → fix → verde). `node --test` → **144/144 (28 suites)**.
  Verificado en vivo (contexto aislado): registro → guardar sesión → cerrar sesión
  (datos byte a byte, `activa: null`) → reentrar (1 sesión, racha 1); frase
  incorrecta y nombre inexistente con cero cambios; frase exacta → «Cuenta
  eliminada.», `cuentas: []`, nombre reutilizable; cuenta activa eliminada → vuelve
  al acceso; consola limpia; clave vieja `diario-estudio-sesiones` jamás creada.*

- [x] **T10. Verificación final y memoria.** Batería completa de verificación del
  plan §7/§8: `node --test` completo, recarga con y sin sesión (RF-6/RF-7), flujo de
  dos cuentas (RF-9/RF-10), RF-12 (historial previo nunca aparece), móvil 375 px y
  escritorio ≥1024 px (RNF-1), Network vacío (RNF-2), mensajes en español (RNF-3),
  PIN oculto (RNF-4), consola limpia, localStorage sin datos demo; marcar criterios
  de la spec y actualizar `MEMORY.md`. RF-12, RNF-1, RNF-2, RNF-3, RNF-4
- Hecho cuando: todos los RF/RNF de la matriz del plan verificados, `node --test` en
  verde, consola sin errores, **cuentas de prueba eliminadas y estado previo del
  localStorage restaurado** (principio 5) y `MEMORY.md` actualizado (≤50 líneas,
  CRLF).
  *Nota T10 (19/12/2026): **6 tests nuevos primero** — estáticos: RF-12 (la clave
  vieja solo aparece en comentarios de `app.js`), RNF-2 (cero URLs ni APIs de red en
  `index.html`/`styles.css`/`app.js`, solo referencias locales relativas), RNF-3
  (inventario de 10 mensajes + 7 textos clave en español), RNF-4 (el PIN no se
  interpola en ninguna plantilla); composición dos cuentas sin DOM (registrar B →
  guardar en B → «Eliminar todo» en B → A intacta byte a byte) y doble envío del
  registro (segundo rechazado, sin cuenta fantasma). Pasaron a la **primera** —
  verifican comportamiento construido en T1–T9 — y el rojo no llegó tampoco en vivo:
  la batería no encontró defectos. `node --test` → **150/150 (30 suites)**.
  Batería en vivo (contexto aislado, pestaña cerrada al final): RF-12 con la clave
  vieja sembrada (arranque en cero; tras registrar, lista vacía y clave intacta
  byte a byte); RF-7 recarga con sesión → directo a la cuenta; RF-6 recarga sin
  sesión → solo acceso y app no interactuable; RF-9 A↔Luis cada una ve lo suyo;
  RF-10 «Eliminar todo» en Ana deja a Luis byte intacto; RF-1/2/3/4/5 en vivo (dos
  errores por campo en español, duplicado bajo el nombre, mensaje único idéntico
  «Nombre o PIN incorrectos.»); RNF-1 a 375 y 1024 px en acceso y app con nombre de
  30 caracteres (sin scroll horizontal, 0 controles fuera de pantalla); RNF-2 solo
  3 peticiones `file://` y recarga + guardado con emulación Offline; RNF-4
  `type="password"`, `autocomplete="off"` y PIN limpio tras registrar; consola
  limpia en toda la batería. Perfil real: `localStorage` con 0 claves (sin datos
  demo; nada que restaurar porque jamás se escribió). Criterios de finalización de
  `spec.md` marcados y `Estado: implementada`; `MEMORY.md` actualizado.*
