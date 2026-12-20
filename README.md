# 📚 My Study Journal

It is a static web application used to log study sessions (date, topic and minutes) and
to keep you motivated through the **consecutive-day streak**: the number of days in a
row you have studied at least once. It is designed for a real-world use case:
**several people sharing the same PC** (home, school, library) who each want their own
history and streaks, without the others seeing or deleting them. To make that possible,
since spec 004 the app ships **accounts with a 4-digit PIN**: sign-up, sign-in,
"Log out" and account deletion through an exact confirmation phrase
(`ELIMINAR MI CUENTA`, Spanish for "DELETE MY ACCOUNT"). All data is stored in
`localStorage` and **every account starts from zero**: history saved before accounts
existed is never read nor handed over to anyone.

## 📸 Video Demo
- (`https://www.youtube.com/watch?v=PucvjBWvW5Q`)

## ✨ Features

- **PIN accounts**: sign up with a unique name (case-insensitive and ignoring
  outer spaces) and a PIN of exactly 4 digits; log in with a single message that does
  not reveal whether the name or the PIN failed; log out keeping the data intact;
  delete the account with the exact phrase, which also ends the session if it was the
  active one. "Delete all" empties **only** the active account; the others stay
  byte-for-byte identical.
- **Session logging**: date fixed to today (local, not editable), topic and minutes,
  with validation and **per-field** errors in Spanish shown under each field.
- **Metrics**: current streak as the visual hero, all-time best streak, minutes this
  week (since Monday) and days with a session this month. Everything is recalculated
  with the user's local date, never UTC.
- **Heat map of the last 12 weeks** (Mon–Sun) with a hover tooltip, inert future cells
  and accessibility (`aria-label` on every real day).
- **Respectful animations**: the streak number counts up and pops on save; the
  secondary chips roll over and pop; everything is disabled with
  `prefers-reduced-motion`.
- **Robustness**: if `localStorage` is unavailable, the app degrades gracefully with a
  friendly notice instead of faking success.

## 🛠 Technologies

Pure HTML5, CSS3 and JavaScript (ES6+). No frameworks, no libraries, no `npm`, no
bundler and no build step: the app runs by double-clicking `index.html`
(`file://`), even offline and with **zero network requests**. Persistence uses
`localStorage`. Tests use Node.js's native `node:test` module (`node --test`),
with no dependencies at all.

## 📁 Project structure

| File / folder | Purpose |
|---|---|
| `index.html` | Full structure: access screen (sign-up, sign-in and "Forgot your PIN?") and the app (streak card, metric chips, heat map, session form and history). |
| `styles.css` | Dark theme (slate `#0f172a` with amber accent `#fbbf24`), monospace typography for data, responsive layout (375 px → ≥1024 px), heat map styles and animation keyframes. |
| `app.js` | All the logic, in layers: local date helpers, **pure logic** (calculations taking `today` as a parameter, no DOM), animations, heat map, accounts (spec 004), storage layer with `try/catch` and form wiring. |
| `tests/app.test.js` | Full test suite: **150 passing tests (30 suites)** via `node --test`. |
| `docs/constitution.md` | The project's 6 non-negotiable principles, each with its explicit verifier. |
| `specs/NNN-*/` | One folder per specification with `spec.md` (the WHAT, RF requirements in EARS format), `plan.md` (the technical HOW) and `tasks.md` (small tasks tied to their RF). There are 4 closed specs: heat map, streak animation, counter animations and sign-up/log-in. |
| `AGENTS.md` | Permanent rules every agent working on the project must follow: stack, conventions, date and streak rules, limits and verification. |
| `MEMORY.md` | Working memory between sessions (≤50 lines): current state, important decisions with their rationale and mistakes to avoid. |
| `opencode.json` | OpenCode project configuration: the `chrome-devtools` MCP server with a **pinned version** (`1.17.0`) so every user installs the same one. |
| `.opencode/commands/` | Custom project commands (see the process section). |
| `.agents/skills/` | Skills the agent loads per task (`sdd`, `local-dates`, `systematic-debugging`, `web-design-guidelines`, …). |

## 📐 Design decisions — and why

- **No backend and no dependencies** (vs React/Vite): anyone opens the file with a
  double click, nothing to install.
- **Pure logic separated from the UI** (vs everything mixed together): calculations are
  tested in Node without a DOM and receive `today` as a parameter, making them
  deterministic and testable with fixed dates.
- **Always-local dates** (vs `toISOString()`): an early version suffered a real +1-day
  offset bug after midnight; since then `getTodayLocal()` and the
  `formatDateLocal`/`parseDateLocal`/`buildDateLocal` helpers are the only way.
- **Dark theme with the streak number as the visual hero** (vs a light theme or generic
  templates): amber monospace data stands out and the project has its own identity.
- **4-digit PIN stored in plain text** (vs hashing): with no backend there is nowhere
  meaningful to hash; it is an honest, documented limitation, with lockout after
  failed attempts out of scope.
- **Previous warning with native `confirm()` and a confirmation phrase** (vs immediate
  deletion): user data is sacred (principle 5 of the constitution).
- **Per-field errors on sign-up and a single message on log-in** (vs one generic
  toast): better usability when registering and, on login, no hint about which
  credential failed.
- **Heat map days as native `<button>` elements with `aria-label`** (vs `div` with
  `tabindex`): implicit focus and role with less JavaScript.
- **Heat map palette recalibrated to a ≥1.5:1 ratio between levels** (vs WCAG's 3:1):
  requiring 3:1 across 5 levels would need 81:1 between the extremes, impossible in
  sRGB on a dark theme.

## 📐 Development process

The project was built from start to finish with an **SDD (Spec-Driven Development)
methodology** carried out by AI agents in **OpenCode**:

1. **SDD methodology**: the flow was *Constitution → Spec → Clarification → Plan →
   Tasks → Implementation → Validation*. The spec rules: nothing is implemented unless
   it is covered by a user-approved requirement (RF), and no change goes straight to
   code: first the spec is edited, then the plan and tasks, and only then the code.
   Each phase requires the user's explicit approval before moving on.
2. **Agent-driven development**: the `plan` (specify, plan, review) and `build`
   (implement, validate) agents worked with a strict per-task rhythm: **failing tests
   → code until they pass → green `node --test` → tick the task in `tasks.md` →
   stop**. One task at a time, no unrequested work.
3. **Skills**: `.agents/skills/` holds specialized instructions the agent loads per
   task. The most important is `sdd` (flow, templates and spec rules); helpers like
   `local-dates` guard against the UTC date trap, `systematic-debugging` enforces
   debugging before proposing fixes and `web-design-guidelines` guides UI review.
4. **Custom commands**: `.opencode/commands/` defines one-step flows — `/sdd-spec`,
   `/sdd-plan`, `/sdd-tasks`, `/sdd-implement`, `/sdd-validate`, `/sdd-clarify`,
   `/sdd-status`, `/sdd-change`, `/sdd-constitution`, `/fixbug` and `/feature` — each
   bound to the right agent (`plan` or `build`) so the process is reproducible with a
   single command.
5. **`chrome-devtools` MCP**: defined only in the project's `opencode.json` with a
   pinned version (`chrome-devtools-mcp@1.17.0`, instead of `@latest`, to guarantee
   reproducibility), it enables **live verification** (375 px and ≥1024 px viewports,
   empty Network tab, offline operation, clean console). It requires a browser
   opened with remote debugging on local port `9222`. It always runs in an **isolated
   context** and the tab is closed afterwards, so the user's real `localStorage` is
   never touched (principle 5).
6. **Constitution, AGENTS.md and MEMORY.md**: the constitution sets 6 non-negotiable
   principles with verifiers; `AGENTS.md` summarizes the permanent rules; and
   `MEMORY.md` keeps state between sessions, decisions with their rationale and
   mistakes already made so they are not repeated.

Result: **4 specs completed and closed**, every change traceable to a requirement and
**150 tests green**.

## 🧪 Tests and verification

- `node --test` at the root → **150/150 tests green (30 suites)**. The suite covers
  the pure logic requirement by requirement: validation, registration, login, isolation
  between accounts and deletion, plus the HTML structure and static checks (zero
  external URLs, Spanish messages, the PIN never rendered in the UI).
- Anything that cannot be tested without a browser (viewports, reloads, network) is
  verified live with the Chrome DevTools MCP when closing each spec.

## 🚀 How to use it

1. Double-click **`index.html`**. The access screen opens: create your account with a
   name and a 4-digit PIN.
2. Log your sessions and watch your streak and heat map grow.
3. "Cerrar sesión" (Log out) leaves the PC ready for the next person.


## 🛠️ If you want to modify it
- You are free to do so. I leave at your disposal the **.agents/**, **.opencode** directories, as well as **AGENTS.md** and **MEMORY.md** so you have all the project context if you want to add a new feature. I hope you enjoy it and find it useful :).
