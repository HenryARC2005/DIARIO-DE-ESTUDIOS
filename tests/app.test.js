const { describe, it, beforeEach, afterEach, after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { 
  getHeatLevel, 
  getMondayOfWeek, 
  calculateHeatMapData,
  parseDateLocal,
  formatDateLocal,
  isStorageAvailable,
  calculateWeekMinutes,
  calculateMonthDays,
  calculateStreak,
  calculateBestStreak,
  isValidSession,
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
  paintAccessErrors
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

// ── Spec 004 — T1: identidad y validación de cuentas ──
describe('normalizeName', () => {
  it('recorta espacios de los extremos y pasa a minúsculas', () => {
    assert.strictEqual(normalizeName('  Ana '), 'ana');
  });

  it('conserva las letras con tilde y la ñ', () => {
    assert.strictEqual(normalizeName('  JoséÑ '), 'joséñ');
  });
});

describe('isValidName (RF-2)', () => {
  it('acepta nombres normales con letras, números, espacios y ._ -', () => {
    assert.strictEqual(isValidName('Ana'), true);
    assert.strictEqual(isValidName('Ana María 123'), true);
    assert.strictEqual(isValidName('a._-b'), true);
  });

  it('acepta un nombre de exactamente 30 caracteres (límite)', () => {
    assert.strictEqual(isValidName('a'.repeat(30)), true);
  });

  it('rechaza nombre vacío o compuesto solo por espacios', () => {
    assert.strictEqual(isValidName(''), false);
    assert.strictEqual(isValidName('    '), false);
  });

  it('rechaza nombres de más de 30 caracteres', () => {
    assert.strictEqual(isValidName('a'.repeat(31)), false);
  });

  it('rechaza caracteres no permitidos (símbolos, emoji, HTML)', () => {
    assert.strictEqual(isValidName('Ana!'), false);
    assert.strictEqual(isValidName('user@mail'), false);
    assert.strictEqual(isValidName('Ana😀'), false);
    assert.strictEqual(isValidName('<script>'), false);
  });
});

describe('isValidPin (RF-2)', () => {
  it('acepta exactamente 4 dígitos, incluidos los degenerados', () => {
    assert.strictEqual(isValidPin('1234'), true);
    assert.strictEqual(isValidPin('0000'), true);
    assert.strictEqual(isValidPin('1111'), true);
  });

  it('rechaza longitudes distintas de 4', () => {
    assert.strictEqual(isValidPin(''), false);
    assert.strictEqual(isValidPin('123'), false);
    assert.strictEqual(isValidPin('12345'), false);
  });

  it('rechaza letras, espacios y símbolos', () => {
    assert.strictEqual(isValidPin('12a4'), false);
    assert.strictEqual(isValidPin('12 4'), false);
    assert.strictEqual(isValidPin('123-'), false);
  });
});

describe('findAccount (RF-3)', () => {
  const cuentas = [
    { name: 'Ana', pin: '1111' },
    { name: 'Luis', pin: '2222' }
  ];

  it('encuentra la cuenta sin distinguir mayúsculas ni espacios exteriores', () => {
    assert.strictEqual(findAccount(cuentas, ' aNA '), cuentas[0]);
  });

  it('devuelve null si el nombre no corresponde a ninguna cuenta', () => {
    assert.strictEqual(findAccount(cuentas, 'Pedro'), null);
  });

  it('devuelve null con la lista vacía', () => {
    assert.strictEqual(findAccount([], 'Ana'), null);
  });
});

// ── Spec 004 — T2: registro de cuentas ──
describe('registerAccount (RF-1, RF-2, RF-3)', () => {
  const base = [
    { name: 'Ana', pin: '1111', sessions: [{ date: '2026-10-07', topic: 'Python', minutes: 30 }] }
  ];

  it('crea la cuenta válida con sessions vacía, recortando el nombre', () => {
    const res = registerAccount(base, ' Luis ', '2222');
    assert.strictEqual(res.ok, true);
    assert.strictEqual(res.error, null);
    assert.strictEqual(res.cuentas.length, 2);
    assert.deepStrictEqual(res.cuentas[1], { name: 'Luis', pin: '2222', sessions: [] });
  });

  it('las cuentas previas quedan intactas y el array original no se toca', () => {
    const res = registerAccount(base, 'Luis', '2222');
    assert.deepStrictEqual(res.cuentas[0], base[0]);
    assert.strictEqual(base.length, 1);
    assert.notStrictEqual(res.cuentas, base);
  });

  it('rechaza nombre vacío o solo espacios (RF-2) con error en español', () => {
    const res = registerAccount(base, '   ', '2222');
    assert.strictEqual(res.ok, false);
    assert.strictEqual(res.error, 'Escribe un nombre válido.');
    assert.strictEqual(res.cuentas, base);
  });

  it('rechaza nombre de más de 30 caracteres (RF-2)', () => {
    const res = registerAccount(base, 'a'.repeat(31), '2222');
    assert.strictEqual(res.ok, false);
    assert.strictEqual(res.error, 'Escribe un nombre válido.');
    assert.strictEqual(res.cuentas, base);
  });

  it('rechaza PIN de 3 o 5 dígitos y con letras (RF-2)', () => {
    for (const pin of ['123', '12345', '12a4']) {
      const res = registerAccount(base, 'Luis', pin);
      assert.strictEqual(res.ok, false, `pin ${pin} debía rechazarse`);
      assert.strictEqual(res.error, 'El PIN debe tener 4 dígitos.');
      assert.strictEqual(res.cuentas, base);
    }
  });

  it('con nombre y PIN ambos inválidos avisa primero del nombre (RF-2)', () => {
    const res = registerAccount(base, '', 'xx');
    assert.strictEqual(res.ok, false);
    assert.strictEqual(res.error, 'Escribe un nombre válido.');
    assert.strictEqual(res.cuentas, base);
  });

  it('rechaza duplicado exacto (RF-3)', () => {
    const res = registerAccount(base, 'Ana', '9999');
    assert.strictEqual(res.ok, false);
    assert.strictEqual(res.error, 'Ese nombre ya está en uso.');
    assert.strictEqual(res.cuentas, base);
  });

  it('rechaza duplicado sin distinguir mayúsculas ni espacios (RF-3)', () => {
    const res = registerAccount(base, ' aNA ', '9999');
    assert.strictEqual(res.ok, false);
    assert.strictEqual(res.error, 'Ese nombre ya está en uso.');
    assert.strictEqual(res.cuentas, base);
  });
});

// ── Spec 004 — T3: acceso y sesión ──
describe('login (RF-4, RF-5)', () => {
  const cuentas = [
    { name: 'Ana', pin: '1111', sessions: [{ date: '2026-10-07', topic: 'Python', minutes: 30 }] },
    { name: 'Luis', pin: '2222', sessions: [] }
  ];

  it('credenciales correctas → ok con el nombre normalizado (RF-4)', () => {
    const res = login(cuentas, 'Ana', '1111');
    assert.strictEqual(res.ok, true);
    assert.strictEqual(res.nombre, 'ana');
    assert.strictEqual(res.error, null);
  });

  it('nombre con mayúsculas/espacios distintos también entra (RF-4)', () => {
    const res = login(cuentas, ' aNA ', '1111');
    assert.strictEqual(res.ok, true);
    assert.strictEqual(res.nombre, 'ana');
  });

  it('PIN incorrecto → error único en español (RF-5)', () => {
    const res = login(cuentas, 'Ana', '9999');
    assert.strictEqual(res.ok, false);
    assert.strictEqual(res.nombre, null);
    assert.strictEqual(res.error, 'Nombre o PIN incorrectos.');
  });

  it('nombre inexistente → exactamente el MISMO error (RF-5)', () => {
    const res = login(cuentas, 'Pedro', '1111');
    assert.strictEqual(res.ok, false);
    assert.strictEqual(res.nombre, null);
    assert.strictEqual(res.error, 'Nombre o PIN incorrectos.');
  });

  it('ambos fallos devuelven la misma cadena (no revela cuál falla)', () => {
    const porPin = login(cuentas, 'Ana', '0000');
    const porNombre = login(cuentas, 'Nadie', '1111');
    assert.strictEqual(porPin.error, porNombre.error);
  });

  it('lista vacía o campos vacíos → el mismo error único', () => {
    assert.strictEqual(login([], 'Ana', '1111').error, 'Nombre o PIN incorrectos.');
    assert.strictEqual(login(cuentas, '', '').error, 'Nombre o PIN incorrectos.');
  });
});

describe('resolveSession (RF-6, RF-7, RF-8)', () => {
  const cuentas = [
    { name: 'Ana', pin: '1111', sessions: [] },
    { name: 'Luis', pin: '2222', sessions: [] }
  ];

  it('sin sesión activa → acceso (RF-6)', () => {
    assert.deepStrictEqual(resolveSession(cuentas, null), { estado: 'acceso', nombre: null });
    assert.deepStrictEqual(resolveSession(cuentas, ''), { estado: 'acceso', nombre: null });
    assert.deepStrictEqual(resolveSession(cuentas, undefined), { estado: 'acceso', nombre: null });
  });

  it('con sesión activa válida → app con el nombre tal cual se registró (RF-7)', () => {
    assert.deepStrictEqual(resolveSession(cuentas, 'ana'), { estado: 'app', nombre: 'Ana' });
    // tolera formatos con espacios/mayúsculas en la clave activa
    assert.deepStrictEqual(resolveSession(cuentas, ' ANA '), { estado: 'app', nombre: 'Ana' });
  });

  it('la cuenta activa ya no existe (eliminada) → acceso (RF-8/RF-11)', () => {
    assert.deepStrictEqual(resolveSession(cuentas, 'eliminada'), { estado: 'acceso', nombre: null });
  });

  it('sin cuentas o clave activa corrupta → acceso', () => {
    assert.deepStrictEqual(resolveSession([], 'ana'), { estado: 'acceso', nombre: null });
    assert.deepStrictEqual(resolveSession(cuentas, 123), { estado: 'acceso', nombre: null });
  });
});

// ── Spec 004 — T4: capa de almacenamiento de cuentas ──
describe('capa de almacenamiento de cuentas (T4)', () => {
  beforeEach(() => resetMockStorage());

  it('loadAccounts devuelve [] sin clave guardada', () => {
    assert.deepStrictEqual(loadAccounts(), []);
  });

  it('loadAccounts devuelve las cuentas guardadas', () => {
    const cuentas = [{ name: 'Ana', pin: '1111', sessions: [] }];
    globalThis.localStorage.setItem('diario-estudio-cuentas', JSON.stringify(cuentas));
    assert.deepStrictEqual(loadAccounts(), cuentas);
  });

  it('loadAccounts devuelve [] con JSON corrupto o que no es un array', () => {
    globalThis.localStorage.setItem('diario-estudio-cuentas', '{roto');
    assert.deepStrictEqual(loadAccounts(), []);
    globalThis.localStorage.setItem('diario-estudio-cuentas', '{"no":"array"}');
    assert.deepStrictEqual(loadAccounts(), []);
  });

  it('saveAccounts escribe en diario-estudio-cuentas y devuelve true', () => {
    const cuentas = [{ name: 'Ana', pin: '1111', sessions: [] }];
    assert.strictEqual(saveAccounts(cuentas), true);
    assert.deepStrictEqual(
      JSON.parse(globalThis.localStorage.getItem('diario-estudio-cuentas')),
      cuentas
    );
  });

  it('loadActiveAccount → null sin clave; devuelve el nombre con clave', () => {
    assert.strictEqual(loadActiveAccount(), null);
    globalThis.localStorage.setItem('diario-estudio-activa', 'ana');
    assert.strictEqual(loadActiveAccount(), 'ana');
  });

  it('loadActiveAccount → null si el valor está vacío o no es texto', () => {
    globalThis.localStorage.setItem('diario-estudio-activa', '   ');
    assert.strictEqual(loadActiveAccount(), null);
    // valor no texto en el almacén (el mock lo permite; en un navegador
    // sería la defensa ante datos manipulados/corruptos)
    globalThis.localStorage.setItem('diario-estudio-activa', 123);
    assert.strictEqual(loadActiveAccount(), null);
  });

  it('saveActiveAccount escribe la clave y clearActiveAccount la borra (idempotente)', () => {
    assert.strictEqual(saveActiveAccount('ana'), true);
    assert.strictEqual(globalThis.localStorage.getItem('diario-estudio-activa'), 'ana');
    assert.strictEqual(clearActiveAccount(), true);
    assert.strictEqual(globalThis.localStorage.getItem('diario-estudio-activa'), null);
    // segunda vez: sin clave que borrar, sin fallo
    assert.strictEqual(clearActiveAccount(), true);
  });
});

// RF-12: la clave antigua del historial jamás se lee ni se borra
describe('RF-12: clave antigua intacta (T4)', () => {
  const CLAVE_VIEJA = 'diario-estudio-sesiones';
  const historialPrevio = [{ id: 1791411228970, date: '2025-10-07', topic: 'Trading', minutes: 30 }];

  beforeEach(() => resetMockStorage());

  it('loadAccounts ignora el historial previo y lo deja byte a byte', () => {
    globalThis.localStorage.setItem(CLAVE_VIEJA, JSON.stringify(historialPrevio));
    assert.deepStrictEqual(loadAccounts(), []);
    assert.strictEqual(globalThis.localStorage.getItem(CLAVE_VIEJA), JSON.stringify(historialPrevio));
  });

  it('guardar cuentas o borrar la activa no tocan la clave antigua', () => {
    globalThis.localStorage.setItem(CLAVE_VIEJA, JSON.stringify(historialPrevio));
    saveAccounts([{ name: 'Ana', pin: '1111', sessions: [] }]);
    saveActiveAccount('ana');
    clearActiveAccount();
    assert.strictEqual(globalThis.localStorage.getItem(CLAVE_VIEJA), JSON.stringify(historialPrevio));
    assert.strictEqual(globalThis.localStorage.getItem('diario-estudio-cuentas') !== null, true);
  });
});

// Degradación: sin almacenamiento la capa no lanza (try/catch de la constitución §5)
describe('degradación de la capa de cuentas sin localStorage', () => {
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

  it('loadAccounts → [] y loadActiveAccount → null sin lanzar', () => {
    assert.doesNotThrow(() => loadAccounts());
    assert.deepStrictEqual(loadAccounts(), []);
    assert.strictEqual(loadActiveAccount(), null);
  });

  it('saveAccounts y saveActiveAccount → false; clearActiveAccount → false sin lanzar', () => {
    assert.strictEqual(saveAccounts([]), false);
    assert.strictEqual(saveActiveAccount('ana'), false);
    assert.strictEqual(clearActiveAccount(), false);
  });
});

// ── Spec 004 — T5: contrato de estructura de la pantalla de acceso ──
// Lee el HTML/CSS con fs (sin dependencias): verifica los ids, atributos y
// textos que el cableado de T6 y el arranque de T4 necesitan encontrar.
describe('estructura de la pantalla de acceso (T5)', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, '..', 'styles.css'), 'utf8');

  it('existen las dos vistas: #access-screen y #app-content (RF-6)', () => {
    assert.ok(html.includes('id="access-screen"'), 'falta #access-screen');
    assert.ok(html.includes('id="app-content"'), 'falta #app-content');
  });

  it('el contenido de datos queda dentro de #app-content (RF-6)', () => {
    const iVista = html.indexOf('id="app-content"');
    const iForm = html.indexOf('id="session-form"');
    const iCierre = html.indexOf('</main>');
    assert.ok(iVista !== -1 && iForm !== -1 && iCierre !== -1, 'faltan marcadores');
    assert.ok(iVista < iForm && iForm < iCierre, 'session-form debe estar dentro de app-content');
  });

  it('están los tres formularios: registro, acceso y eliminación (RF-1, RF-4, RF-11)', () => {
    for (const id of ['register-form', 'login-form', 'reset-form']) {
      assert.ok(html.includes(`id="${id}"`), `falta #${id}`);
    }
  });

  it('los dos campos PIN cumplen RNF-4: password + maxlength 4 + numérico + sin autocompletado', () => {
    const campos = html.match(/<input[^>]*id="(register-pin|login-pin)"[^>]*>/g) || [];
    assert.strictEqual(campos.length, 2, 'faltan los dos campos PIN');
    for (const campo of campos) {
      assert.ok(campo.includes('type="password"'), 'el PIN debe ocultarse: ' + campo);
      assert.ok(campo.includes('maxlength="4"'), 'falta maxlength="4": ' + campo);
      assert.ok(campo.includes('inputmode="numeric"'), 'falta inputmode="numeric": ' + campo);
      assert.ok(campo.includes('autocomplete="off"'), 'falta autocomplete="off" (RNF-4): ' + campo);
    }
  });

  it('los tres campos de nombre llevan maxlength="30" (RF-2, RNF-1)', () => {
    const campos = html.match(/<input[^>]*id="(register-name|login-name|reset-name)"[^>]*>/g) || [];
    assert.strictEqual(campos.length, 3, 'faltan campos de nombre');
    for (const campo of campos) {
      assert.ok(campo.includes('maxlength="30"'), 'falta maxlength="30": ' + campo);
    }
  });

  it('cada hueco de mensaje tiene role="alert" (RF-2, RF-5, RNF-3)', () => {
    // El login usa un único mensaje de formulario (RF-5): sin error por campo
    const ids = ['register-name-error', 'register-pin-error', 'register-error',
      'login-error', 'reset-name-error', 'reset-phrase-error', 'reset-error',
      'reset-ok'];
    for (const id of ids) {
      const m = html.match(new RegExp(`<p[^>]*id="${id}"[^>]*>`));
      assert.ok(m, `falta el mensaje #${id}`);
      assert.ok(m[0].includes('role="alert"'), `#${id} debe tener role="alert"`);
    }
  });

  it('la frase de confirmación queda indicada en pantalla (RF-11)', () => {
    assert.ok(html.includes('ELIMINAR MI CUENTA'), 'la frase debe mostrarse al usuario');
  });

  it('los formularios usan novalidate (evita burbujas nativas en otro idioma, RNF-3)', () => {
    const forms = html.match(/<form[^>]*id="(register-form|login-form|reset-form)"[^>]*>/g) || [];
    assert.strictEqual(forms.length, 3, 'faltan formularios');
    for (const form of forms) {
      assert.ok(form.includes('novalidate'), 'falta novalidate: ' + form);
    }
  });

  it('el CSS hace que [hidden] oculta de verdad (evita el destello de la app)', () => {
    // main.container usa display:flex, que vencería al [hidden] del navegador:
    // hace falta una regla global de autor.
    const cssSinComentarios = css.replace(/\/\*[\s\S]*?\*\//g, '');
    assert.ok(/(^|\})\s*\[hidden\]\s*\{[^}]*display:\s*none/.test(cssSinComentarios),
      'falta la regla global [hidden] { display: none } en styles.css');
  });

  it('la pantalla de acceso reutiliza la identidad visual (acento ámbar en la tarjeta)', () => {
    assert.ok(css.includes('.access-card'), 'falta el estilo de la tarjeta de acceso');
    assert.ok(css.includes('.field-error'), 'falta el estilo de los mensajes de error');
  });
});

// ── Spec 004 — T6: lógica del envío de los formularios de acceso ──
// Pura por diseño (plan, decisión 9): la persistencia llega como callback
// `guardar`, así los tests NO tocan el localStorage del usuario (principio 5).
describe('processRegister (RF-1, RF-2, RF-3)', () => {
  const cuentas = [{ name: 'Ana', pin: '1111', sessions: [] }];

  it('nombre y PIN inválidos → un error por campo, sin intentar guardar (RF-2)', () => {
    let llamado = false;
    const res = processRegister(cuentas, '', 'xx', () => { llamado = true; return true; });
    assert.strictEqual(res.ok, false);
    assert.strictEqual(res.errores.nombre, 'Escribe un nombre válido.');
    assert.strictEqual(res.errores.pin, 'El PIN debe tener 4 dígitos.');
    assert.strictEqual(res.errores.formulario, null);
    assert.strictEqual(res.activa, null);
    assert.strictEqual(llamado, false, 'con errores de campo no se debe guardar nada');
  });

  it('solo el nombre inválido → error únicamente bajo el nombre (RF-2)', () => {
    const res = processRegister(cuentas, '   ', '2222', () => true);
    assert.strictEqual(res.ok, false);
    assert.strictEqual(res.errores.nombre, 'Escribe un nombre válido.');
    assert.strictEqual(res.errores.pin, null);
  });

  it('solo el PIN inválido → error únicamente bajo el PIN (RF-2)', () => {
    const res = processRegister(cuentas, 'Luis', '12', () => true);
    assert.strictEqual(res.ok, false);
    assert.strictEqual(res.errores.nombre, null);
    assert.strictEqual(res.errores.pin, 'El PIN debe tener 4 dígitos.');
  });

  it('todo válido → ok, guarda las cuentas nuevas y activa la sesión normalizada (RF-1)', () => {
    let guardado = null;
    const res = processRegister(cuentas, ' Luis ', '2222', (c, a) => {
      guardado = { c, a };
      return true;
    });
    assert.strictEqual(res.ok, true);
    assert.deepStrictEqual(res.errores, { nombre: null, pin: null, formulario: null });
    assert.strictEqual(res.activa, 'luis');
    assert.strictEqual(guardado.c.length, 2, 'debe guardar el array con la cuenta nueva');
    assert.strictEqual(guardado.c[1].name, 'Luis');
    assert.strictEqual(guardado.a, 'luis', 'la sesión activa va normalizada');
  });

  it('nombre duplicado → error bajo el nombre y nada se guarda (RF-3)', () => {
    let llamado = false;
    const res = processRegister(cuentas, ' aNA ', '9999', () => { llamado = true; return true; });
    assert.strictEqual(res.ok, false);
    assert.strictEqual(res.errores.nombre, 'Ese nombre ya está en uso.');
    assert.strictEqual(res.errores.pin, null);
    assert.strictEqual(res.activa, null);
    assert.strictEqual(llamado, false);
  });

  it('si el guardado falla → error en español y sin éxito aparente (RF-1)', () => {
    const res = processRegister(cuentas, 'Luis', '2222', () => false);
    assert.strictEqual(res.ok, false);
    assert.strictEqual(res.errores.formulario, 'No se pudo guardar la cuenta. Comprueba el almacenamiento del navegador.');
    assert.strictEqual(res.errores.nombre, null);
    assert.strictEqual(res.errores.pin, null);
    assert.strictEqual(res.activa, null, 'no debe quedar sesión activa si falló el guardado');
  });

  it('los mensajes por campo son EXACTAMENTE los de registerAccount (contrato)', () => {
    const porNombre = processRegister(cuentas, '', 'xx', () => true);
    assert.strictEqual(porNombre.errores.nombre, registerAccount(cuentas, '', 'xx').error);
    const porPin = processRegister(cuentas, 'Luis', '12', () => true);
    assert.strictEqual(porPin.errores.pin, registerAccount(cuentas, 'Luis', '12').error);
  });
});

describe('processLogin (RF-4, RF-5)', () => {
  const cuentas = [
    { name: 'Ana', pin: '1111', sessions: [] },
    { name: 'Luis', pin: '2222', sessions: [] }
  ];

  it('credenciales correctas → ok y guarda la sesión activa normalizada (RF-4)', () => {
    let activa = null;
    const res = processLogin(cuentas, ' aNA ', '1111', (a) => { activa = a; return true; });
    assert.strictEqual(res.ok, true);
    assert.strictEqual(res.activa, 'ana');
    assert.strictEqual(activa, 'ana');
    assert.deepStrictEqual(res.errores, { nombre: null, pin: null, formulario: null });
  });

  it('PIN incorrecto → un único mensaje de formulario (RF-5)', () => {
    let llamado = false;
    const res = processLogin(cuentas, 'Ana', '9999', () => { llamado = true; return true; });
    assert.strictEqual(res.ok, false);
    assert.strictEqual(res.errores.formulario, 'Nombre o PIN incorrectos.');
    assert.strictEqual(res.activa, null);
    assert.strictEqual(llamado, false, 'con credenciales mal no se activa sesión');
  });

  it('nombre inexistente → EXACTAMENTE el mismo mensaje, sin revelar cuál falla (RF-5)', () => {
    const porPin = processLogin(cuentas, 'Ana', '0000', () => true);
    const porNombre = processLogin(cuentas, 'Nadie', '1111', () => true);
    assert.strictEqual(porPin.errores.formulario, porNombre.errores.formulario);
    assert.strictEqual(porPin.errores.formulario, 'Nombre o PIN incorrectos.');
  });

  it('el mensaje de login es de formulario: los campos quedan vacíos (RF-5)', () => {
    const res = processLogin(cuentas, 'Ana', '0000', () => true);
    assert.strictEqual(res.errores.nombre, null);
    assert.strictEqual(res.errores.pin, null);
  });

  it('si el guardado de la sesión falla → error en español y sin éxito (RF-4)', () => {
    const res = processLogin(cuentas, 'Ana', '1111', () => false);
    assert.strictEqual(res.ok, false);
    assert.strictEqual(res.errores.formulario, 'No se pudo iniciar sesión. Comprueba el almacenamiento del navegador.');
    assert.strictEqual(res.activa, null);
  });
});

// ── Spec 004 — T7: guardado de sesiones por cuenta (aislamiento) ──
describe('addSessionToAccount (RF-9)', () => {
  const crearBase = () => [
    { name: 'Ana', pin: '1111', sessions: [{ id: 1, date: '2026-10-07', topic: 'Python', minutes: 30 }] },
    { name: 'Luis', pin: '2222', sessions: [{ id: 2, date: '2026-10-08', topic: 'TS', minutes: 15 }] }
  ];
  const hoy = '2026-12-18';
  const sesionNueva = { id: 99, date: '2026-12-18', topic: 'React', minutes: 45 };

  it('añade la sesión SOLO a la cuenta activa; las demás quedan byte idénticas', () => {
    const base = crearBase();
    const antes = JSON.parse(JSON.stringify(base));
    const res = addSessionToAccount(base, 'luis', sesionNueva, hoy);
    assert.strictEqual(res.ok, true);
    assert.strictEqual(res.error, null);
    assert.strictEqual(res.cuentas.length, 2);
    assert.strictEqual(res.cuentas[1].sessions.length, 2);
    assert.deepStrictEqual(res.cuentas[1].sessions[1], sesionNueva);
    assert.strictEqual(res.cuentas[0], base[0], 'la cuenta ajena ni cambia de referencia');
    assert.deepStrictEqual(base, antes, 'el array original queda intacto');
    assert.notStrictEqual(res.cuentas, base, 'devuelve un array nuevo');
  });

  it('encuentra la cuenta con el nombre en otra capitalización o con espacios', () => {
    const base = crearBase();
    const res = addSessionToAccount(base, ' ANA ', sesionNueva, hoy);
    assert.strictEqual(res.ok, true);
    assert.strictEqual(res.cuentas[0].sessions.length, 2);
    assert.strictEqual(res.cuentas[1], base[1], 'Luis intacto');
  });

  it('nombre activo inexistente → sin cambios (ok:false)', () => {
    const base = crearBase();
    const antes = JSON.parse(JSON.stringify(base));
    const res = addSessionToAccount(base, 'nadie', sesionNueva, hoy);
    assert.strictEqual(res.ok, false);
    assert.strictEqual(res.cuentas, base, 'ni siquiera se devuelve otro array');
    assert.deepStrictEqual(base, antes);
    assert.ok(res.error.length > 0, 'debe explicar el fallo en español');
  });

  it('sin sesión activa (null, vacío o undefined) → sin cambios', () => {
    for (const activa of [null, '', undefined]) {
      const base = crearBase();
      const antes = JSON.parse(JSON.stringify(base));
      const res = addSessionToAccount(base, activa, sesionNueva, hoy);
      assert.strictEqual(res.ok, false, `activa=${String(activa)} debía rechazarse`);
      assert.deepStrictEqual(base, antes);
    }
  });

  it('una sesión inválida no se añade (fecha mal formada, tema vacío o minutos ≤ 0)', () => {
    const invalidas = [
      { id: 3, date: 'invalid-date', topic: 'X', minutes: 10 },
      { id: 3, date: '2026-12-18', topic: '   ', minutes: 10 },
      { id: 3, date: '2026-12-18', topic: 'X', minutes: 0 },
      { id: 3, date: '2026-12-18', topic: 'X', minutes: -5 }
    ];
    for (const sesion of invalidas) {
      const base = crearBase();
      const antes = JSON.parse(JSON.stringify(base));
      const res = addSessionToAccount(base, 'ana', sesion, hoy);
      assert.strictEqual(res.ok, false, `sesión ${JSON.stringify(sesion)} debía rechazarse`);
      assert.deepStrictEqual(base, antes);
    }
  });

  it('rechaza fechas futuras y acepta la de hoy («hoy» llega por parámetro, principio 3)', () => {
    const base = crearBase();
    const futura = { id: 4, date: '2026-12-19', topic: 'X', minutes: 10 };
    const resFutura = addSessionToAccount(base, 'ana', futura, hoy);
    assert.strictEqual(resFutura.ok, false);
    assert.strictEqual(base[0].sessions.length, 1, 'la futura no se coló');
    const resHoy = addSessionToAccount(base, 'ana', { ...futura, date: hoy }, hoy);
    assert.strictEqual(resHoy.ok, true);
    assert.strictEqual(resHoy.cuentas[0].sessions.length, 2);
  });
});

// ── Spec 004 — T8: «Eliminar todo» aislado por cuenta ──
describe('clearAccountData (RF-10)', () => {
  const crearBase = () => [
    { name: 'Ana', pin: '1111', sessions: [
      { id: 1, date: '2026-10-07', topic: 'Python', minutes: 30 },
      { id: 2, date: '2026-10-08', topic: 'Trading', minutes: 45 }
    ] },
    { name: 'Luis', pin: '2222', sessions: [
      { id: 3, date: '2026-10-09', topic: 'TS', minutes: 15 }
    ] }
  ];

  it('vacía SOLO la cuenta activa; las demás conservan sus sesiones', () => {
    const base = crearBase();
    const antes = JSON.parse(JSON.stringify(base));
    const res = clearAccountData(base, 'ana');
    assert.strictEqual(res.length, 2);
    assert.deepStrictEqual(res[0].sessions, [], 'la activa queda vacía');
    assert.strictEqual(res[1], base[1], 'Luis con la MISMA referencia (byte idéntico)');
    assert.deepStrictEqual(res[1].sessions, antes[1].sessions);
    assert.deepStrictEqual(base, antes, 'el array original no se muta');
    assert.notStrictEqual(res, base, 'devuelve un array nuevo');
  });

  it('la activa puede ser la segunda cuenta: se vacía la correcta', () => {
    const base = crearBase();
    const res = clearAccountData(base, 'Luis');
    assert.deepStrictEqual(res[1].sessions, []);
    assert.strictEqual(res[0], base[0], 'Ana intacta');
  });

  it('sin sesión activa o con nombre inexistente → sin cambios (misma referencia)', () => {
    for (const activa of [null, '', undefined, 'nadie']) {
      const base = crearBase();
      const antes = JSON.parse(JSON.stringify(base));
      const res = clearAccountData(base, activa);
      assert.strictEqual(res, base, `activa=${String(activa)} no debe producir otro array`);
      assert.deepStrictEqual(base, antes);
    }
  });

  it('es idempotente: repetir la operación deja el mismo estado', () => {
    const base = crearBase();
    const primera = clearAccountData(base, 'ana');
    const segunda = clearAccountData(primera, 'ana');
    assert.deepStrictEqual(segunda, primera);
    assert.deepStrictEqual(segunda[0].sessions, []);
    assert.deepStrictEqual(segunda[1].sessions, primera[1].sessions, 'Luis sigue intacto');
  });
});

// ── Spec 004 — T9: eliminar cuenta con frase exacta (RF-11) ──
describe('resetAccount (RF-11)', () => {
  const FRASE = 'ELIMINAR MI CUENTA';
  const crearBase = () => [
    { name: 'Ana', pin: '1111', sessions: [
      { id: 1, date: '2026-10-07', topic: 'Python', minutes: 30 },
      { id: 2, date: '2026-10-08', topic: 'Trading', minutes: 45 }
    ] },
    { name: 'Luis', pin: '2222', sessions: [
      { id: 3, date: '2026-10-09', topic: 'TS', minutes: 15 }
    ] }
  ];

  it('frase exacta + nombre existente → elimina SOLO esa cuenta con sus sesiones', () => {
    const base = crearBase();
    const antes = JSON.parse(JSON.stringify(base));
    const res = resetAccount(base, 'Ana', FRASE, FRASE);
    assert.strictEqual(res.ok, true);
    assert.strictEqual(res.error, null);
    assert.strictEqual(res.cuentas.length, 1);
    assert.strictEqual(res.cuentas[0], base[1], 'Luis con la MISMA referencia (byte idéntico)');
    assert.deepStrictEqual(base, antes, 'el array original no se muta');
    assert.notStrictEqual(res.cuentas, base, 'devuelve un array nuevo');
  });

  it('la frase se acepta con espacios en los extremos (trim) pero NO con otra capitalización', () => {
    const base = crearBase();
    const conEspacios = resetAccount(base, 'ana', `  ${FRASE}  `, FRASE);
    assert.strictEqual(conEspacios.ok, true, 'el trim de los extremos está permitido');
    const minusculas = resetAccount(base, 'ana', FRASE.toLowerCase(), FRASE);
    assert.strictEqual(minusculas.ok, false, 'sensible a mayúsculas (decisión 6)');
    assert.strictEqual(minusculas.cuentas, base, 'cero cambios');
  });

  it('frase errónea o a medias → error en español y CERO cambios', () => {
    for (const frase of ['ELIMINAR TODO', 'ELIMINAR MI CUENT', 'ELIMINAR MI CUENTA AHORA', '']) {
      const base = crearBase();
      const antes = JSON.parse(JSON.stringify(base));
      const res = resetAccount(base, 'Ana', frase, FRASE);
      assert.strictEqual(res.ok, false, `frase «${frase}» debía rechazarse`);
      assert.strictEqual(res.cuentas, base, 'misma referencia: nada borrado');
      assert.deepStrictEqual(base, antes);
      assert.ok(res.error.length > 0, 'debe explicar el fallo en español');
    }
  });

  it('frase exacta + nombre inexistente → error y NO borra nada', () => {
    const base = crearBase();
    const antes = JSON.parse(JSON.stringify(base));
    const res = resetAccount(base, 'nadie', FRASE, FRASE);
    assert.strictEqual(res.ok, false);
    assert.strictEqual(res.cuentas, base, 'misma referencia');
    assert.deepStrictEqual(base, antes);
    assert.ok(res.error.length > 0, 'mensaje en español («nombre inexistente»)');
  });

  it('nombre con otra capitalización o espacios → lo encuentra y lo borra', () => {
    const base = crearBase();
    const res = resetAccount(base, ' LUIS ', FRASE, FRASE);
    assert.strictEqual(res.ok, true);
    assert.strictEqual(res.cuentas.length, 1);
    assert.strictEqual(res.cuentas[0], base[0], 'Ana intacta');
  });

  it('tras borrar, el nombre se puede volver a registrar (composición RF-1/RF-11)', () => {
    const base = crearBase();
    const borrado = resetAccount(base, 'Ana', FRASE, FRASE);
    const registro = registerAccount(borrado.cuentas, 'Ana', '9999');
    assert.strictEqual(registro.ok, true, 'el nombre queda libre');
    assert.strictEqual(registro.cuentas.length, 2);
    assert.strictEqual(registro.cuentas[1].sessions.length, 0, 'la nueva arranca sin sesiones');
  });
});

// ── Spec 004 — T9: flujo del formulario de eliminación (RF-11) ──
describe('processReset (RF-11)', () => {
  const crearBase = () => [
    { name: 'Ana', pin: '1111', sessions: [{ id: 1, date: '2026-10-07', topic: 'Python', minutes: 30 }] },
    { name: 'Luis', pin: '2222', sessions: [] }
  ];

  it('frase exacta + nombre existente → ok y guarda las cuentas sin esa cuenta', () => {
    let guardado = null;
    const res = processReset(crearBase(), 'Ana', FRASE_ELIMINAR, (cuentas) => {
      guardado = cuentas;
      return true;
    });
    assert.strictEqual(res.ok, true);
    assert.strictEqual(res.error, null);
    assert.strictEqual(guardado.length, 1);
    assert.strictEqual(guardado[0].name, 'Luis');
  });

  it('frase errónea → error en español y NO se llama al guardador', () => {
    let llamado = false;
    const res = processReset(crearBase(), 'Ana', 'borra esto', () => {
      llamado = true;
      return true;
    });
    assert.strictEqual(res.ok, false);
    assert.ok(res.error.length > 0);
    assert.strictEqual(llamado, false, 'sin escritura si la frase falla');
  });

  it('nombre inexistente con frase exacta → error y NO se llama al guardador', () => {
    let llamado = false;
    const res = processReset(crearBase(), 'nadie', FRASE_ELIMINAR, () => {
      llamado = true;
      return true;
    });
    assert.strictEqual(res.ok, false);
    assert.ok(res.error.length > 0);
    assert.strictEqual(llamado, false);
  });

  it('si la escritura falla → error y no simula el éxito (constitución §5)', () => {
    const res = processReset(crearBase(), 'Ana', FRASE_ELIMINAR, () => false);
    assert.strictEqual(res.ok, false);
    assert.ok(res.error.length > 0, 'error en español');
  });

  it('paintAccessErrors lleva cada mensaje al id REAL del HTML (regresión T9)', () => {
    // Cubre el bug vivido en T9: pintar «reset-frase-error» cuando el id
    // del HTML es «reset-phrase-error» → el guarda if(el) lo saltaba en silencio
    const original = globalThis.document;
    const elementos = new Map();
    globalThis.document = {
      getElementById: (id) => {
        if (!elementos.has(id)) elementos.set(id, { textContent: '' });
        return elementos.get(id);
      }
    };
    try {
      paintAccessErrors('reset', {
        nombre: 'Falta nombre',
        frase: 'Falta frase',
        formulario: 'Fallo general'
      });
      assert.strictEqual(elementos.get('reset-name-error').textContent, 'Falta nombre');
      assert.strictEqual(elementos.get('reset-phrase-error').textContent, 'Falta frase',
        'la frase debe ir a #reset-phrase-error (id del HTML)');
      assert.strictEqual(elementos.get('reset-error').textContent, 'Fallo general');
      // y el prefijo de registro no debe verse afectado por la clave «frase»
      paintAccessErrors('register', { nombre: 'N', pin: 'P', frase: 'X', formulario: 'G' });
      assert.strictEqual(elementos.get('register-name-error').textContent, 'N');
      assert.strictEqual(elementos.get('register-pin-error').textContent, 'P');
    } finally {
      if (original === undefined) delete globalThis.document;
      else globalThis.document = original;
    }
  });
});

// ── Spec 004 — T9: estructura de «Cerrar sesión» (RF-8) ──
describe('estructura de cerrar sesión (T9)', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, '..', 'styles.css'), 'utf8');

  it('existe el botón «Cerrar sesión» type=button dentro de #app-content (RF-8)', () => {
    const iApp = html.indexOf('id="app-content"');
    const iCierre = html.indexOf('</main>');
    const m = html.match(/<button[^>]*id="logout-btn"[^>]*>.*?<\/button>/);
    assert.ok(m, 'falta #logout-btn');
    assert.ok(m[0].includes('type="button"'), 'debe ser type="button" (no envía nada)');
    assert.ok(m[0].includes('Cerrar sesión'), 'texto en español: ' + m[0]);
    const iBtn = html.indexOf('id="logout-btn"');
    assert.ok(iApp < iBtn && iBtn < iCierre, 'el botón debe estar dentro de #app-content');
  });

  it('la cabecera reserva hueco para el nombre de la cuenta activa (#account-name)', () => {
    assert.ok(html.includes('id="account-name"'), 'falta #account-name en la cabecera');
    const iApp = html.indexOf('id="app-content"');
    const iNombre = html.indexOf('id="account-name"');
    const iCierre = html.indexOf('</main>');
    assert.ok(iApp < iNombre && iNombre < iCierre, '#account-name debe estar dentro de #app-content');
  });

  it('el CSS define el estilo del botón de cabecera (no hereda el ancho 100%)', () => {
    const cssSinComentarios = css.replace(/\/\*[\s\S]*?\*\//g, '');
    assert.ok(/\.btn-logout\s*\{[^}]*width:\s*auto/.test(cssSinComentarios),
      'falta .btn-logout con width: auto');
  });
});

// ── Spec 004 — T10: batería de verificación final (plan §7/§8) ──
describe('verificación final: estáticos RF-12, RNF-2, RNF-3, RNF-4 (T10)', () => {
  const leer = (archivo) => fs.readFileSync(path.join(__dirname, '..', archivo), 'utf8');
  // Quita comentarios de bloque y de línea para mirar SOLO el código ejecutable
  const sinComentarios = (txt) => txt
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');

  it('RF-12: la clave antigua NO se referencia en app.js fuera de comentarios', () => {
    const codigo = sinComentarios(leer('app.js'));
    assert.ok(!codigo.includes('diario-estudio-sesiones'),
      'app.js no debe leer ni borrar la clave latente (RF-12)');
    assert.ok(!codigo.includes('STORAGE_KEY'),
      'la constante de la clave vieja no debe existir en el código');
  });

  it('RNF-2: cero peticiones de red — sin URLs externas ni APIs de red', () => {
    for (const archivo of ['index.html', 'styles.css', 'app.js']) {
      const txt = leer(archivo);
      assert.ok(!/https?:\/\//i.test(txt), `${archivo} contiene una URL externa`);
      assert.ok(!/=["']\/\//.test(txt), `${archivo} referencia un recurso con // protocolo-relativo`);
      assert.ok(!/\bfetch\s*\(/.test(txt), `${archivo} llama a fetch()`);
      assert.ok(!/XMLHttpRequest|sendBeacon|WebSocket|EventSource/.test(txt),
        `${archivo} usa una API de red`);
    }
    // Lo único que se referencia son archivos locales relativos (doble clic, file://)
    const html = leer('index.html');
    assert.ok(html.includes('href="styles.css"'), 'falta styles.css local');
    assert.ok(html.includes('src="app.js"'), 'falta app.js local');
    assert.ok(!/@import/.test(leer('styles.css')), 'styles.css no debe importar nada');
  });

  it('RNF-3: los mensajes clave de la app están en español (inventario)', () => {
    const js = leer('app.js');
    const html = leer('index.html');
    const mensajes = [
      'Escribe un nombre válido.',
      'El PIN debe tener 4 dígitos.',
      'Ese nombre ya está en uso.',
      'Nombre o PIN incorrectos.',
      'La frase no coincide. No se ha borrado nada.',
      'No hay ninguna cuenta con ese nombre.',
      'Cuenta eliminada.',
      'No se pudo guardar la cuenta. Comprueba el almacenamiento del navegador.',
      'No se pudo iniciar sesión. Comprueba el almacenamiento del navegador.',
      'No se pudo eliminar la cuenta. Comprueba el almacenamiento del navegador.'
    ];
    for (const mensaje of mensajes) {
      assert.ok(js.includes(mensaje), `falta el mensaje en español: ${mensaje}`);
    }
    const textos = ['Crear cuenta', 'Entrar', 'Eliminar cuenta', 'Cerrar sesión',
      'ELIMINAR MI CUENTA', 'Iniciar sesión', '¿Olvidaste tu PIN?'];
    for (const texto of textos) {
      assert.ok(html.includes(texto), `falta el texto en español: ${texto}`);
    }
  });

  it('RNF-4: el PIN nunca se interpola en ninguna plantilla de interfaz', () => {
    const codigo = leer('app.js');
    assert.ok(!/\$\{[^}]*\.pin\b[^}]*\}/.test(codigo),
      'ninguna plantilla debe pintar la propiedad .pin');
    assert.ok(!/\$\{\s*pin\s*\}/.test(codigo),
      'ninguna plantilla debe pintar el valor directo de pin');
  });
});

// ── Spec 004 — T10: flujo completo de dos cuentas sin DOM (plan §7) ──
describe('verificación final: composición de dos cuentas (T10)', () => {
  it('registrar B → guardar en B → «Eliminar todo» en B → A intacta byte a byte', () => {
    // A existe desde antes con su historial
    const a = { name: 'Ana', pin: '1111', sessions: [
      { id: 1, date: '2026-10-07', topic: 'Python', minutes: 30 },
      { id: 2, date: '2026-10-08', topic: 'Trading', minutes: 45 }
    ] };
    const snapshotA = JSON.parse(JSON.stringify(a));

    // Registrar B (RF-1)
    const registro = registerAccount([a], 'Luis', '2222');
    assert.strictEqual(registro.ok, true);

    // Sesión activa = B: guardar una sesión en B (RF-9)
    const hoy = '2026-12-19';
    const guardado = addSessionToAccount(registro.cuentas, 'Luis',
      { id: 9, date: hoy, topic: 'TS', minutes: 15 }, hoy);
    assert.strictEqual(guardado.ok, true);

    // «Eliminar todo» de B (RF-10)
    const trasBorrar = clearAccountData(guardado.cuentas, 'luis');

    assert.strictEqual(trasBorrar.length, 2, 'las dos cuentas siguen ahí');
    assert.deepStrictEqual(trasBorrar[0], snapshotA, 'A intacta byte a byte');
    assert.deepStrictEqual(trasBorrar[1].sessions, [], 'B queda vacía');
    // Cada una solo ve lo suyo (RF-9): la vista de A es exactamente su historial
    assert.strictEqual(resolveSession(trasBorrar, 'ana').estado, 'app');
    assert.ok(!JSON.stringify(trasBorrar[0].sessions).includes('TS'),
      'el historial de A nunca contiene datos de B');
  });

  it('doble envío del registro: segundo rechazado, sin cuentas fantasma (RF-1, RF-3)', () => {
    let ultimo = null;
    const guardar = (cuentas, activa) => { ultimo = { cuentas, activa }; return true; };
    const primera = processRegister([], 'Ana', '1234', guardar);
    const segunda = processRegister(ultimo.cuentas, 'Ana', '1234', guardar);
    assert.strictEqual(primera.ok, true);
    assert.strictEqual(segunda.ok, false, 'el segundo envío debe fallar por duplicado');
    assert.ok(segunda.errores.nombre.length > 0, 'el error se señala bajo el nombre (RF-3)');
    assert.strictEqual(ultimo.cuentas.length, 1, 'sin cuenta fantasma');
    assert.strictEqual(ultimo.activa, 'ana', 'una sola sesión activa');
    assert.strictEqual(resolveSession(ultimo.cuentas, ultimo.activa).nombre, 'Ana');
  });
});

// Restaurar localStorage cuando terminan TODOS los tests.
// IMPORTANTE: los `it` se ejecutan después de cargar el archivo, así que
// restaurar a nivel de módulo rompería los tests (localStorage quedaría undefined).
after(() => {
  globalThis.localStorage = originalLocalStorage;
});
