# Plan 004 — Registro e inicio de sesión de usuarios

Spec: `specs/004-register-login-users/spec.md` (aprobada por el usuario con enmienda del
principio 5; frase de confirmación `ELIMINAR MI CUENTA`; mensaje único de acceso).

## 1. Archivos que se crean o modifican

**Ningún archivo nuevo** (principio 1 de la constitución: solo `index.html`,
`styles.css`, `app.js`; y AGENTS.md: «pregunta antes: crear archivos nuevos»).

| Archivo | Acción | Responsabilidad | RF cubiertos |
|---|---|---|---|
| `index.html` | modifica | Añadir la **pantalla de acceso** (formulario de registro, formulario de inicio de sesión, formulario de restablecer PIN, cada uno con su contenedor de mensaje de error), el botón **«Cerrar sesión»** y el nombre de la cuenta activa en la cabecera. El contenido actual de la app (stats, heatmap, formulario de sesiones, lista) pasa a un contenedor que se muestra/oculta. | RF-6, RF-8, RF-11, RNF-1 |
| `styles.css` | modifica | Estilo de la pantalla de acceso en dark mode (slate #0f172a, acento ámbar #fbbf24), mensajes de error en español, estados de foco; responsive sin scroll horizontal a 375 px y ≥1024 px; reglas para el estado oculto del contenido de la app. | RNF-1, RNF-3 |
| `app.js` | modifica | (a) **funciones puras** de cuentas (registro, acceso, restablecer, aislamiento de datos); (b) **capa fina de almacenamiento** con `try/catch` (leer/guardar cuentas, leer/borrar sesión activa); (c) **cableado** de los tres formularios, «Cerrar sesión» y la conmutación de vistas; (d) el guardado de sesiones existente pasa a escribir en la cuenta activa. | Todos los RF y RNF |
| `tests/app.test.js` | modifica | Tests rojo→verde de todas las funciones puras nuevas, agrupados por RF. | RF-1…RF-12 (capa lógica) |
| `MEMORY.md` | modifica | Actualización al terminar (estado, decisiones con su por qué). | — |

Documental (al cerrar la spec, no es código): actualizar en `AGENTS.md` las secciones
«Datos» (hoy asume una única clave de sesiones) y «Reset total» (hoy dice
`removeItem(STORAGE_KEY)` global; con la 004 es por cuenta).

## 2. Modelo de datos (soporte de los RF)

| Clave localStorage | Formato | Uso | RF |
|---|---|---|---|
| `diario-estudio-cuentas` | JSON: `[{ name, pin, sessions: [{date, topic, minutes}] }]` | Todas las cuentas con sus sesiones dentro | RF-1, RF-9, RF-10 |
| `diario-estudio-activa` | string con el nombre normalizado de la cuenta abierta (ausente = sin sesión) | Persistencia de la sesión | RF-7, RF-8 |
| `diario-estudio-sesiones` (clave actual) | sin tocar | **No se lee, no se borra**: queda latente. RF-12 se cumple porque nunca se cede a ninguna cuenta | RF-12 |

Toda lectura/escritura envuelta en `try/catch` (principio 5). Si el almacenamiento no
está disponible, se conserva la degradación actual (caso límite de la spec).

## 3. Funciones puras nuevas (en `app.js`, sin DOM, sin localStorage, sin `new Date()` — principio 3)

```js
// ── identidad y validación ──
normalizeName(name)            → string      // trim + minúsculas: base de comparación única (RF-3)
isValidName(name)              → bool        // no vacío tras trim, ≤ 30 caracteres, solo letras/números/espacios/`._-` (RF-2)
isValidPin(pin)                → bool        // ¿exactamente 4 dígitos 0-9? (RF-2)
findAccount(cuentas, name)     → cuenta|null // búsqueda por nombre normalizado (RF-4)

// ── autenticación ──
registerAccount(cuentas, name, pin)
    → { ok, cuentas, error }                 // RF-1 crea; RF-2 valida; RF-3 rechaza duplicado
login(cuentas, name, pin)
    → { ok, nombre, error }                  // RF-4 OK; RF-5 error ÚNICO idéntico en los 2 fallos
resetAccount(cuentas, name, frase, fraseEsperada)
    → { ok, cuentas, error }                 // RF-11 frase exacta → borra cuenta; si no, error y nada borrado
resolveSession(cuentas, activa)
    → { estado: 'acceso'|'app', nombre }     // RF-6 sin activa → acceso; RF-7 con activa válida → app; RF-8 (activa=null)

// ── datos por cuenta (fechas SOLO por parámetro — principio 3) ──
addSessionToAccount(cuentas, nombreActivo, sesion, hoy)
    → { ok, cuentas, error }                 // RF-9 añade solo a la cuenta activa; 'hoy' lo pasa el
                                             // llamador y rechaza fechas futuras (principio 3)
clearAccountData(cuentas, nombreActivo)
    → cuentas                                // RF-10 vacía SOLO sessions de la cuenta activa
```

Las funciones puras existentes (racha, heatmap, chips) **no cambian**: reciben ahora
`sessions` de la cuenta activa en lugar del array global. Nueva fecha entrante siempre
desde `getTodayLocal()` (única fuente de verdad), nunca `toISOString()`.

## 4. Algoritmo en pseudocódigo

### Arranque (RF-6, RF-7, RF-12)
```
al cargar la página:
  cuentas = leerCuentas()        // try/catch → [] si no existe o falla
  activa  = leerActiva()         // try/catch → null
  vista = resolveSession(cuentas, activa)
  SI vista.estado == 'acceso':
      ocultar contenido de la app; mostrar pantalla de acceso        // RF-6
  ENTONCES:
      sesiones = sessions de la cuenta vista.nombre
      updateUI(sesiones); mostrar «Cerrar sesión» + nombre           // RF-7
  // la clave vieja jamás se consulta → el historial previo no aparece  // RF-12
```

### Registro (RF-1, RF-2, RF-3)
```
al enviar formulario de registro:
  SI !isValidName(nombre):  error «Escribe un nombre válido.» (vacío, >30 o caracteres no permitidos); parar  // RF-2
  SI !isValidPin(pin):      error «El PIN debe tener 4 dígitos.»; parar                                       // RF-2
  // los dos errores pueden mostrarse a la vez: uno por campo (RF-2)
  res = registerAccount(cuentas, nombre, pin)
  SI !res.ok: mostrar res.error (duplicado, en español); parar                       // RF-3
  cuentas = res.cuentas; guardarCuentas(cuentas)
  guardarActiva(normalizeName(nombre))                                               // RF-1
  conmutar a vista app; pintar vacía (updateUI con lista [])
```

### Iniciar sesión (RF-4, RF-5)
```
res = login(cuentas, nombre, pin)
SI !res.ok: mostrar res.error (mensaje ÚNICO «Nombre o PIN incorrectos.»); parar     // RF-5
guardarActiva(res.nombre); conmutar a vista app; updateUI(sesiones de esa cuenta)   // RF-4
```

### Guardar sesión con sesión iniciada (RF-9)
```
hoy = getTodayLocal()
res = addSessionToAccount(cuentas, activa, {date: hoy, topic, minutes}, hoy)
SI !res.ok: avisar en consola y parar        // sin sesión activa, sesión inválida o fecha futura
guardarCuentas(res.cuentas)                  // si la escritura falla: aviso en consola y parar (sin éxito aparente)
updateUI(sesiones de la cuenta activa)   // rachas/chips/heatmap se recalculan con esas sesiones
```

### Eliminar todo (RF-10)
```
confirm() nativo
cuentas = clearAccountData(cuentas, activa)   // SOLO la cuenta activa; NUNCA removeItem global
guardarCuentas(cuentas); updateUI([])         // animaciones existentes (specs 002/003) intactas
```

### Cerrar sesión (RF-8)
```
al pulsar «Cerrar sesión»:
  borrarActiva()                                  // try/catch
  conmutar a pantalla de acceso                   // RF-6
  // no se toca cuentas → los datos quedan intactos
```

### Restablecer PIN olvidado (RF-11)
```
al enviar formulario de restablecer (nombre + frase):
  SI frase.trim() != "ELIMINAR MI CUENTA":
      error «La frase no coincide. No se ha borrado nada.»; parar     // nada borrado
  ENTONCES:
      cuentas = resetAccount(cuentas, nombre, frase, "ELIMINAR MI CUENTA")
      guardarCuentas(cuentas); borrarActiva()
      volver a pantalla de acceso con aviso «Cuenta eliminada.»
      // el nombre queda libre para un registro nuevo (caso límite de la spec)
```

## 5. Cómo se pinta en la interfaz

- **Pantalla de acceso** (`<section>` nueva en `index.html`): bloques «Registrarse»
  (nombre + PIN + botón), «Iniciar sesión» (nombre + PIN + botón) y «Eliminar cuenta»
  (nombre + frase + botón). Cada formulario tiene un `<p class="error">` **por campo**
  para el mensaje en español (RF-2, RNF-3), vacío por defecto.
- **Conmutación de vistas**: con la propiedad `hidden` (sin librerías). Sin sesión →
  pantalla de acceso visible, `<main>` de la app oculto (RF-6); con sesión → al revés.
  Nunca se pinta la app a medias con sesión cerrada.
- **Campo PIN**: `<input type="password" maxlength="4" inputmode="numeric"
  autocomplete="off">` → los dígitos no se ven (RNF-4), el móvil abre teclado numérico
  y el navegador no ofrece autocompletado (RNF-4).
- **Cabecera**: junto al título, nombre de la cuenta activa + botón «Cerrar sesión»
  (visible solo con sesión iniciada; RF-8).
- **Estilos**: misma paleta dark mode y tipografía mono; la pantalla de acceso
  centrada, ancho máximo ~380 px; verificado sin scroll horizontal a 375 px y con todos
  los controles visibles a ≥1024 px (RNF-1).
- **Mensajes**: errores en rojo bajo el campo correspondiente; con `role="alert"` para
  que se anuncien (accesibilidad básica, sin dependencias).

## 6. Decisiones técnicas justificadas (con alternativa descartada)

1. **Dos claves nuevas (`cuentas` + `activa`) en lugar de reestructurar la clave
   actual `diario-estudio-sesiones`.** *Por qué*: la constitución exige clave fija y
   compatibilidad hacia atrás; reescribir la clave existente obligaría a migrar datos
   y arriesgaría perderlos. *Descartada*: envolver todo en la clave vieja (rompe el
   principio 5 y complica la migración sin aportar nada).
2. **La clave vieja queda LATENTE: no se lee ni se borra (RF-12).** *Por qué*: las 4
   sesiones dejan de mostrarse (decisión aprobada), pero siguen en disco por si el
   usuario las quiere recuperar — la constitución protege los datos del usuario.
   *Descartada*: `removeItem` de la clave vieja (destrucción irreversible; ganancia
   cero: no se lee, así que no estorba).
3. **PIN en texto plano dentro de la cuenta.** *Por qué*: sin dependencias no hay
   criptografía disponible, es una app didáctica y el acceso es local en una PC
   compartida (barrera entre compañeros, no seguridad contra atacantes con acceso al
   disco). *Descartada*: hash implementado a mano (miles de líneas de código difícil de
   explicar para un principiante, falso sentido de seguridad: 10.000 combinaciones se
   fuerzan al instante aunque estén hasheadas sin sal robusta).
4. **Comparación de nombres con `trim()` + minúsculas (`normalizeName`).** *Por qué*:
   la definición de la spec dice que «Ana» y «ANA» son el mismo nombre (caso límite
   RF-3). *Descartada*: comparación exacta (permitiría duplicados que la spec rechaza).
5. **Sesión activa en `localStorage`, no en memoria ni `sessionStorage`.** *Por qué*:
   RF-7 exige sobrevivir a recargas Y al cierre del navegador; `sessionStorage` muere
   al cerrar la pestaña y la memoria muere al recargar. *Descartada*: ambas (incumplen
   RF-7).
6. **Frase exacta `ELIMINAR MI CUENTA` con `trim()` y mayúsculas sensibles.** *Por
   qué*: decisión del usuario; el RF-11 pide «exactamente»; sin ñ ni acentos →
   tecleable en cualquier teclado. *Descartada*: insensible a mayúsculas (más permisivo
   de lo que pide el RF) y frases con caracteres especiales (barrera de tecleo).
7. **Todo en los 3 archivos existentes, pantalla de acceso como `<section>` en
   `index.html`.** *Por qué*: principio 1 (solo 3 archivos, `file://` sin servidor).
   *Descartada*: página `login.html` aparte (rompe el stack y obligaría a `localStorage`
   compartido con redirecciones imposibles en `file://` sin servidor).
8. **Todas las sesiones de cada cuenta dentro del array `cuentas` (un solo
   read/write).** *Por qué*: aislamiento atómico — RF-9/RF-10 se cumplen
   actualizando un solo objeto; una escritura parcial no puede dejar la cuenta a
   medias. *Descartada*: una clave por cuenta (`diario-estudio-sesiones:<nombre>`)
   (más claves que mantener sincronizadas, riesgo de claves huérfanas, más
   `try/catch`).
9. **Tests SOLO sobre funciones puras; almacenamiento verificado en vivo.** *Por
   qué*: principio 4 exige tests de lógica; la capa de `localStorage` es fino
   `try/catch` que en un test podría tocarse el almacenamiento real del usuario
   (principio 5: ninguna prueba deja datos ni altera los existentes). *Descartada*:
   tests que mockean `localStorage` (complejidad alta para cubrir 5 líneas de
   `try/catch`; la verificación en vivo con MCP lo cubre mejor).
10. **Nombre con lista de caracteres (letras, números, espacios, `._-`) y máximo 30
   caracteres (revisión QA).** *Por qué*: acota RNF-1 (controles visibles con cualquier
   nombre), evita emojis/símbolos que ensucian cabecera y lista, y es verificable en
   RF-2. *Descartada*: aceptar cualquier carácter solo con `maxlength` (dejaría entrar
   símbolos y `<script>`: el pintado seguro con `textContent` evita el riesgo técnico,
   pero no la legibilidad ni el límite de ancho).

## 7. Estrategia de tests con `node --test`

Tests primero (rojo) → código → `node --test` en verde → marcar tarea → parar. Suite
completa siempre verde antes de marcar cualquier `[x]` (principio 4). Los tests pasan
los datos por parámetro: **nunca tocan `localStorage` real** (principio 5).

| Grupo (archivo `tests/app.test.js`) | Casos | RF |
|---|---|---|
| `normalizeName` / `isValidName` / `isValidPin` | trim, mayúsculas, vacío, solo espacios, nombre >30 caracteres, caracteres no permitidos (emoji/símbolo), PIN de 3/4/5 dígitos, con letras, con espacios, `0000` válido | RF-2, RF-3 |
| `registerAccount` | válido → crea + queda activo; nombre vacío → error; PIN inválido → error; duplicado exacto → error; duplicado con distinta capitalización («Ana»/«ANA») → error; el resto de cuentas intactas | RF-1, RF-2, RF-3 |
| `login` | correcto → OK con nombre normalizado; nombre inexistente → error; PIN mal → error; **los dos errores son idénticos (misma cadena)** | RF-4, RF-5 |
| `resolveSession` | sin activa → `'acceso'`; activa válida → `'app'`; activa que ya no existe → `'acceso'`; sin cuentas → `'acceso'` | RF-6, RF-7, RF-8 |
| `addSessionToAccount` | añade a la cuenta activa; **las demás cuentas quedan byte idénticas**; nombre activo inexistente → sin cambios; sesión inválida o fecha futura > `hoy` → sin cambios | RF-9 |
| `clearAccountData` | vacía solo la activa; **las demás conservan sus sesiones**; doble ejecución idempotente | RF-10 |
| `resetAccount` | frase exacta → borra cuenta y sus sesiones, el resto intacto; frase errónea → error y **cero cambios**; frase a medias → error; tras borrar, el nombre se puede volver a registrar | RF-11 |
| composición (aislamiento) | dos cuentas con sesiones distintas: registrar B, guardar en B, «Eliminar todo» en B → A intacta (flujo completo sin DOM) | RF-9, RF-10, RF-12* |

\* RF-12 no tiene función (es la **ausencia** de lectura de la clave vieja): se verifica
con el test de arranque en vivo (MCP): con la clave vieja presente y cuentas vacías, la
app muestra la pantalla de acceso y, tras registrar, una lista vacía.

**Regresión y verificación en vivo** (MCP chrome-devtools, tras la suite verde):
1. `node --test` completo (63 actuales + nuevos).
2. Registro/acceso/restablecer/cerrar sesión en vivo; consola sin errores.
3. RF-6/RF-7: recarga del navegador con y sin sesión.
4. RF-9/RF-10 con dos cuentas creadas en vivo (y restaurar el estado previo al
   terminar: principio 5).
5. RNF-1 en 375 px y ≥1024 px; RNF-2 comprobando que no hay peticiones de red
   (pestaña Network); RNF-4 con el campo PIN.
6. **localStorage del usuario intacto** tras la auditoría (nada de datos demo).

## 8. Cobertura de RF (matriz resumen)

| RF | Función(s) pura(s) | Pintado en interfaz | Tests |
|---|---|---|---|
| RF-1 | `registerAccount`, `normalizeName` | Formulario registro → vista app | ✔ grupo registro |
| RF-2 | `isValidName`, `isValidPin` | Error por campo en español | ✔ validaciones |
| RF-3 | `registerAccount` (+`findAccount`) | Error de duplicado | ✔ registro |
| RF-4 | `login` | Vista app con sus datos | ✔ login |
| RF-5 | `login` | Mensaje único de error | ✔ login (igualdad de cadenas) |
| RF-6 | `resolveSession` | Oculta `<main>`, muestra pantalla acceso | ✔ resolveSession |
| RF-7 | `resolveSession` + `leerActiva` | Arranque directo en la app | ✔ resolveSession + vivo (recarga) |
| RF-8 | `borrarActiva` + `resolveSession` | Botón «Cerrar sesión» → pantalla acceso | ✔ resolveSession + vivo |
| RF-9 | `addSessionToAccount` | updateUI solo con sesiones de la activa | ✔ aislamiento |
| RF-10 | `clearAccountData` | «Eliminar todo» actual (confirm + updateUI) | ✔ aislamiento |
| RF-11 | `resetAccount` | Formulario restablecer + aviso | ✔ resetAccount |
| RF-12 | (ausencia de lectura) | Historial previo nunca aparece | vivo (MCP) |
| RNF-1 | — | CSS responsive acceso/app | vivo 375/1024 |
| RNF-2 | — | Cero red (todo local) | vivo Network vacío |
| RNF-3 | — | Todos los mensajes en español | revisión de textos + vivo |
| RNF-4 | — | `type="password"` + maxlength | vivo |

## 9. Orden de implementación propuesto (para `tasks.md` después)

1. Funciones puras de identidad/validación + tests (RF-2, RF-3).
2. `registerAccount` / `login` / `resolveSession` + tests (RF-1, RF-4, RF-5, RF-6, RF-7).
3. Capa de almacenamiento (cuentas + activa) con `try/catch` + arranque (RF-7, RF-12).
4. Pantalla de acceso en `index.html` + `styles.css` + cableado (RF-6, RNF-1, RNF-3, RNF-4).
5. `addSessionToAccount` / `clearAccountData` + tests y reorientado del guardado/reset (RF-9, RF-10).
6. «Cerrar sesión» (RF-8) + `resetAccount` + formulario restablecer (RF-11).
7. Verificación en vivo completa (matriz §8) + `MEMORY.md`.

Cada tarea: tests en rojo → código → `node --test` verde → marcar → parar.
