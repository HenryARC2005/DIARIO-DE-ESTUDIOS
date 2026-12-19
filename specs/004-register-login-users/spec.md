# Spec 004 — Registro e inicio de sesión de usuarios

Estado: implementada

## Contexto y objetivo
Hasta ahora la app es de usuario único: todo el historial, racha, mapa de calor y
métricas viven en un único espacio sin distinción de quién los creó. Cuando varias
personas comparten la misma PC, cada una ve y borra el trabajo de las demás, y nadie
tiene su propio historial. Se quiere añadir cuentas con registro e inicio de sesión para
que cada persona solo vea y gestione sus propios datos de estudio.

## Usuarios
- Varios estudiantes que comparten una misma PC (casa, escuela, biblioteca).
- Cada uno quiere su propio historial, rachas y mapa de calor sin que otros lo vean ni
  lo modifiquen.

## Historias de usuario
- HU-1: Como usuario de la PC compartida, quiero registrar mi propio usuario con un PIN
  para que los demás no abran mi cuenta si no conocen mi PIN.
- HU-2: Como usuario, quiero iniciar sesión con mi nombre y PIN para ver mi historial,
  mis rachas y mi mapa de calor tal como los dejé.
- HU-3: Como usuario, quiero un botón de «Cerrar sesión» para dejar mi cuenta cerrada
  cuando me levante de la PC.
- HU-4: Como usuario que olvidó su PIN, quiero poder eliminar mi cuenta escribiendo una
  frase de confirmación para no bloquear la PC para siempre (aunque mi cuenta anterior
  y sus datos se pierdan).

## Definiciones
- **Cuenta**: par nombre + PIN de 4 dígitos que identifica a una persona. El nombre:
  no vacío tras recortar espacios, máximo 30 caracteres, compuesto solo por letras,
  números, espacios y los caracteres `._-` (sin emojis ni símbolos); y **único en la
  PC** comparando sin distinguir mayúsculas/minúsculas ni espacios exteriores («Ana»,
  «ANA» y « Ana » son el mismo nombre).
- **PIN**: clave de exactamente 4 dígitos numéricos (0-9). No admite letras ni espacios.
  No es único entre cuentas: dos cuentas pueden compartir PIN y se permiten PINs
  degenerados (`0000`, `1111`).
- **Sesión iniciada**: estado en el que una cuenta está abierta y la app muestra sus
  datos. Comienza al registrarse o al iniciar sesión correctamente; termina al pulsar
  «Cerrar sesión» o al eliminar la cuenta que tiene la sesión abierta (RF-11).
- **Historial / datos de una cuenta**: las sesiones de estudio registradas (fecha, tema,
  minutos) y todo lo que de ellas se deriva (racha actual, mejor racha, minutos de la
  semana, días del mes, mapa de calor, lista).
- **Aislamiento**: cada sesión iniciada solo ve y solo puede crear, modificar o borrar
  los datos de su propia cuenta, con la única excepción de eliminar una cuenta
  escribiendo su nombre y la frase de confirmación (RF-11), que es una acción explícita
  de borrado y no una lectura o modificación encubierta.
- **Pantalla de acceso**: la vista que ofrece registro, inicio de sesión y restablecer;
  es lo único visible cuando no hay sesión iniciada.
- **Eliminar cuenta («restablecer el PIN»)**: acción de borrar una cuenta con todos sus
  datos mediante la frase de confirmación. Los textos de la interfaz y los requisitos
  usan «eliminar cuenta»; la expresión «restablecer el PIN» significa siempre esto.
- **Frase de confirmación**: texto exacto que debe escribirse para eliminar una cuenta:
  `ELIMINAR MI CUENTA` (sensible a mayúsculas, con `trim()` de los extremos; decisión
  del usuario en la aprobación de esta spec).

## Requisitos funcionales
- RF-1: CUANDO el usuario envía el formulario de registro con un nombre válido y un PIN
  de exactamente 4 dígitos numéricos que aún no esté en uso, EL SISTEMA crea la cuenta,
  la deja como sesión iniciada y asocia a ella todos los datos que se guarden a partir
  de ese momento. SI el almacenamiento no está disponible, ENTONCES no simula el éxito y
  muestra un error en español.
- RF-2: SI el nombre está vacío o solo contiene espacios, supera los 30 caracteres,
  contiene caracteres fuera de la lista permitida (letras, números, espacios y `._-`),
  o el PIN no tiene exactamente 4 dígitos numéricos, ENTONCES EL SISTEMA no crea ninguna
  cuenta, no inicia sesión y muestra un mensaje de error **por cada campo incorrecto**,
  en español, debajo de ese campo.
- RF-3: SI al registrarse el nombre ya pertenece a otra cuenta (comparación sin
  distinguir mayúsculas/minúsculas ni espacios exteriores), ENTONCES EL SISTEMA no crea
  la cuenta, no inicia sesión y muestra un mensaje de error en español.
- RF-4: CUANDO el usuario envía un nombre existente acompañado del PIN correcto de esa
  cuenta, EL SISTEMA inicia sesión con dicha cuenta. SI el almacenamiento no está
  disponible, ENTONCES no simula el éxito y muestra un error en español.
- RF-5: SI el nombre no corresponde a ninguna cuenta o el PIN no coincide con el de esa
  cuenta, ENTONCES EL SISTEMA no inicia sesión y muestra un único mensaje de error en
  español que no revela cuál de los dos datos es el incorrecto.
- RF-6: SI no hay ninguna sesión iniciada, ENTONCES EL SISTEMA muestra únicamente la
  pantalla de acceso (registro, inicio de sesión y restablecer) y oculta por completo la
  parte de la app que presenta datos de estudio; nada de esos datos es visible ni
  interactuable **en la interfaz** en ese estado.
- RF-7: MIENTRAS haya una sesión iniciada, EL SISTEMA permite el acceso directo a la
  cuenta sin volver a pedir el PIN, incluso tras recargar la página o cerrar y volver a
  abrir el navegador.
- RF-8: CUANDO el usuario pulsa «Cerrar sesión», EL SISTEMA termina la sesión, vuelve a
  mostrar la pantalla de acceso (RF-6) y conserva los datos de la cuenta intactos.
- RF-9: MIENTRAS haya una sesión iniciada, EL SISTEMA muestra y permite crear, modificar
  o eliminar únicamente los datos de la cuenta activa; ningún dato de otra cuenta
  aparece en pantalla ni es alterado por ninguna acción del usuario (guardar sesión,
  «Eliminar todo», etc.). La única acción que elimina datos de una cuenta distinta es la
  eliminación explícita con frase de confirmación (RF-11), que exige escribir el nombre
  de la cuenta afectada.
- RF-10: CUANDO el usuario confirma «Eliminar todo» con una sesión iniciada, EL SISTEMA
  borra exclusivamente los datos de la cuenta activa y deja intactos los de cualquier
  otra cuenta.
- RF-11: CUANDO el usuario envía el formulario de eliminación de cuenta con un nombre y
  escribe exactamente la frase de confirmación indicada, EL SISTEMA elimina esa cuenta
  con todos sus datos; SI esa cuenta tenía la sesión iniciada, ENTONCES la sesión termina
  y se muestra la pantalla de acceso. SI la frase no coincide o el nombre no corresponde
  a ninguna cuenta, ENTONCES EL SISTEMA no elimina nada y muestra un mensaje de error
  en español.
- RF-12: EL SISTEMA **nunca lee ni cede** el historial guardado antes de esta spec:
  todas las cuentas arrancan sin sesiones registradas, sin importar cuántas veces se
  abra la app (decisión explícita del usuario; ver Dudas abiertas).

## Requisitos no funcionales
- RNF-1: EL SISTEMA mantiene la pantalla de acceso y la app operables sin scroll
  horizontal y con todos los controles visibles, verificados en escritorio (ancho
  ≥ 1024 px) y en móvil de 375 px, también con un nombre de 30 caracteres.
- RNF-2: EL SISTEMA realiza cero peticiones de red: registro, inicio de sesión y todo el
  funcionamiento de la app siguen operando con la página abierta por doble clic y sin
  conexión a internet.
- RNF-3: todos los mensajes de la pantalla de acceso (errores de registro, de acceso, de
  la frase de confirmación y avisos) se muestran en español.
- RNF-4: MIENTRAS el usuario escribe su PIN, EL SISTEMA no deja los 4 dígitos visibles
  en pantalla; el campo no ofrece ni conserva autocompletado (`autocomplete="off"`);
  además, el PIN nunca se muestra en ningún mensaje de error ni en la interfaz una vez
  creado.

## Casos límite
- Registro con nombre duplicado en distinta capitalización o con espacios exteriores
  («Ana» / «ANA» / « Ana »): rechazado por RF-3.
- Registro con nombre vacío o compuesto solo por espacios: rechazado por RF-2.
- Registro con nombre de más de 30 caracteres o con caracteres no permitidos (emoji,
  símbolos): rechazado por RF-2.
- Registro con nombre y PIN ambos inválidos: dos mensajes de error, uno por campo
  (RF-2).
- Registro con PIN de 3 o 5 dígitos, con letras o con espacios: rechazado por RF-2.
- PIN degenerado (`0000`, `1111`) o compartido entre cuentas: **permitido** (Definiciones).
- Doble envío del registro (Enter rápido o doble clic): la cuenta ya se creó en el
  primer envío; el segundo falla por nombre duplicado (RF-3) y no crea cuentas fantasma
  ni duplica la sesión.
- Intento de acceso con nombre inexistente y con nombre existente + PIN erróneo: el
  mismo mensaje de error en ambos casos (RF-5), sin indicar qué dato falló.
- Acceso repetido o doble clic en «Iniciar sesión» con credenciales válidas: una sola
  sesión iniciada, sin efectos duplicados.
- Recarga de la página con sesión iniciada: se entra directo sin pedir PIN (RF-7).
- Cerrar sesión y volver a entrar: la cuenta conserva sus datos; otra cuenta distinta
  en la misma PC no los ve nunca (RF-8, RF-9).
- Dos cuentas en la misma PC, una tras otra: la segunda arranca viendo solo lo suyo;
  «Eliminar todo» de una no toca a la otra (RF-10).
- «Eliminar todo» sin sesión iniciada: no es alcanzable (RF-6 oculta la app).
- Eliminar cuenta con frase correcta: la cuenta desaparece con sus datos y se puede
  registrar una cuenta nueva con el mismo nombre (RF-11).
- Eliminar cuenta con frase errónea o a medias: no se borra nada (RF-11).
- Eliminar cuenta con nombre inexistente y frase correcta: no se borra nada y se
  muestra un error en español (RF-11).
- Eliminar la cuenta que tiene la sesión iniciada: la sesión termina y se vuelve a la
  pantalla de acceso; el resto de cuentas intactas (RF-11).
- PC en cero (sin cuentas) con el formulario de restablecer visible: al no existir
  ninguna cuenta, produce el error de «nombre inexistente» sin borrar nada (RF-11).
- Almacenamiento lleno o escritura que falla a mitad de uso: mensaje de error en
  español, sin simular el éxito; la interfaz refleja lo último leído con éxito (RF-1,
  RF-4).
- Almacenamiento no disponible (modo privado, permisos): conservar la degradación
  actual — la pantalla de acceso no simula un inicio de sesión exitoso que luego no
  tendría dónde guardar sus datos (RF-1, RF-4).
- Varias pestañas abiertas a la vez: cada pestaña pinta su estado al recargar; no hay
  sincronización en vivo entre pestañas (Fuera de alcance).
- Usuario con el historial previo a esta spec: ese historial no aparece en ninguna
  cuenta nueva (RF-12); la PC queda en cero hasta que cada quien registre sus sesiones.
- PIN olvidado en la única cuenta de la PC: eliminar la cuenta es la única salida y
  elimina sus datos (RF-11) — asumido y aceptado en la decisión 4 de la ronda de
  preguntas.

## Fuera de alcance
- Estadísticas nuevas por materia u horas dedicadas por tema (la lista de sesiones ya
  muestra tema y minutos por cuenta).
- Archivo de recuperación o exportar/importar datos para no perder una cuenta.
- Bloqueo de cuenta tras intentos fallidos repetidos de PIN.
- Gestión de cuentas desde dentro de la app (cambiar PIN, renombrar o borrar cuentas
  sin la frase de confirmación).
- Recuperación de una cuenta eliminada (una vez borrada, sus datos no vuelven).
- Perfiles con avatar, correo electrónico, preguntas de seguridad o permisos/admin.
- Sincronización entre PCs, navegadores **o pestañas**: cada pestaña pinta su estado al
  recargar y, ante escrituras concurrentes desde dos pestañas, gana la última.
- Cambios en el comportamiento de las animaciones, el mapa de calor o el cálculo de
  rachas más allá de mostrarlos por cuenta.

## Criterios de finalización
- [x] `node --test` en verde con toda la lógica **pura** de registro, acceso, aislamiento
  y eliminación de cuenta cubierta por tests rojo→verde; la capa de almacenamiento y el
  arranque quedan cubiertos por la verificación en vivo declarada en el plan.
- [x] Verificación en vivo: registro válido e inválidos (RF-1, RF-2, RF-3), acceso
  correcto e incorrecto (RF-4, RF-5) y mensajes en español, uno por campo cuando
  corresponde.
- [x] RF-6 comprobado: sin sesión, solo se ve la pantalla de acceso y ningún dato de
  estudio es visible ni interactuable en la interfaz.
- [x] RF-7 comprobado: recarga y reapertura del navegador entran directo a la cuenta.
- [x] RF-8 comprobado: «Cerrar sesión» vuelve a la pantalla de acceso con los datos
  intactos.
- [x] RF-9 y RF-10 comprobados con dos cuentas: cada una solo ve lo suyo y «Eliminar
  todo» de una deja intacta a la otra.
- [x] RF-11 comprobado: frase correcta elimina la cuenta (y cierra la sesión si era la
  activa); frase incorrecta o nombre inexistente no borran nada.
- [x] RF-12 comprobado: el historial previo no aparece en ninguna cuenta.
- [x] RNF-1 verificado en escritorio ≥1024 px y móvil 375 px (con nombre de 30
  caracteres); RNF-2 sin conexión; RNF-4 con PIN oculto y sin autocompletado.
- [x] Consola sin errores y, **tras la verificación en vivo, las cuentas de prueba se
  eliminan y el estado previo del localStorage queda restaurado** (principio 5);
  `MEMORY.md` actualizado.

## Dudas abiertas
- Ninguna: la spec fue **aprobada por el usuario** el 18/12/2026 con las tres
  decisiones ya aplicadas en el texto:
  1. **Enmienda del principio 5 ratificada**: RF-12 (arranque en cero, historial
     actual no cedido a ninguna cuenta) aprobada de forma explícita; la enmienda se
     reflejó también en `docs/constitution.md`.
  2. **Frase de confirmación** (RF-11 y Definiciones): `ELIMINAR MI CUENTA`.
  3. **Mensaje único de acceso** (RF-5): un solo mensaje en español para «nombre
     inexistente» y «PIN incorrecto», sin revelar cuál falla.
- Revisión QA del 18/12/2026 (32 hallazgos, resueltos todos con la opción recomendada
  y decisión delegada en el revisor): definidos `trim()` y límites del nombre (RF-2,
  Definiciones), mensaje por campo (RF-2), identificación de la cuenta a eliminar y
  cierre de sesión al eliminarla (RF-11), redacción verificable de RF-12, salvedad de
  almacenamiento (RF-1, RF-4), enumeración de RF-9 acotada, «manipular» limitado a la
  interfaz (RF-6), autocompletado del PIN (RNF-4), multi-pestaña fuera de alcance,
  terminología unificada «eliminar cuenta» y HU-1/HU-4 ajustadas a lo que la spec
  garantiza de verdad.
- Decisión ya aceptada en la ronda de preguntas (se mantiene registrada): la sesión
  dura hasta pulsar «Cerrar sesión»; queda fuera de alcance el cierre automático por
  inactividad.
