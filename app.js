// Diario de Estudio - Lógica principal

// Nota (spec 004): la clave antigua `diario-estudio-sesiones` ya no tiene
// representación en el código (RF-12) — las funciones loadSessions/saveSessions
// que la usaban fueron retiradas en T8 al quedar sin llamadores.

// Solo inicializar DOM si estamos en navegador (no en Node.js para tests)
let form, dateInput, topicInput, minutesInput, currentStreakDisplay, bestStreakDisplay, weekMinutesDisplay, monthDaysDisplay, sessionsList, emptyMessage, clearBtn, sessionCountDisplay, heatmapGrid, heatmapTooltip, heatmapWarning;

if (typeof window !== 'undefined') {
    form = document.getElementById('session-form');
    dateInput = document.getElementById('date');
    topicInput = document.getElementById('topic');
    minutesInput = document.getElementById('minutes');
    currentStreakDisplay = document.getElementById('current-streak');
    bestStreakDisplay = document.getElementById('best-streak');
    weekMinutesDisplay = document.getElementById('week-minutes');
    monthDaysDisplay = document.getElementById('month-days');
    sessionsList = document.getElementById('sessions-list');
    emptyMessage = document.getElementById('empty-message');
    clearBtn = document.getElementById('clear-btn');
    sessionCountDisplay = document.getElementById('session-count');
    heatmapGrid = document.getElementById('heatmap-grid');
    heatmapTooltip = document.getElementById('heatmap-tooltip');
    heatmapWarning = document.getElementById('heatmap-warning');
}

// Inicializar fecha por defecto a hoy (local)
// Helper único para formatear Date -> YYYY-MM-DD en local
function formatDateLocal(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// Parse "YYYY-MM-DD" -> Date local (para cálculos)
function parseDateLocal(dateStr) {
    const [year, month, day] = dateStr.split('-').map(Number);
    return new Date(year, month - 1, day);
}

// Build Date local from year/month/day (month 0-indexed, como getMonth())
function buildDateLocal(year, month, day) {
    return new Date(year, month, day);
}

// Mapea minutos a nivel de calor 0-4 según umbrales fijos
function getHeatLevel(minutes) {
    if (minutes === 0) return 0;
    if (minutes <= 30) return 1;
    if (minutes <= 60) return 2;
    if (minutes <= 120) return 3;
    return 4;
}

// Devuelve el lunes de la semana de la fecha dada (YYYY-MM-DD)
function getMondayOfWeek(dateStr) {
    const date = parseDateLocal(dateStr);
    const day = date.getDay(); // 0=dom, 1=lun...
    const diff = day === 0 ? -6 : 1 - day;
    date.setDate(date.getDate() + diff);
    return formatDateLocal(date);
}

// Calcula el lunes de la semana más antigua (12 semanas atrás)
function getWeekStart(today) {
    const mondayThisWeek = getMondayOfWeek(today);
    const mondayDate = parseDateLocal(mondayThisWeek);
    mondayDate.setDate(mondayDate.getDate() - 77); // 11 semanas atrás
    return formatDateLocal(mondayDate);
}

// Calcula datos del mapa de calor: 84 celdas (12 semanas × 7 días)
function calculateHeatMapData(sessions, today) {
    // 1. Agrupar y sumar minutos por fecha (solo fechas válidas)
    const minutesByDate = new Map();
    for (const session of sessions) {
        if (isValidSession(session)) {
            const existing = minutesByDate.get(session.date) || 0;
            minutesByDate.set(session.date, existing + session.minutes);
        }
    }

    // 2. Calcular rango: 12 semanas calendario (lunes–domingo) terminando en semana de hoy
    const todayDate = parseDateLocal(today);
    const startMonday = getWeekStart(today);

    // 3. Generar 84 celdas (12 semanas × 7 días)
    const cells = [];
    for (let weekIndex = 0; weekIndex < 12; weekIndex++) {
        const weekMonday = parseDateLocal(startMonday);
        weekMonday.setDate(weekMonday.getDate() + weekIndex * 7);
        for (let dayOfWeek = 0; dayOfWeek < 7; dayOfWeek++) {
            const cellDate = parseDateLocal(startMonday);
            cellDate.setDate(cellDate.getDate() + weekIndex * 7 + dayOfWeek);
            const dateStr = formatDateLocal(cellDate);
            const isFuture = cellDate > todayDate;
            const isToday = dateStr === today;
            const minutes = minutesByDate.get(dateStr) || 0;
            const level = isFuture ? -1 : getHeatLevel(minutes);

            cells.push({
                date: dateStr,
                minutes,
                level,
                isFuture,
                isToday
            });
        }
    }

    return cells; // 84 elementos, orden: semana 0 (más antigua) → semana 11 (actual), cada una lunes→domingo
}

function getTodayLocal() {
    return formatDateLocal(new Date());
}

// Formatear fecha para mostrar (DD/MM/AAAA)
function formatDate(dateStr) {
    const [year, month, day] = dateStr.split('-');
    return `${day}/${month}/${year}`;
}

// Inicializar display de fecha (solo lectura)
function initDateDisplay() {
    if (typeof window === 'undefined') return;
    dateInput.value = formatDate(getTodayLocal());
}

// Auto-actualizar fecha cada minuto (sincroniza con reloj local si pasa medianoche)
// También recalcula racha y semana si cambió el día
if (typeof window !== 'undefined') {
    setInterval(() => {
        const newVal = formatDate(getTodayLocal());
        if (dateInput.value !== newVal) {
            dateInput.value = newVal;
            updateUI(); // recalcula racha actual, mejor racha y minutos semana
        }
    }, 60_000);
}

// Valida si una sesión tiene todos los campos requeridos y válidos
function isValidSession(session) {
    if (!session || typeof session !== 'object') return false;
    if (!session.date || typeof session.date !== 'string') return false;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(session.date)) return false;
    if (typeof session.minutes !== 'number' || session.minutes <= 0) return false;
    if (!session.topic || typeof session.topic !== 'string' || session.topic.trim() === '') return false;
    return true;
}

// Comprueba si el navegador permite usar localStorage
function isStorageAvailable() {
    try {
        localStorage.setItem('__probe__', '1');
        localStorage.removeItem('__probe__');
        return true;
    } catch (e) {
        return false;
    }
}

// Calcular racha actual
function calculateStreak(sessions, today) {
    if (sessions.length === 0) return 0;

    // Obtener conjunto de fechas únicas con al menos una sesión
    const datesWithSessions = new Set(sessions.map(s => s.date));

    let streak = 0;
    let currentDate = today;

    // Si hoy tiene sesión, la racha empieza contando hoy
    // Si hoy no tiene sesión, verificamos si ayer sí la tiene (racha viva hasta que termine el día)
    const todayHasSession = datesWithSessions.has(today);

    if (!todayHasSession) {
        // La racha no se rompe hasta que termine el día de hoy
        // Empezamos a contar desde ayer (derivado del parámetro today, no del reloj)
        const yesterday = parseDateLocal(today);
        yesterday.setDate(yesterday.getDate() - 1);
        currentDate = formatDateLocal(yesterday);
    }

    // Contar días consecutivos hacia atrás
    while (datesWithSessions.has(currentDate)) {
        streak++;
        const d = parseDateLocal(currentDate);
        d.setDate(d.getDate() - 1);
        currentDate = formatDateLocal(d);
    }

    return streak;
}

// Calcular mejor racha histórica (excluye fechas posteriores a today)
function calculateBestStreak(sessions, today) {
    if (sessions.length === 0) return 0;

    // Obtener fechas únicas ordenadas cronológicamente (solo hasta hoy)
    const dates = [...new Set(sessions.map(s => s.date))]
        .filter(d => d <= today)
        .sort();

    if (dates.length === 0) return 0; // todas las sesiones son futuras

    let best = 1;
    let current = 1;

    for (let i = 1; i < dates.length; i++) {
        const prev = parseDateLocal(dates[i - 1]);
        const curr = parseDateLocal(dates[i]);
        const diffDays = Math.round((curr - prev) / (1000 * 60 * 60 * 24));

        if (diffDays === 1) {
            current++;
            if (current > best) best = current;
        } else {
            current = 1;
        }
    }

    return best;
}

function getStreakAnimation(previous, next, action) {
    if (action === 'reset' && previous !== null && previous > 0 && next === 0) {
        return 'pop'; // "Eliminar todo" con racha > 0 → corte a 0 + pop
    }
    if (action === 'save' && previous !== null && next === previous + 1) {
        return 'count'; // Solo el incremento exacto de +1 anima
    }
    return 'none'; // Todo lo demás se pinta sin animación
}

function getCounterAnimation(previous, next, action) {
    if (action === 'reset' && previous !== null && previous > 0 && next === 0) {
        return 'pop'; // RF-4: "Eliminar todo" con valor > 0 → corte a 0 + pop
    }
    if (action === 'save' && previous !== null && next > previous) {
        return 'count'; // RF-1: cualquier incremento en un guardado anima
    }
    return 'none'; // RF-2/RF-5/RF-6/RF-7/RF-8/RF-11: todo lo demás, en silencio
}

// Calcular minutos de esta semana (lunes a domingo, fecha local)
// Usar getMondayOfWeek(today): el lunes se deriva del parámetro, no del reloj
// Así es pura y testeable con fechas fijas
function calculateWeekMinutes(sessions, today) {
    if (sessions.length === 0) return 0;

    const monday = getMondayOfWeek(today);

    return sessions
        .filter(s => s.date >= monday && s.date <= today)
        .reduce((sum, s) => sum + s.minutes, 0);
}

// Obtener día 1 del mes de la fecha dada (local)
function getFirstDayOfMonth(dateStr) {
    const date = parseDateLocal(dateStr);
    const first = buildDateLocal(date.getFullYear(), date.getMonth(), 1);
    return formatDateLocal(first);
}

// Calcular días estudiados este mes (día 1 a hoy, fecha local)
// El día 1 se deriva del parámetro `today` (no del reloj) para que sea pura
function calculateMonthDays(sessions, today) {
    if (sessions.length === 0) return 0;

    const firstDay = getFirstDayOfMonth(today);

    const dates = new Set(sessions
        .filter(s => s.date >= firstDay && s.date <= today)
        .map(s => s.date));

    return dates.size;
}

// Renderizar lista de sesiones (más reciente primero)
function renderSessions(sessions) {
    if (typeof window === 'undefined') return;
    sessionsList.innerHTML = '';

    if (sessions.length === 0) {
        emptyMessage.classList.remove('hidden');
        return;
    }

    emptyMessage.classList.add('hidden');

    // Ordenar por fecha descendente, y por orden de creación si misma fecha
    const sorted = [...sessions].sort((a, b) => {
        if (b.date !== a.date) return b.date.localeCompare(a.date);
        return b.id - a.id;
    });

    sorted.forEach(session => {
        const li = document.createElement('li');
        li.className = 'session-item';
        li.innerHTML = `
            <div class="session-info">
                <span class="session-topic">${escapeHtml(session.topic)}</span>
                <div class="session-meta">
                    <span class="session-date">${formatDate(session.date)}</span>
                    <span class="session-minutes">${session.minutes} min</span>
                </div>
            </div>
        `;
        sessionsList.appendChild(li);
    });
}

// Escape HTML para prevenir XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ===== MAPA DE CALOR (INTERFAZ) =====

const HEAT_LEVEL_NAMES = ['Sin actividad', 'Ligero', 'Moderado', 'Intenso', 'Muy intenso'];
const WEEKDAY_NAMES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const WEEKDAY_SHORT = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const MONTH_ABBRS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

// Renderizar el grid 12×7 (semanas en columnas, días de semana en filas)
function renderHeatMap(data) {
    if (typeof window === 'undefined' || !heatmapGrid) return;

    const fragment = document.createDocumentFragment();

    // Fila 1: esquina vacía + etiquetas de mes (solo al cambiar de mes)
    const corner = document.createElement('span');
    corner.className = 'heatmap-corner';
    fragment.appendChild(corner);

    for (let week = 0; week < 12; week++) {
        const label = document.createElement('span');
        label.className = 'heatmap-month';
        const month = Number(data[week * 7].date.slice(5, 7));
        const prevMonth = week > 0 ? Number(data[(week - 1) * 7].date.slice(5, 7)) : -1;
        label.textContent = (week === 0 || month !== prevMonth) ? MONTH_ABBRS[month - 1] : '';
        fragment.appendChild(label);
    }

    // Filas 2-8: etiqueta de día + 12 celdas (semana antigua → actual)
    for (let day = 0; day < 7; day++) {
        const dayLabel = document.createElement('span');
        dayLabel.className = 'heatmap-weekday';
        dayLabel.textContent = (day === 0 || day === 2 || day === 4) ? WEEKDAY_SHORT[day] : '';
        fragment.appendChild(dayLabel);

        for (let week = 0; week < 12; week++) {
            fragment.appendChild(createHeatCell(data[week * 7 + day]));
        }
    }

    heatmapGrid.replaceChildren(fragment);
}

// Crear una celda: <button> para días pasados/hoy, <span> inerte para futuros
function createHeatCell(cell) {
    if (cell.isFuture) {
        const future = document.createElement('span');
        future.className = 'heatmap-cell heat-future';
        future.setAttribute('aria-hidden', 'true');
        return future;
    }

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `heatmap-cell heat-${cell.level}`;
    btn.dataset.date = cell.date;
    btn.dataset.minutes = String(cell.minutes);
    btn.dataset.level = String(cell.level);

    const weekday = WEEKDAY_NAMES[parseDateLocal(cell.date).getDay()];
    const levelName = HEAT_LEVEL_NAMES[cell.level];
    btn.setAttribute('aria-label', `Fecha: ${formatDate(cell.date)} (${weekday}), Minutos: ${cell.minutes}, Nivel: ${levelName}`);
    return btn;
}

// Mostrar tooltip con fecha, día de semana, minutos exactos y nivel textual
function showHeatmapTooltip(cell) {
    if (typeof window === 'undefined' || !heatmapTooltip || !cell.dataset.date) return;

    const date = cell.dataset.date;
    const minutes = Number(cell.dataset.minutes);
    const level = Number(cell.dataset.level);
    const weekday = WEEKDAY_NAMES[parseDateLocal(date).getDay()];

    const lineDate = document.createElement('span');
    lineDate.className = 'tooltip-date';
    lineDate.textContent = `${formatDate(date)} · ${weekday}`;

    const lineDetail = document.createElement('span');
    lineDetail.className = 'tooltip-detail';
    lineDetail.textContent = `${minutes} min · ${HEAT_LEVEL_NAMES[level]}`;

    heatmapTooltip.replaceChildren(lineDate, lineDetail);
    heatmapTooltip.hidden = false;

    // Centrado sobre la celda, contenido dentro de la tarjeta
    const section = heatmapTooltip.parentElement;
    let left = cell.offsetLeft + cell.offsetWidth / 2 - heatmapTooltip.offsetWidth / 2;
    left = Math.max(0, Math.min(left, section.clientWidth - heatmapTooltip.offsetWidth));
    let top = cell.offsetTop - heatmapTooltip.offsetHeight - 6;
    if (top < 0) top = cell.offsetTop + cell.offsetHeight + 6; // si no cabe arriba, abajo
    heatmapTooltip.style.left = `${left}px`;
    heatmapTooltip.style.top = `${top}px`;
}

function hideHeatmapTooltip() {
    if (typeof window === 'undefined' || !heatmapTooltip) return;
    heatmapTooltip.hidden = true;
}

// Interacción delegada: hover, teclado, tap móvil, Escape/click fuera
function initHeatmapInteractions() {
    if (typeof window === 'undefined' || !heatmapGrid) return;

    heatmapGrid.addEventListener('mouseover', (e) => {
        const cell = e.target.closest('.heatmap-cell[data-date]');
        if (cell) showHeatmapTooltip(cell);
        else hideHeatmapTooltip(); // huecos y etiquetas: ocultar
    });

    heatmapGrid.addEventListener('focusin', (e) => {
        const cell = e.target.closest('.heatmap-cell[data-date]');
        if (cell) showHeatmapTooltip(cell);
    });

    heatmapGrid.addEventListener('focusout', hideHeatmapTooltip);

    heatmapGrid.addEventListener('click', (e) => {
        const cell = e.target.closest('.heatmap-cell[data-date]');
        if (cell) showHeatmapTooltip(cell); // tap móvil y Enter/Espacio
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') hideHeatmapTooltip();
    });

    document.addEventListener('click', (e) => {
        if (!e.target.closest('.heatmap-section')) hideHeatmapTooltip();
    });
}

// ===== Animación del número de racha (spec 002) =====
// Duraciones con tope
const COUNT_MS = 1000;
const POP_MS = 400;

// Manejador anulable de la animación en curso: si llega un reset mientras corre
// una animación, se cancela y manda el reset
let streakAnimationHandle = null;

let streakDisplayed = null;
let pendingAction = 'refresh';

function cancelStreakAnimation() {
    if (!streakAnimationHandle) return;
    const { el, timers } = streakAnimationHandle;
    for (const timer of timers) clearTimeout(timer);
    el.classList.remove('streak-count-up', 'streak-pop');
    streakAnimationHandle = null;
}

// Fase de contador: el valor anterior sale hacia arriba y el nuevo entra
// desde abajo (el texto cambia a mitad de camino, cuando está invisible).
// Si algo falla, el número se pinta igualmente sin efecto.
function runStreakCount(el, previous, next) {
    cancelStreakAnimation();
    try {
        el.textContent = String(previous);
        el.classList.add('streak-count-up');
        const handle = { el, timers: [] };
        streakAnimationHandle = handle;
        handle.timers.push(setTimeout(() => {
            el.textContent = String(next);
        }, COUNT_MS / 2));
        handle.timers.push(setTimeout(() => {
            el.classList.remove('streak-count-up');
            streakAnimationHandle = null;
        }, COUNT_MS));
    } catch (e) {
        console.warn('Contador de racha no disponible:', e.name);
        el.textContent = String(next); // el número se ve aunque falle el efecto
    }
}

// El número cambia directo al valor nuevo y escala 1 → 1,15 → 1.
function runStreakPop(el, next) {
    cancelStreakAnimation();
    try {
        el.textContent = String(next);
        el.classList.add('streak-pop');
        const handle = { el, timers: [] };
        streakAnimationHandle = handle;
        handle.timers.push(setTimeout(() => {
            el.classList.remove('streak-pop');
            streakAnimationHandle = null;
        }, POP_MS));
    } catch (e) {
        console.warn('Pop de racha no disponible:', e.name);
        el.textContent = String(next);
    }
}

// Integración con updateUI
function paintStreak(newStreak, action) {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const animation = reducedMotion
        ? 'none'
        : getStreakAnimation(streakDisplayed, newStreak, action);

    if (animation === 'none') {
        currentStreakDisplay.textContent = String(newStreak);
    } else if (animation === 'pop') {
        // El propio runner cancela la animación en curso
        runStreakPop(currentStreakDisplay, newStreak);
    } else {
        runStreakCount(currentStreakDisplay, streakDisplayed, newStreak);
        // A continuación del contador, el pop (total 1,4 s ≤ 2 s). El timer
        // queda registrado en el manejador anulable: un reset lo cancela con el resto.
        if (streakAnimationHandle) {
            streakAnimationHandle.timers.push(setTimeout(() => {
                runStreakPop(currentStreakDisplay, newStreak);
            }, COUNT_MS));
        }
    }
    streakDisplayed = newStreak; // al terminar (o pintar) se muestra el valor real
}

// ===== Animación de los contadores secundarios (spec 003) =====
// Cada chip (best/week/month) tiene su propio manejador: son independientes
// entre sí y de la racha del héroe (RF-9, hasta 4 vuelos en paralelo).
// counterDisplayed[key] = último valor mostrado (null = primer pintado, nunca
// anima, RF-7); counterHandles[key] = vuelo en curso o null (regla de vuelo,
// RF-3). Duraciones compartidas con 002: COUNT_MS (1 s) + POP_MS (400 ms).
const counterDisplayed = { best: null, week: null, month: null };
const counterHandles = { best: null, week: null, month: null };

// Cancelar el vuelo de UN chip: limpia sus timers y clases y lo deja libre.
// El reset lo usa para mandar sobre un traspaso o pop en curso (RF-4);
// solo toca su chip, los demás siguen volando (RF-9).
function cancelCounter(key) {
    const handle = counterHandles[key];
    if (!handle) return;
    const { el, timers } = handle;
    for (const timer of timers) clearTimeout(timer);
    el.classList.remove('count-up', 'pop');
    counterHandles[key] = null;
}

// Traspaso (RF-3): el valor anterior sale hacia arriba y el nuevo entra desde
// abajo (el texto cambia a mitad de camino, en el instante invisible). Al
// terminar encadena el pop sobre el valor REAL (total 1,4 s ≤ 2 s).
// Si algo falla, el número se ve igualmente sin efecto (degradación grácil).
function runCounterCount(key, el, previous, next) {
    cancelCounter(key); // solo defensa: aquí no debería haber vuelo
    try {
        el.textContent = String(previous);
        el.classList.add('count-up');
        const handle = { el, timers: [] };
        counterHandles[key] = handle;
        handle.timers.push(setTimeout(() => {
            el.textContent = String(next); // frontera intermedia: valor del vuelo
        }, COUNT_MS / 2));
        handle.timers.push(setTimeout(() => {
            el.classList.remove('count-up');
            runCounterPop(key, el); // cadena: pop ≤ 400 ms (RF-4 / cierre de RF-3)
        }, COUNT_MS));
    } catch (e) {
        console.warn('Contador secundario no disponible:', e.name);
        el.textContent = String(counterDisplayed[key]); // se ve el valor real
    }
}

// Pop (RF-4 / cierre de RF-3): escala 1 → 1,15 → 1. Nace y termina en el valor
// REAL mostrado (counterDisplayed), aunque un vuelo lo haya tocado por el camino.
function runCounterPop(key, el) {
    cancelCounter(key); // limpia los timers del vuelo en curso (traspaso o pop)
    try {
        el.textContent = String(counterDisplayed[key]); // valor real (vuelo incluido)
        el.classList.add('pop');
        const handle = { el, timers: [] };
        counterHandles[key] = handle;
        handle.timers.push(setTimeout(() => {
            el.classList.remove('pop');
            el.textContent = String(counterDisplayed[key]); // frontera final: real
            counterHandles[key] = null; // chip libre para la siguiente acción
        }, POP_MS));
    } catch (e) {
        console.warn('Pop de contador secundario no disponible:', e.name);
        el.textContent = String(counterDisplayed[key]);
    }
}

// Integración con updateUI (plan §3): decide la animación del chip y pinta.
// El valor real manda SIEMPRE: counterDisplayed[key] se actualiza al principio
// (base de comparación de RF-1) y un vuelo en curso no se relanza ni se cancela
// salvo reset (regla de vuelo: RF-3, RF-11 y caso medianoche).
function paintCounter(key, el, newValue, action) {
    const prev = counterDisplayed[key];
    counterDisplayed[key] = newValue; // el valor real manda siempre
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const animation = reducedMotion
        ? 'none'
        : getCounterAnimation(prev, newValue, action);

    if (animation === 'pop') {
        // RF-4: el reset manda y cancela un vuelo en curso (solo el de su chip)
        cancelCounter(key);
        el.textContent = '0';
        runCounterPop(key, el);
        return;
    }
    if (counterHandles[key] !== null) {
        return; // hay vuelo y no es reset: no relanzar; la frontera del runner
                // repintará counterDisplayed[key] (el valor real)
    }
    if (animation === 'count') {
        runCounterCount(key, el, prev, newValue);
    } else {
        el.textContent = String(newValue); // pintado directo: RF-2, RF-6, RF-7, RF-8
    }
}

// Actualizar toda la UI
function updateUI() {
    if (typeof window === 'undefined') return;
    const action = pendingAction; // se captura UNA vez: mismo disparo para los 4 números
    const sessions = getVisibleSessions(); // las de la cuenta activa, nunca la clave vieja (RF-9, RF-12)
    const today = getTodayLocal(); // cache: un solo new Date() por ciclo
    paintStreak(calculateStreak(sessions, today), action); // racha con animación (spec 002)
    paintCounter('best', bestStreakDisplay, calculateBestStreak(sessions, today), action);
    paintCounter('week', weekMinutesDisplay, calculateWeekMinutes(sessions, today), action);
    paintCounter('month', monthDaysDisplay, calculateMonthDays(sessions, today), action);
    sessionCountDisplay.textContent = `${sessions.length} ${sessions.length === 1 ? 'sesión' : 'sesiones'}`;
    renderSessions(sessions);
    // Mapa de calor: recalcula "hoy" y niveles en cada actualización (RF-6)
    // Degradación grácil: sin localStorage, el mapa no se renderiza y se muestra un aviso
    const storageOk = isStorageAvailable();
    if (heatmapWarning) heatmapWarning.hidden = storageOk;
    if (storageOk) {
        renderHeatMap(calculateHeatMapData(sessions, today));
    } else if (heatmapGrid) {
        heatmapGrid.replaceChildren();
    }
    // Habilitar/deshabilitar botón de borrar
    clearBtn.disabled = sessions.length === 0;
    pendingAction = 'refresh'; // el disparo se consume: cada acción anima 1 sola vez (RF-11)
}

// Borrar todas las sesiones de la cuenta activa (RF-10)
function clearAll() {
    if (typeof window === 'undefined') return;
    if (!confirm('¿Borrar todas las sesiones? Esta acción no se puede deshacer.')) {
        return;
    }
    // SOLO la cuenta activa; jamás se toca la clave vieja (RF-10, RF-12)
    const cuentas = clearAccountData(loadAccounts(), loadActiveAccount());
    if (!saveAccounts(cuentas)) {
        console.warn('No se pudieron borrar las sesiones: almacenamiento no disponible.');
        return;
    }
    pendingAction = 'reset'; // RF-3: "Eliminar todo" deja la racha en 0 con pop
    updateUI(); // la cuenta activa ya está vacía → racha, chips y heatmap a cero
    // Resetear formulario (fecha se queda en hoy)
    topicInput.value = '';
    minutesInput.value = '';
    topicInput.focus();
}

// Manejar botón eliminar todo
if (typeof window !== 'undefined') {
    clearBtn.addEventListener('click', clearAll);
}

// Manejar envío del formulario
if (typeof window !== 'undefined') {
    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const topic = topicInput.value.trim();
        const minutes = parseInt(minutesInput.value, 10);

        if (!topic || minutes <= 0) return;

        const hoy = getTodayLocal(); // Siempre hoy (local)
        const res = addSessionToAccount(
            loadAccounts(),
            loadActiveAccount(),
            { id: Date.now(), date: hoy, topic, minutes }, // ID único simple
            hoy
        );
        // Sin sesión activa o sesión inválida: no se guarda nada (RF-9)
        if (!res.ok) {
            console.warn('Sesión no guardada:', res.error);
            return;
        }
        // Escritura fallida: no se simula el éxito; el formulario queda para reintentar
        if (!saveAccounts(res.cuentas)) {
            console.warn('No se pudo guardar la sesión: almacenamiento no disponible.');
            return;
        }

        // Resetear formulario (mantener la fecha por si quiere añadir más del mismo día)
        topicInput.value = '';
        minutesInput.value = '';
        topicInput.focus();

        pendingAction = 'save'; // RF-1: solo el guardado puede animar un incremento
        updateUI(); // pinta las sesiones de la cuenta activa (RF-9)
    });
}

// ── Cuentas (spec 004): identidad y validación ──

// Nombre canónico para comparar: sin espacios exteriores ni mayúsculas (RF-3)
function normalizeName(name) {
    return name.trim().toLowerCase();
}

// Nombre válido: no vacío tras trim, ≤ 30 caracteres y solo letras
// (con tilde/ñ), números, espacios y los caracteres ._ - (RF-2)
function isValidName(name) {
    const limpio = name.trim();
    if (limpio.length === 0 || limpio.length > 30) {
        return false;
    }
    return /^[A-Za-zÀ-ÿ0-9 ._\-]+$/.test(limpio);
}

// PIN válido: exactamente 4 dígitos numéricos (RF-2)
function isValidPin(pin) {
    return /^\d{4}$/.test(pin);
}

// Busca una cuenta por nombre normalizado; devuelve null si no existe (RF-3)
function findAccount(cuentas, name) {
    const normalizado = normalizeName(name);
    const encontrada = cuentas.find((cuenta) => normalizeName(cuenta.name) === normalizado);
    return encontrada || null;
}

// Crea una cuenta validando nombre, PIN y unicidad (RF-1, RF-2, RF-3).
// Devuelve { ok, cuentas, error }: en fallo, `cuentas` es el array intacto
// recibido; en éxito, un array nuevo con la cuenta añadida (sessions vacía).
function registerAccount(cuentas, name, pin) {
    if (!isValidName(name)) {
        return { ok: false, cuentas, error: 'Escribe un nombre válido.' };
    }
    if (!isValidPin(pin)) {
        return { ok: false, cuentas, error: 'El PIN debe tener 4 dígitos.' };
    }
    if (findAccount(cuentas, name)) {
        return { ok: false, cuentas, error: 'Ese nombre ya está en uso.' };
    }
    const nuevaCuenta = { name: name.trim(), pin, sessions: [] };
    return { ok: true, cuentas: [...cuentas, nuevaCuenta], error: null };
}

// Inicia sesión con nombre y PIN. El error es único e idéntico para
// «nombre inexistente» y «PIN incorrecto»: no revela cuál de los dos
// datos es el incorrecto (RF-4, RF-5).
function login(cuentas, name, pin) {
    const cuenta = findAccount(cuentas, name);
    if (!cuenta || cuenta.pin !== pin) {
        return { ok: false, nombre: null, error: 'Nombre o PIN incorrectos.' };
    }
    return { ok: true, nombre: normalizeName(cuenta.name), error: null };
}

// Decide la vista inicial según la sesión persistida: sin sesión activa,
// con una clave activa que ya no corresponde a ninguna cuenta, o con una
// cuenta válida (RF-6, RF-7, RF-8). Devuelve el nombre tal cual se registró.
function resolveSession(cuentas, activa) {
    if (typeof activa !== 'string' || activa.trim() === '') {
        return { estado: 'acceso', nombre: null };
    }
    const cuenta = findAccount(cuentas, activa);
    if (!cuenta) {
        return { estado: 'acceso', nombre: null };
    }
    return { estado: 'app', nombre: cuenta.name };
}

// Añade una sesión a la cuenta activa sin tocar a las demás (RF-9).
// Fechas SOLO por parámetro (principio 3): 'hoy' lo pasa el llamador y
// sirve para rechazar fechas futuras. Devuelve { ok, cuentas, error }:
// en fallo, `cuentas` es el array intacto recibido.
function addSessionToAccount(cuentas, nombreActivo, sesion, hoy) {
    const cuenta = nombreActivo ? findAccount(cuentas, nombreActivo) : null;
    if (!cuenta) {
        return { ok: false, cuentas, error: 'No hay sesión iniciada.' };
    }
    if (!isValidSession(sesion)) {
        return { ok: false, cuentas, error: 'La sesión no es válida.' };
    }
    if (sesion.date > hoy) {
        return { ok: false, cuentas, error: 'La fecha no puede ser futura.' };
    }
    // Solo se sustituye el objeto de la cuenta activa; el resto queda con
    // la MISMA referencia (byte idéntico) y el array original no se muta
    const sesionesPrevias = Array.isArray(cuenta.sessions) ? cuenta.sessions : [];
    const cuentasNuevas = cuentas.map((c) =>
        c === cuenta ? { ...c, sessions: [...sesionesPrevias, sesion] } : c
    );
    return { ok: true, cuentas: cuentasNuevas, error: null };
}

// Vacía las sesiones de la cuenta activa sin tocar a las demás (RF-10).
// Nunca hace `removeItem` de la clave vieja (RF-12). Devuelve un array
// nuevo; si no hay cuenta activa válida, devuelve el recibido intacto.
function clearAccountData(cuentas, nombreActivo) {
    const cuenta = nombreActivo ? findAccount(cuentas, nombreActivo) : null;
    if (!cuenta) {
        return cuentas;
    }
    return cuentas.map((c) =>
        c === cuenta ? { ...c, sessions: [] } : c
    );
}

// Frase exacta de confirmación para eliminar una cuenta (RF-11, decisión 6
// del plan): sensible a mayúsculas; el trim() se aplica solo en los extremos.
const FRASE_ELIMINAR = 'ELIMINAR MI CUENTA';

// Elimina la cuenta con ese nombre SOLO si la frase es exacta (RF-11).
// Frase errónea → «La frase no coincide…» (campo 'frase'); nombre
// inexistente → «No hay ninguna cuenta…» (campo 'nombre'); en cualquier
// fallo, CERO cambios (misma referencia). Inmutable: devuelve un array
// nuevo sin la cuenta eliminada.
function resetAccount(cuentas, name, frase, fraseEsperada) {
    if (typeof frase !== 'string' || frase.trim() !== fraseEsperada) {
        return {
            ok: false, cuentas, campo: 'frase',
            error: 'La frase no coincide. No se ha borrado nada.'
        };
    }
    const cuenta = findAccount(cuentas, name);
    if (!cuenta) {
        return {
            ok: false, cuentas, campo: 'nombre',
            error: 'No hay ninguna cuenta con ese nombre.'
        };
    }
    return { ok: true, cuentas: cuentas.filter((c) => c !== cuenta), campo: null, error: null };
}

// ── Capa de almacenamiento de cuentas (spec 004) ──
// Claves nuevas y fijas (constitución §5). La clave antigua
// 'diario-estudio-sesiones' NO se lee ni se borra jamás (RF-12).
const ACCOUNTS_KEY = 'diario-estudio-cuentas';
const ACTIVE_KEY = 'diario-estudio-activa';

// Lee las cuentas; ante cualquier fallo (sin storage, JSON corrupto)
// devuelve []. Nunca lanza (constitución §5).
function loadAccounts() {
    try {
        const crudo = localStorage.getItem(ACCOUNTS_KEY);
        if (!crudo) {
            return [];
        }
        const cuentas = JSON.parse(crudo);
        return Array.isArray(cuentas) ? cuentas : [];
    } catch (error) {
        return [];
    }
}

// Guarda el array de cuentas; true si se escribió, false si falló.
function saveAccounts(cuentas) {
    try {
        localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(cuentas));
        return true;
    } catch (error) {
        return false;
    }
}

// Nombre de la cuenta con sesión iniciada, o null (sin sesión, vacío o fallo).
function loadActiveAccount() {
    try {
        const valor = localStorage.getItem(ACTIVE_KEY);
        return typeof valor === 'string' && valor.trim() !== '' ? valor : null;
    } catch (error) {
        return null;
    }
}

// Persiste la sesión iniciada; true si se escribió, false si falló.
function saveActiveAccount(nombre) {
    try {
        localStorage.setItem(ACTIVE_KEY, nombre);
        return true;
    } catch (error) {
        return false;
    }
}

// Cierra la sesión; true aunque no hubiera nada que borrar (idempotente).
function clearActiveAccount() {
    try {
        localStorage.removeItem(ACTIVE_KEY);
        return true;
    } catch (error) {
        return false;
    }
}

// Arranque de vistas (RF-6, RF-7, RF-12): sin sesión → pantalla de acceso;
// con sesión válida → app. Pinta el nombre de la cuenta activa en la
// cabecera y lo vacía al cerrar sesión (RF-8). Si la estructura de la
// pantalla de acceso aún no existe en el HTML (llega en T5), no cambia nada.
function initViews() {
    const pantallaAcceso = document.getElementById('access-screen');
    const contenidoApp = document.getElementById('app-content');
    if (!pantallaAcceso || !contenidoApp) {
        return;
    }
    const vista = resolveSession(loadAccounts(), loadActiveAccount());
    const enAcceso = vista.estado === 'acceso';
    pantallaAcceso.hidden = !enAcceso;
    contenidoApp.hidden = enAcceso;
    const nombreEl = document.getElementById('account-name');
    if (nombreEl) {
        nombreEl.textContent = enAcceso ? '' : (vista.nombre || '');
    }
}

// ── Cableado de los formularios de acceso (spec 004, T6) ──

// Sesiones que se muestran en la app: las de la cuenta activa; sin sesión
// iniciada o sin esa cuenta, lista vacía. La clave antigua jamás se consulta
// (RF-9, RF-12).
function getVisibleSessions() {
    const activa = loadActiveAccount();
    if (!activa) return [];
    const cuenta = findAccount(loadAccounts(), activa);
    if (!cuenta || !Array.isArray(cuenta.sessions)) return [];
    return cuenta.sessions;
}

// Resultado del envío del formulario de registro (RF-1, RF-2, RF-3).
// Es puro: no toca el DOM ni localStorage; la persistencia entra por el
// parámetro `guardar` que inyecta el handler, así se testea sin tocar el
// almacén del usuario (plan, decisión 9).
function processRegister(cuentas, nombre, pin, guardar) {
    const errores = {
        nombre: isValidName(nombre) ? null : 'Escribe un nombre válido.',
        pin: isValidPin(pin) ? null : 'El PIN debe tener 4 dígitos.',
        formulario: null
    };
    // Un mensaje por campo incorrecto: pueden mostrarse a la vez (RF-2)
    if (errores.nombre || errores.pin) {
        return { ok: false, errores, activa: null };
    }
    const res = registerAccount(cuentas, nombre, pin);
    if (!res.ok) {
        errores.nombre = res.error; // el duplicado se señala bajo el nombre (RF-3)
        return { ok: false, errores, activa: null };
    }
    const activa = normalizeName(nombre);
    if (!guardar(res.cuentas, activa)) {
        // Almacenamiento no disponible: no se simula el éxito (RF-1)
        errores.formulario = 'No se pudo guardar la cuenta. Comprueba el almacenamiento del navegador.';
        return { ok: false, errores, activa: null };
    }
    return { ok: true, errores, activa };
}

// Resultado del envío del formulario de acceso (RF-4, RF-5). El fallo es un
// único mensaje de formulario (no por campo) que no revela cuál de los dos
// datos es el incorrecto.
function processLogin(cuentas, nombre, pin, guardarActiva) {
    const errores = { nombre: null, pin: null, formulario: null };
    const res = login(cuentas, nombre, pin);
    if (!res.ok) {
        errores.formulario = res.error; // «Nombre o PIN incorrectos.» (RF-5)
        return { ok: false, errores, activa: null };
    }
    if (!guardarActiva(res.nombre)) {
        // Almacenamiento no disponible: no se simula el éxito (RF-4)
        errores.formulario = 'No se pudo iniciar sesión. Comprueba el almacenamiento del navegador.';
        return { ok: false, errores, activa: null };
    }
    return { ok: true, errores, activa: res.nombre };
}

// Resultado del envío del formulario de eliminación (RF-11). Sigue el mismo
// patrón que processRegister/processLogin: pura, sin tocar el DOM ni
// localStorage; la escritura entra por el parámetro `guardar`.
// Devuelve `error` (mensaje único) y `errores` para pintar por campo:
// frase errónea → bajo la frase; nombre inexistente → bajo el nombre;
// si la escritura falla, no se simula el éxito (constitución §5).
function processReset(cuentas, nombre, frase, guardar) {
    const errores = { nombre: null, frase: null, formulario: null };
    const res = resetAccount(cuentas, nombre, frase, FRASE_ELIMINAR);
    if (!res.ok) {
        if (res.campo === 'frase') errores.frase = res.error;
        else errores.nombre = res.error;
        return { ok: false, error: res.error, errores, cuentas };
    }
    if (!guardar(res.cuentas)) {
        // Escritura que falla: sin éxito aparente (RF-1, RF-4)
        const error = 'No se pudo eliminar la cuenta. Comprueba el almacenamiento del navegador.';
        errores.formulario = error;
        return { ok: false, error, errores, cuentas };
    }
    return { ok: true, error: null, errores, cuentas: res.cuentas };
}

// Pinta (o vacía) los mensajes de un formulario: uno por campo + uno general.
// Cada hueco se pinta solo si existe en el HTML: el formulario de acceso usa
// solo el mensaje general porque el error de login es único (RF-5) y el de
// registro no tiene campo de frase.
function paintAccessErrors(prefijo, errores) {
    const pintar = (id, texto) => {
        const el = document.getElementById(id);
        if (el) el.textContent = texto || '';
    };
    pintar(`${prefijo}-name-error`, errores.nombre);
    pintar(`${prefijo}-pin-error`, errores.pin);
    pintar(`${prefijo}-phrase-error`, errores.frase);
    pintar(`${prefijo}-error`, errores.formulario);
}

if (typeof window !== 'undefined') {
    const registerForm = document.getElementById('register-form');
    const loginForm = document.getElementById('login-form');
    const registerNameInput = document.getElementById('register-name');
    const registerPinInput = document.getElementById('register-pin');
    const loginNameInput = document.getElementById('login-name');
    const loginPinInput = document.getElementById('login-pin');

    registerForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const resultado = processRegister(
            loadAccounts(),
            registerNameInput.value,
            registerPinInput.value,
            // Crea la cuenta y deja la sesión iniciada; si falla cualquiera de
            // las dos escrituras, se muestra el error y no se entra (RF-1)
            (cuentas, activa) => saveAccounts(cuentas) && saveActiveAccount(activa)
        );
        paintAccessErrors('register', resultado.errores);
        if (!resultado.ok) return;
        // Éxito: se limpia el PIN de la pantalla y se entra directo a la app
        registerNameInput.value = '';
        registerPinInput.value = '';
        initViews();
        updateUI();
    });

    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const resultado = processLogin(
            loadAccounts(),
            loginNameInput.value,
            loginPinInput.value,
            (activa) => saveActiveAccount(activa)
        );
        paintAccessErrors('login', resultado.errores);
        if (!resultado.ok) return;
        // Éxito: se limpia el PIN de la pantalla y se entra directo a la app
        loginNameInput.value = '';
        loginPinInput.value = '';
        initViews();
        updateUI();
    });

    // ── Cerrar sesión (RF-8, T9): solo se borra la sesión activa; las
    // cuentas y sus datos quedan intactos ──
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            clearActiveAccount();
            initViews();
        });
    }

    // ── Eliminar cuenta con frase exacta (RF-11, T9) ──
    const resetForm = document.getElementById('reset-form');
    const resetNameInput = document.getElementById('reset-name');
    const resetPhraseInput = document.getElementById('reset-phrase');
    const resetOk = document.getElementById('reset-ok');
    if (resetForm) {
        resetForm.addEventListener('submit', (e) => {
            e.preventDefault();
            if (resetOk) resetOk.textContent = '';
            const resultado = processReset(
                loadAccounts(),
                resetNameInput.value,
                resetPhraseInput.value,
                // Si la escritura falla no se simula el éxito (constitución §5)
                (cuentas) => saveAccounts(cuentas)
            );
            paintAccessErrors('reset', resultado.errores);
            if (!resultado.ok) return;
            // Éxito: se limpia el formulario, se cierra la sesión si era la
            // cuenta activa y se avisa (el nombre queda libre para reusarse)
            resetNameInput.value = '';
            resetPhraseInput.value = '';
            clearActiveAccount();
            initViews();
            if (resetOk) resetOk.textContent = 'Cuenta eliminada.';
        });
    }
}

// Inicializar solo en navegador
if (typeof window !== 'undefined') {
    initDateDisplay();
    initHeatmapInteractions();
    initViews();
    updateUI();
}

// Exportar para Node.js (tests)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        formatDateLocal,
        parseDateLocal,
        buildDateLocal,
        getHeatLevel,
        getMondayOfWeek,
        getWeekStart,
        isValidSession,
        calculateHeatMapData,
        calculateWeekMinutes,
        calculateMonthDays,
        calculateStreak,
        calculateBestStreak,
        getStreakAnimation,
        getCounterAnimation,
        normalizeName,
        isValidName,
        isValidPin,
        findAccount,
        registerAccount,
        login,
        resolveSession,
        loadAccounts,
        saveAccounts,
        loadActiveAccount,
        saveActiveAccount,
        clearActiveAccount,
        processRegister,
        processLogin,
        addSessionToAccount,
        clearAccountData,
        resetAccount,
        processReset,
        FRASE_ELIMINAR,
        paintAccessErrors,
        isStorageAvailable
    };
}
