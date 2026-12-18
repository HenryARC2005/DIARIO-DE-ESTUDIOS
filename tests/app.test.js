const { describe, it, beforeEach, afterEach, after } = require('node:test');
const assert = require('node:assert');
const { 
  getHeatLevel, 
  getMondayOfWeek, 
  calculateHeatMapData,
  parseDateLocal,
  formatDateLocal,
  loadSessions,
  saveSessions,
  isStorageAvailable,
  calculateWeekMinutes,
  calculateMonthDays,
  calculateStreak,
  calculateBestStreak,
  isValidSession,
  getStreakAnimation,
  getCounterAnimation
} = require('../app.js');

// Mock localStorage for testing
const mockStorage = new Map();

const originalLocalStorage = globalThis.localStorage;

// Set up localStorage mock BEFORE any tests run
globalThis.localStorage = {
  getItem: (key) => mockStorage.get(key) || null,
  setItem: (key, value) => mockStorage.set(key, value),
  removeItem: (key) => mockStorage.delete(key),
  clear: () => mockStorage.clear()
};

// Also set localStorage directly for the module
globalThis.localStorage = globalThis.localStorage;

// Helper to reset mock storage
function resetMockStorage() {
  mockStorage.clear();
}

describe('getHeatLevel', () => {
  it('0 → 0', () => assert.strictEqual(getHeatLevel(0), 0));
  it('15 → 1', () => assert.strictEqual(getHeatLevel(15), 1));
  it('30 → 1', () => assert.strictEqual(getHeatLevel(30), 1));
  it('31 → 2', () => assert.strictEqual(getHeatLevel(31), 2));
  it('60 → 2', () => assert.strictEqual(getHeatLevel(60), 2));
  it('61 → 3', () => assert.strictEqual(getHeatLevel(61), 3));
  it('120 → 3', () => assert.strictEqual(getHeatLevel(120), 3));
  it('121 → 4', () => assert.strictEqual(getHeatLevel(121), 4));
  it('1000 → 4', () => assert.strictEqual(getHeatLevel(1000), 4));
});

describe('getMondayOfWeek', () => {
  it('lunes → mismo día', () => assert.strictEqual(getMondayOfWeek('2025-07-14'), '2025-07-14'));
  it('martes → lunes anterior', () => assert.strictEqual(getMondayOfWeek('2025-07-15'), '2025-07-14'));
  it('domingo → lunes anterior', () => assert.strictEqual(getMondayOfWeek('2025-07-20'), '2025-07-14'));
});

describe('calculateHeatMapData', () => {
  const today = '2025-07-14'; // lunes
  const baseSessions = [
    { id: 1, date: '2025-07-14', topic: 'JS', minutes: 45 },
    { id: 2, date: '2025-07-13', topic: 'React', minutes: 30 },
    { id: 3, date: '2025-07-13', topic: 'TS', minutes: 20 }, // mismo día = 50 min
  ];

  it('devuelve array de 84 celdas', () => {
    const data = calculateHeatMapData(baseSessions, today);
    assert.strictEqual(data.length, 84);
  });

  it('cada celda tiene propiedades requeridas', () => {
    const data = calculateHeatMapData(baseSessions, today);
    for (const cell of data) {
      assert.ok('date' in cell);
      assert.ok('minutes' in cell);
      assert.ok('level' in cell);
      assert.ok('isFuture' in cell);
      assert.ok('isToday' in cell);
    }
  });

  it('nivel 0 para 0 minutos', () => {
    const data = calculateHeatMapData([], today);
    for (const cell of data) {
      if (!cell.isFuture) assert.strictEqual(cell.level, 0);
    }
  });

  it('umbrales: 1–30 → 1, 31–60 → 2, 61–120 → 3, 121+ → 4', () => {
    const sessions = [
      { date: '2025-07-14', topic: 'JS', minutes: 15 },   // nivel 1
      { date: '2025-07-13', topic: 'React', minutes: 45 },   // nivel 2
      { date: '2025-07-12', topic: 'TS', minutes: 90 },   // nivel 3
      { date: '2025-07-11', topic: 'Python', minutes: 200 },  // nivel 4
    ];
    const data = calculateHeatMapData(sessions, today);
    const byDate = Object.fromEntries(data.map(c => [c.date, c]));
    assert.strictEqual(byDate['2025-07-14'].level, 1);
    assert.strictEqual(byDate['2025-07-13'].level, 2);
    assert.strictEqual(byDate['2025-07-12'].level, 3);
    assert.strictEqual(byDate['2025-07-11'].level, 4);
  });

  it('suma minutos mismo día antes de asignar nivel', () => {
    const sessions = [
      { date: '2025-07-14', topic: 'JS', minutes: 20 },
      { date: '2025-07-14', topic: 'React', minutes: 35 },  // total 55 → nivel 2
    ];
    const data = calculateHeatMapData(sessions, today);
    const todayCell = data.find(c => c.isToday);
    assert.strictEqual(todayCell.minutes, 55);
    assert.strictEqual(todayCell.level, 2);
  });

  it('días futuros → isFuture=true, level=-1', () => {
    const data = calculateHeatMapData([], today);
    const futureCells = data.filter(c => c.isFuture);
    assert.ok(futureCells.length > 0);
    for (const cell of futureCells) {
      assert.strictEqual(cell.level, -1);
    }
  });

  it('hoy → isToday=true', () => {
    const data = calculateHeatMapData([], today);
    const todayCell = data.find(c => c.isToday);
    assert.ok(todayCell);
    assert.strictEqual(todayCell.isToday, true);
  });

  it('rango exacto 84 días (12 semanas)', () => {
    const data = calculateHeatMapData([], today);
    const dates = data.map(c => c.date).sort();
    const first = new Date(dates[0]);
    const last = new Date(dates[83]);
    const diffDays = (last - first) / (1000*60*60*24);
    assert.strictEqual(diffDays, 83); // 84 días = 83 diff
  });

  it('año bisiesto (29 feb)', () => {
    const leapToday = '2024-02-29';
    const data = calculateHeatMapData([], leapToday);
    assert.strictEqual(data.length, 84);
    const feb29 = data.find(c => c.date === '2024-02-29');
    assert.ok(feb29);
  });

  it('DST: rango usa fechas locales', () => {
    const data = calculateHeatMapData([], today);
    for (const cell of data) {
      assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(cell.date));
    }
  });
});

describe('calculateWeekMinutes (lunes → today, local)', () => {
  // Fechas fijas (2025-07-14 es lunes, 2025-07-20 es domingo)
  it('suma sesiones del lunes de la semana de today hasta today', () => {
    const sessions = [
      { id: 1, date: '2025-07-14', topic: 'Lunes', minutes: 30 },      // lunes (en rango)
      { id: 2, date: '2025-07-16', topic: 'Miércoles', minutes: 45 },  // hoy (en rango)
      { id: 3, date: '2025-07-13', topic: 'Domingo anterior', minutes: 100 }, // semana pasada (fuera)
      { id: 4, date: '2025-07-17', topic: 'Jueves futuro', minutes: 200 },    // posterior a today (fuera)
    ];
    assert.strictEqual(calculateWeekMinutes(sessions, '2025-07-16'), 75);
  });

  it('today domingo: cuenta lunes a domingo de esa semana', () => {
    const sessions = [
      { id: 1, date: '2025-07-14', topic: 'Lunes', minutes: 10 },
      { id: 2, date: '2025-07-20', topic: 'Domingo (hoy)', minutes: 20 },
      { id: 3, date: '2025-07-13', topic: 'Domingo anterior', minutes: 40 },
    ];
    assert.strictEqual(calculateWeekMinutes(sessions, '2025-07-20'), 30);
  });

  it('today lunes: solo cuenta desde hoy', () => {
    const sessions = [
      { id: 1, date: '2025-07-14', topic: 'Lunes (hoy)', minutes: 50 },
      { id: 2, date: '2025-07-13', topic: 'Domingo anterior', minutes: 999 },
    ];
    assert.strictEqual(calculateWeekMinutes(sessions, '2025-07-14'), 50);
  });

  it('suma varias sesiones del mismo día', () => {
    const sessions = [
      { id: 1, date: '2025-07-15', topic: 'A', minutes: 20 },
      { id: 2, date: '2025-07-15', topic: 'B', minutes: 25 },
    ];
    assert.strictEqual(calculateWeekMinutes(sessions, '2025-07-16'), 45);
  });

  it('sin sesiones → 0', () => {
    assert.strictEqual(calculateWeekMinutes([], '2025-07-16'), 0);
  });
});

describe('calculateMonthDays (día 1 → today, local)', () => {
  it('cuenta días únicos del mes de `today`, no del reloj real', () => {
    const sessions = [
      { id: 1, date: '2025-07-10', topic: 'A', minutes: 30 }, // dentro de julio 2025
      { id: 2, date: '2025-07-11', topic: 'B', minutes: 45 }, // otro día del mes
      { id: 3, date: '2025-07-11', topic: 'C', minutes: 15 }, // mismo día → cuenta 1 vez
      { id: 4, date: '2025-06-30', topic: 'D', minutes: 60 }, // mes anterior → fuera
      { id: 5, date: '2025-07-20', topic: 'E', minutes: 60 }, // posterior a today → fuera
    ];
    assert.strictEqual(calculateMonthDays(sessions, '2025-07-16'), 2);
  });

  it('sin sesiones → 0', () => {
    assert.strictEqual(calculateMonthDays([], '2025-07-16'), 0);
  });
});

describe('calculateStreak (hoy → atrás, local)', () => {
  it('racha viva: sin sesión hoy pero sí ayer → cuenta desde ayer', () => {
    // today = 2025-07-16 (miércoles); sesión el 15 → racha 1
    const sessions = [{ id: 1, date: '2025-07-15', topic: 'A', minutes: 30 }];
    assert.strictEqual(calculateStreak(sessions, '2025-07-16'), 1);
  });

  it('racha consecutiva desde hoy', () => {
    const sessions = [
      { id: 1, date: '2025-07-16', topic: 'A', minutes: 30 },
      { id: 2, date: '2025-07-15', topic: 'B', minutes: 30 },
      { id: 3, date: '2025-07-14', topic: 'C', minutes: 30 },
    ];
    assert.strictEqual(calculateStreak(sessions, '2025-07-16'), 3);
  });

  it('sin sesiones → 0', () => {
    assert.strictEqual(calculateStreak([], '2025-07-16'), 0);
  });
});

describe('calculateBestStreak (histórico, excluye futuras)', () => {
  it('las fechas futuras no suman (AGENTS.md)', () => {
    // today = 2025-07-16; sesión del 17 (futura) no debe unirse a la racha
    const sessions = [
      { id: 1, date: '2025-07-16', topic: 'A', minutes: 30 },
      { id: 2, date: '2025-07-17', topic: 'Futura', minutes: 30 },
    ];
    assert.strictEqual(calculateBestStreak(sessions, '2025-07-16'), 1);
  });

  it('mejor racha histórica entre fechas pasadas', () => {
    const sessions = [
      { id: 1, date: '2025-06-01', topic: 'A', minutes: 10 },
      { id: 2, date: '2025-06-02', topic: 'B', minutes: 10 },
      { id: 3, date: '2025-06-03', topic: 'C', minutes: 10 },
      { id: 4, date: '2025-07-14', topic: 'D', minutes: 10 },
      { id: 5, date: '2025-07-15', topic: 'E', minutes: 10 },
      { id: 6, date: '2025-07-16', topic: 'F', minutes: 10 },
      { id: 7, date: '2025-07-16', topic: 'G', minutes: 10 }, // mismo día → cuenta 1
    ];
    assert.strictEqual(calculateBestStreak(sessions, '2025-07-16'), 3);
  });
});

describe('loadSessions filtra datos corruptos', () => {
  beforeEach(() => {
    resetMockStorage();
  });

  it('filtra sesiones con date inválido', () => {
    const corruptData = [
      { id: 1, date: '2025-07-14', topic: 'JS', minutes: 30 },
      { id: 2, date: 'invalid-date', topic: 'React', minutes: 45 },
      { id: 3, date: '2025-07-13', topic: 'TS', minutes: 20 },
    ];
    globalThis.localStorage.setItem('diario-estudio-sesiones', JSON.stringify(corruptData));
    
    const consoleSpy = console.warn;
    let warningLogged = false;
    console.warn = (msg) => { if (msg.includes('Sesión inválida')) warningLogged = true; };
    
    const sessions = loadSessions();
    
    console.warn = consoleSpy;
    assert.strictEqual(sessions.length, 2);
    assert.ok(warningLogged);
    assert.ok(!sessions.find(s => s.date === 'invalid-date'));
  });

  it('filtra sesiones con minutes ≤ 0', () => {
    const corruptData = [
      { id: 1, date: '2025-07-14', topic: 'JS', minutes: 30 },
      { id: 2, date: '2025-07-13', topic: 'React', minutes: 0 },
      { id: 3, date: '2025-07-12', topic: 'TS', minutes: -5 },
    ];
    globalThis.localStorage.setItem('diario-estudio-sesiones', JSON.stringify(corruptData));
    
    const consoleSpy = console.warn;
    let warningLogged = false;
    console.warn = (msg) => { if (msg.includes('Sesión inválida')) warningLogged = true; };
    
    const sessions = loadSessions();
    
    console.warn = consoleSpy;
    assert.strictEqual(sessions.length, 1);
    assert.ok(warningLogged);
  });

  it('filtra sesiones con topic vacío', () => {
    const corruptData = [
      { id: 1, date: '2025-07-14', topic: 'JS', minutes: 30 },
      { id: 2, date: '2025-07-13', topic: '', minutes: 45 },
      { id: 3, date: '2025-07-12', topic: '   ', minutes: 20 },
    ];
    globalThis.localStorage.setItem('diario-estudio-sesiones', JSON.stringify(corruptData));
    
    const consoleSpy = console.warn;
    let warningLogged = false;
    console.warn = (msg) => { if (msg.includes('Sesión inválida')) warningLogged = true; };
    
    const sessions = loadSessions();
    
    console.warn = consoleSpy;
    assert.strictEqual(sessions.length, 1);
    assert.ok(warningLogged);
  });

  it('mantiene sesiones válidas', () => {
    const validData = [
      { id: 1, date: '2025-07-14', topic: 'JS', minutes: 30 },
      { id: 2, date: '2025-07-13', topic: 'React', minutes: 45 },
    ];
    globalThis.localStorage.setItem('diario-estudio-sesiones', JSON.stringify(validData));
    
    const sessions = loadSessions();
    assert.strictEqual(sessions.length, 2);
  });

  it('array vacío si no hay datos', () => {
    globalThis.localStorage.removeItem('diario-estudio-sesiones');
    const sessions = loadSessions();
    assert.deepStrictEqual(sessions, []);
  });
});

// Caso límite: navegador sin localStorage (modo incógnito, políticas de seguridad...)
describe('degradación grácil sin localStorage', () => {
  const storageRoto = {
    getItem() { throw new DOMException('bloqueado', 'SecurityError'); },
    setItem() { throw new DOMException('bloqueado', 'SecurityError'); },
    removeItem() { throw new DOMException('bloqueado', 'SecurityError'); },
  };
  let storageGuardado;

  beforeEach(() => {
    storageGuardado = globalThis.localStorage;
    globalThis.localStorage = storageRoto;
  });

  afterEach(() => {
    globalThis.localStorage = storageGuardado;
  });

  it('loadSessions devuelve [] sin lanzar', () => {
    assert.doesNotThrow(() => loadSessions());
    assert.deepStrictEqual(loadSessions(), []);
  });

  it('saveSessions no lanza', () => {
    assert.doesNotThrow(() => saveSessions([{ id: 1, date: '2025-07-14', topic: 'JS', minutes: 30 }]));
  });

  it('isStorageAvailable devuelve false sin storage', () => {
    assert.strictEqual(isStorageAvailable(), false);
  });

  it('isStorageAvailable devuelve true con storage funcional', () => {
    globalThis.localStorage = storageGuardado;
    assert.strictEqual(isStorageAvailable(), true);
  });
});

// Spec 002 — Animación del número de racha: decisión de disparo (lógica pura).
// Valores puros: no tocan DOM, localStorage ni fechas (constitución §3).
describe('getStreakAnimation', () => {
  // RF-1: solo el guardado con incremento exacto de +1 anima
  it('save + N→N+1 → count', () => {
    assert.strictEqual(getStreakAnimation(3, 4, 'save'), 'count');
  });

  it('save + 0→1 → count (primer día)', () => {
    assert.strictEqual(getStreakAnimation(0, 1, 'save'), 'count');
  });

  it('save sin cambio de racha → none', () => {
    assert.strictEqual(getStreakAnimation(4, 4, 'save'), 'none');
  });

  it('save con salto que no es +1 → none', () => {
    assert.strictEqual(getStreakAnimation(4, 6, 'save'), 'none'); // sube de más
    assert.strictEqual(getStreakAnimation(4, 3, 'save'), 'none'); // baja
  });

  // RF-3: reset con racha mostrada > 0
  it('reset >0→0 → pop', () => {
    assert.strictEqual(getStreakAnimation(5, 0, 'reset'), 'pop');
  });

  it('reset estando ya en 0 → none', () => {
    assert.strictEqual(getStreakAnimation(0, 0, 'reset'), 'none');
  });

  // RF-4: solo RF-1 (save con +1) y RF-3 (reset >0→0) animan
  it('refresh con cambio → none (otras pestañas/intervalo)', () => {
    assert.strictEqual(getStreakAnimation(3, 4, 'refresh'), 'none');
  });

  it('primer pintado (previous null) → none', () => {
    assert.strictEqual(getStreakAnimation(null, 7, 'refresh'), 'none');
    assert.strictEqual(getStreakAnimation(null, 7, 'save'), 'none');
  });
});

// Spec 003 — Animación de los contadores secundarios: decisión de disparo (lógica pura).
// Igual que getStreakAnimation pero sin la regla de +1: cualquier incremento del valor
// mostrado anima (RF-1) y el reset con valor ejecuta pop (RF-4). Sin DOM, localStorage
// ni fechas (constitución §3).
describe('getCounterAnimation', () => {
  it('save 0→45 → count (primer incremento)', () => {
    assert.strictEqual(getCounterAnimation(0, 45, 'save'), 'count');
  });

  it('save 30→60 → count', () => {
    assert.strictEqual(getCounterAnimation(30, 60, 'save'), 'count');
  });

  // RF-2: sin cambio de valor → sin animación (mismo día o récord igualado)
  it('save 10→10 → none (sin cambio)', () => {
    assert.strictEqual(getCounterAnimation(10, 10, 'save'), 'none');
  });

  // Carrera semana/mes + guardado: manda el resultado neto (baja → sin animación)
  it('save 120→45 → none (neto de la carrera)', () => {
    assert.strictEqual(getCounterAnimation(120, 45, 'save'), 'none');
  });

  // RF-7: primer pintado (previous null) nunca anima
  it('save con previous null → none (primer pintado)', () => {
    assert.strictEqual(getCounterAnimation(null, 7, 'save'), 'none');
  });

  it('save 999→1000 → count (multi-cifra)', () => {
    assert.strictEqual(getCounterAnimation(999, 1000, 'save'), 'count');
  });

  // RF-4: reset con valor mostrado > 0 → corte + pop
  it('reset 7→0 → pop', () => {
    assert.strictEqual(getCounterAnimation(7, 0, 'reset'), 'pop');
  });

  // RF-5: reset estando ya en 0 → sin animación (doble reset)
  it('reset 0→0 → none', () => {
    assert.strictEqual(getCounterAnimation(0, 0, 'reset'), 'none');
  });

  it('reset con previous null → none', () => {
    assert.strictEqual(getCounterAnimation(null, 0, 'reset'), 'none');
  });

  // RF-6/RF-8/RF-11: repintados sin acción (cambio de periodo, refresh) → nunca animan
  it('refresh 3→99 → none (aumento sin acción)', () => {
    assert.strictEqual(getCounterAnimation(3, 99, 'refresh'), 'none');
  });

  it('refresh 99→0 → none (descenso por cambio de periodo)', () => {
    assert.strictEqual(getCounterAnimation(99, 0, 'refresh'), 'none');
  });

  // RF-11: lista cerrada de disparos → cualquier otra acción no anima
  it('acción desconocida → none', () => {
    assert.strictEqual(getCounterAnimation(5, 10, 'otra'), 'none');
  });
});

// Restaurar localStorage cuando terminan TODOS los tests.
// IMPORTANTE: los `it` se ejecutan después de cargar el archivo, así que
// restaurar a nivel de módulo rompería los tests (localStorage quedaría undefined).
after(() => {
  globalThis.localStorage = originalLocalStorage;
});
