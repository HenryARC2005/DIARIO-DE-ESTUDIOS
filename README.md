# 📚 Mi Diario de Estudio

Es una aplicación web estática que sirve para registrar sesiones de
estudio (fecha, tema y minutos) y mantener la motivación a través de la **racha de días
seguidos**: el número de días consecutivos en los que has estudiado al menos una vez. Está pensada para un caso de uso real:
**varias personas que comparten la misma PC** (casa, escuela, biblioteca) y que quieren
cada una su propio historial, sus rachas, sin que los demás los vean
ni los borren. Para eso, desde la spec 004 la app dispone de **cuentas con PIN de 4
dígitos**: registro, inicio de sesión, «Cerrar sesión» y eliminación de cuenta mediante
una frase de confirmación exacta (`ELIMINAR MI CUENTA`). Todos los datos se guardan en
`localStorage` y **todas las cuentas arrancan en cero**: el historial guardado antes de
introducir las cuentas jamás se lee ni se cede a nadie.

## ✨ Funcionalidades

- **Cuentas con PIN**: registrarse con nombre único (sin distinguir mayúsculas ni
  espacios exteriores) y PIN de exactamente 4 dígitos; iniciar sesión con un mensaje
  único que no revela si falló el nombre o el PIN; cerrar sesión conservando los datos
  intactos; eliminar la cuenta con la frase exacta, que termina la sesión si era la
  activa. «Eliminar todo» vacía **solo** la cuenta activa; las demás quedan byte a byte
  idénticas.
- **Registro de sesiones**: fecha fija a hoy (local, no editable), tema y minutos, con
  validación y errores **por campo** en español debajo de cada hueco.
- **Métricas**: racha actual como héroe visual, mejor racha histórica, minutos de la
  semana (desde el lunes) y días con sesión este mes. Todo se recalcula con la fecha
  local del usuario, nunca con UTC.
- **Mapa de calor de las últimas 12 semanas** (lun–dom) con tooltip al pasar el ratón,
  celdas futuras inertes y accesibilidad (`aria-label` en cada día real).
- **Animaciones respetuosas**: el número de racha cuenta y hace pop al guardar; los
  chips secundarios traspasan y hacen pop; todo se desactiva con `prefers-reduced-motion`.
- **Robustez**: si `localStorage` no está disponible, la app degrada con un aviso amable
  en lugar de simular éxitos falsos.

## 🛠 Tecnologías

HTML5, CSS3 y JavaScript (ES6+) **puros**. Sin frameworks, sin librerías, sin `npm`, sin
bundler ni paso de build: la app funciona abriendo `index.html` con doble clic
(`file://`), incluso sin conexión a internet y con **cero peticiones de red**. La
persistencia usa `localStorage`. Los tests usan el módulo nativo `node:test` de Node.js
(`node --test`), sin ninguna dependencia.

## 📁 Estructura del proyecto

| Archivo / carpeta | Función |
|---|---|
| `index.html` | Estructura completa: pantalla de acceso (registro, inicio de sesión y «¿Olvidaste tu PIN?») y app (tarjeta de racha, chips de métricas, mapa de calor, formulario de sesión e historial). |
| `styles.css` | Tema oscuro (slate `#0f172a` con acento ámbar `#fbbf24`), tipografía mono para datos, diseño responsive (375 px → ≥1024 px), estilos del mapa de calor y keyframes de las animaciones. |
| `app.js` | Toda la lógica, en capas: helpers de fecha locales, **lógica pura** (cálculos con `today` por parámetro, sin DOM), animaciones, mapa de calor, cuentas (spec 004), capa de almacenamiento con `try/catch` y cableado de los formularios. |
| `tests/app.test.js` | Suite completa: **150 tests en verde (30 suites)** con `node --test`. |
| `docs/constitution.md` | Los 6 principios innegociables del proyecto, cada uno con su verificador explícito. |
| `specs/NNN-*/` | Una carpeta por especificación con `spec.md` (el QUÉ, requisitos RF en formato EARS), `plan.md` (el CÓMO técnico) y `tasks.md` (tareas pequeñas con su RF). Hay 4 specs cerradas: mapa de calor, animación de la racha, animación de los contadores y registro/inicio de sesión. |
| `AGENTS.md` | Reglas permanentes que debe seguir todo agente que trabaje en el proyecto: stack, convenciones, reglas de fechas y racha, límites y verificación. |
| `MEMORY.md` | Memoria de trabajo entre sesiones (≤50 líneas): estado actual, decisiones importantes con su por qué y errores a evitar. |
| `opencode.json` | Configuración del proyecto para OpenCode: servidor MCP `chrome-devtools` con **versión fijada** (`1.17.0`) para que todos los usuarios instalen lo mismo. |
| `.opencode/commands/` | Comandos personalizados del proyecto (ver apartado de proceso). |
| `.agents/skills/` | Skills que el agente carga según la tarea (`sdd`, `local-dates`, `systematic-debugging`, `web-design-guidelines`, …). |

## 📐 Decisiones de diseño — y por qué

- **Sin backend ni dependencias** (frente a React/Vite): cualquier persona abre el
  archivo con doble clic, sin instalar nada.
- **Lógica pura separada de la interfaz** (frente a código todo mezclado): los cálculos
  se prueban en Node sin DOM y reciben `today` por parámetro, lo que los hace
  deterministas y testeables con fechas fijas.
- **Fechas siempre locales** (frente a `toISOString()`): una primera versión sufrió un
  bug real de desfase de +1 día tras medianoche; desde entonces `getTodayLocal()` y los
  helpers `formatDateLocal`/`parseDateLocal`/`buildDateLocal` son la única vía.
- **Tema oscuro con el número de racha como héroe visual** (frente a tema claro o
  plantillas genéricas): los datos en mono ámbar destacan y el proyecto tiene identidad
  propia.
- **PIN de 4 dígitos en texto plano** (frente a hashing): sin backend no hay dónde
  cifrar con sentido; es una limitación honesta y documentada, con el bloqueo por
  intentos fallidos fuera de alcance.
- **Aviso previo con `confirm()` nativo y frase de confirmación** (frente a borrado
  directo): los datos del usuario son sagrados (principio 5 de la constitución).
- **Errores por campo en el registro y un único mensaje en el login** (frente a un solo
  aviso genérico): mejor usabilidad al registrar y, al entrar, no se revela qué dato
  falla.
- **Días del mapa de calor como `<button>` nativos con `aria-label`** (frente a `div` con
  `tabindex`): foco y rol implícitos con menos JavaScript.
- **Paleta del mapa recalibrada a un ratio ≥1.5:1 entre niveles** (frente a 3:1 de WCAG):
  exigir 3:1 entre 5 niveles requeriría 81:1 entre los extremos, imposible en sRGB en
  tema oscuro.

## 📐 Proceso de desarrollo

El proyecto se construyó de principio a fin con una **metodología SDD (Spec-Driven
Development)** ejecutada con agentes de IA en **OpenCode**:

1. **Metodología SDD**: el flujo fue *Constitución → Spec → Clarificación → Plan →
   Tareas → Implementación → Validación*. La spec manda: nada se implementa si no está
   reflejado en un requisito (RF) aprobado por el usuario, y ningún cambio entra
   directamente al código: primero se edita la spec, luego el plan y las tareas, y
   después el código. Cada fase requiere la aprobación explícita del usuario antes de
   pasar a la siguiente.
2. **Desarrollo con agentes**: se trabajó con los agentes `plan` (especificar, planificar,
   revisar) y `build` (implementar, validar), con un ritmo estricto por tarea: **tests en
   rojo → código hasta que pasen → `node --test` en verde → marcar la tarea en
   `tasks.md` → parar**. Una tarea cada vez, sin adelantar trabajo no pedido.
3. **Skills**: `.agents/skills/` contiene instrucciones especializadas que el agente
   carga según la tarea. La más importante es `sdd` (flujo, plantillas y reglas de las
   specs); complementos como `local-dates` protegen de la trampa de las fechas UTC,
   `systematic-debugging` impone depurar antes de proponer arreglos y
   `web-design-guidelines` guía la revisión de la interfaz.
4. **Comandos personalizados**: `.opencode/commands/` define flujos de un solo paso —
   `/sdd-spec`, `/sdd-plan`, `/sdd-tasks`, `/sdd-implement`, `/sdd-validate`,
   `/sdd-clarify`, `/sdd-status`, `/sdd-change`, `/sdd-constitution`, `/fixbug` y
   `/feature` — cada uno atado al agente adecuado (`plan` o `build`) para que el
   proceso sea reproducible con una orden.
5. **MCP `chrome-devtools`**: definido solo en el `opencode.json` del proyecto con la
   versión fijada (`chrome-devtools-mcp@1.17.0`, en lugar de `@latest` para garantizar
   reproducibilidad), permite la **verificación en vivo** (vistas de 375 px y ≥1024 px,
   Network sin peticiones, funcionamiento sin conexión, consola limpia). Requiere un
   navegador abierto con depuración remota en el puerto local `9222`. Siempre se
   ejecuta en un **contexto aislado** y se cierra la pestaña después, para nunca tocar
   el `localStorage` real del usuario (principio 5).
6. **Constitución, AGENTS.md y MEMORY.md**: la constitución fija 6 principios
   innegociables con verificador; `AGENTS.md` resume las reglas permanentes; y
   `MEMORY.md` conserva entre sesiones el estado, las decisiones con su por qué y los
   errores ya cometidos para no repetirlos.

Resultado: **4 specs completadas y cerradas**, cada cambio trazable a un requisito y
**150 tests en verde**.

## 🧪 Tests y verificación

- `node --test` en la raíz → **150/150 tests en verde (30 suites)**. La suite cubre la
  lógica pura RF por RF: validación, registro, acceso, aislamiento entre cuentas y
  eliminación, además de la estructura del HTML y comprobaciones estáticas (cero URLs
  externas, mensajes en español, el PIN nunca pintado en la interfaz).
- Lo que no se puede probar sin navegador (viewports, recargas, red) se verifica en vivo
  con el MCP de Chrome DevTools al cerrar cada spec.

## 🚀 Cómo usarlo

1. Doble clic en **`index.html`**. Se abre la pantalla de acceso: crea tu cuenta con un
   nombre y un PIN de 4 dígitos.
2. Registra tus sesiones y mira crecer tu racha y tu mapa de calor.
3. «Cerrar sesión» deja la PC lista para la siguiente persona.


## 🛠️ Por si te interesa Modificarlo
- Eres libre de hacerlo. Te dejo a tu disposición los directorios **.agents/**, **.opencode**, así como **AGENTS.md** y **MEMORY.md** para que tengas todo el contexto del proyecto y quieras agregarle una nueva funcionalidad. Espero lo disfrutes y te sirva :).
