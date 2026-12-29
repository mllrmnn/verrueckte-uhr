const CENTER = 200;
const HAND_NAMES = ['hour', 'minute', 'second'];
// Schritte von einer Zahl zur nächsten.
const HAND_STEPS = { hour: 1, minute: 5, second: 5 };
const color = name => `var(--${name})`;

// ---------- Farben ----------
// Farbnamen von Home Assistant. In HA gilt die Farbe des Dashboard-Themes,
// sonst (HTML-Seite) der hier hinterlegte Standardwert.
const HA_COLORS = {
  primary: '#03a9f4', accent: '#ff9800', red: '#f44336', pink: '#e91e63', purple: '#926bc7',
  'deep-purple': '#6e41ab', indigo: '#3f51b5', blue: '#2196f3', 'light-blue': '#03a9f4', cyan: '#00bcd4',
  teal: '#009688', green: '#4caf50', 'light-green': '#8bc34a', lime: '#cddc39', yellow: '#ffeb3b',
  amber: '#ffc107', orange: '#ff9800', 'deep-orange': '#ff6f22', brown: '#795548', 'light-grey': '#bdbdbd',
  grey: '#9e9e9e', 'dark-grey': '#606060', 'blue-grey': '#607d8b', black: '#000000', white: '#ffffff',
  disabled: '#bdbdbd',
};
const haName = value => {
  const name = String(value).trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(HA_COLORS, name) ? name : null;
};
// Gültig sind HA-Farbnamen und alles, was der Browser als Farbe versteht (Hex, rgb(), …).
const isColor = value => typeof value === 'string' && (haName(value) !== null || CSS.supports('color', value.trim()));
// Macht aus der Eingabe eine Farbe, mit der der Browser zeichnen kann.
function cssColor(value) {
  const name = haName(value);
  if (name) {
    return `var(--${name}-color, ${HA_COLORS[name]})`;
  }
  return isColor(value) ? value.trim() : '#888888';
}

// ---------- Einstellungen ----------
// Jede Einstellung gibt es in jedem Theme; ein Theme ist nur ein Satz von Standardwerten.
const range = (key, label, min, max, extra = {}) => ({ key, label, type: 'range', min, max, ...extra });
const colorField = (key, label, extra = {}) => ({ key, label, type: 'color', ...extra });
const select = (key, label, options, extra = {}) => ({ key, label, type: 'select', options, ...extra });
const check = (key, label, extra = {}) => ({ key, label, type: 'check', ...extra });

const isDots = v => !['disc', 'ring'].includes(v.markStyle);
const behindNumber = v => v.markStyle === 'disc' && Math.abs(v.markOffset) < v.markSize;
// Wo die Punkte eines Zeigers liegen; mit „Individuell“ darf jeder Zeiger abweichen.
const dotStyle = (v, name) => (v.dotCustom && v[name + '.dotStyle']) || v.markStyle;
const circleStyle = style => style === 'innen' || style === 'aussen';
const anyOnCircle = v => isDots(v) && ['hour', 'minute', 'second'].some(name => circleStyle(dotStyle(v, name)));
const customDots = v => isDots(v) && v.dotCustom;

function handGroup(name, title) {
  const k = key => name + '.' + key;
  const isLine = v => v[k('shape')] === 'line';
  const hasHand = v => v[k('shape')] !== 'none';
  const hasTrail = v => v[k('trail')] !== 'none';
  const hasTip = v => isLine(v) && v[k('tip')] > 0;
  return { title, fields: [
    colorField(k('color'), 'Farbe Zeiger'),
    colorField(k('trailColor'), 'Farbe Spur vergangen', { inherit: k('color'), show: hasTrail }),
    colorField(k('aheadColor'), 'Farbe Spur kommend', { inherit: k('color'), show: hasTrail }),
    colorField(k('markColor'), 'Farbe Markierung', { inherit: k('color') }),
    select(k('dotStyle'), 'Punktlage', [
      ['', 'wie allgemein'], ['innen', 'radial innen'], ['aussen', 'radial außen'], ['unten', 'unter der Zahl'],
    ], { show: customDots }),
    range(k('dotSize'), 'Punktgröße', 1, 10, { step: 0.5, inherit: 'dotSize', show: customDots }),
    range(k('dotShift'), 'Punkt verschieben', -100, 100, { show: customDots }),
    colorField(k('glowColor'), 'Farbe Leuchten', { inherit: k('color'), show: v => v[k('glow')] > 0 }),
    check(k('smooth'), 'Gleiten'),
    check(k('free'), 'Wie bei normaler Uhr'),
    check(k('numbers'), 'Zahlen: ' + title, { show: v => v.onlyActive }),
    select(k('shape'), 'Zeigerform', [['line', 'Strich'], ['dot', 'Punkt'], ['none', 'keiner']]),
    range(k('length'), 'Zeigerlänge', 20, 170, { show: hasHand }),
    range(k('width'), 'Zeigerbreite', 0.5, 30, { step: 0.5, show: hasHand }),
    range(k('tail'), 'Überstand hinten', 0, 60, { show: isLine }),
    range(k('round'), 'Abrundung', 0, 100, { show: hasHand }),
    range(k('tip'), 'Scheibe: Größe', 0, 30, { step: 0.5, show: isLine }),
    range(k('tipOffset'), 'Scheibe: Abstand zur Spitze', -30, 150, { show: hasTip }),
    range(k('tipRound'), 'Scheibe: Abrundung', 0, 100, { show: hasTip }),
    range(k('tipRing'), 'Scheibe: als Ring', 0, 10, { step: 0.5, show: hasTip }),
    colorField(k('tipColor'), 'Scheibe: Farbe', { inherit: k('color'), show: hasTip }),
    select(k('trail'), 'Spur', [['arc', 'Linie'], ['dots', 'Punkte'], ['none', 'keine']]),
    check(k('radiusOnDot'), 'Spur auf Punktkreis', { show: v => hasTrail(v) && !(isDots(v) && dotStyle(v, name) === 'unten') }),
    range(k('radius'), 'Spur-Durchmesser', 40, 150,
      { show: v => hasTrail(v) && (!v[k('radiusOnDot')] || (isDots(v) && dotStyle(v, name) === 'unten')), times: 2 }),
    range(k('trailWidth'), 'Spur-Stärke', 0.5, 16, { step: 0.5, show: hasTrail }),
    check(k('dotSteps'), 'Punkte je Zeigerschritt', { show: v => v[k('trail')] === 'dots' }),
    range(k('spacing'), 'Punktabstand (Grad)', 4, 30, { show: v => v[k('trail')] === 'dots' && !v[k('dotSteps')] }),
    range(k('trailRound'), 'Spur-Abrundung', 0, 100, { show: hasTrail }),
    range(k('trimStart'), 'Anfang kürzen (Grad)', 0, 60,
      { show: v => hasTrail(v) && !(v[k('trail')] === 'dots' && v[k('dotSteps')]) }),
    range(k('trimEnd'), 'Ende kürzen (Grad)', 0, 60,
      { show: v => hasTrail(v) && !(v[k('trail')] === 'dots' && v[k('dotSteps')]) }),
    range(k('glow'), 'Leuchten', 0, 100),
  ] };
}

// Große und kleine Striche haben jeweils einen vollständigen eigenen Satz an Reglern.
function tickFields(prefix, title, visible) {
  const isLine = v => visible(v) && v[prefix + 'Style'] === 'line';
  return [
    select(prefix + 'Style', title + ': Form', [['line', 'Strich'], ['dot', 'Punkt']], { show: visible }),
    range(prefix + 'Width', title + ': Breite', 0.5, 20, { step: 0.1, show: visible }),
    range(prefix + 'Length', title + ': Länge', 1, 50, { show: isLine }),
    range(prefix + 'Round', title + ': Abrundung', 0, 100, { show: visible }),
    range(prefix + 'Inset', title + ': Abstand zum Rand', 0, 80, { show: visible }),
    colorField(prefix + 'Color', title + ': Farbe', { show: visible, ...(prefix === 'minor' && { inherit: 'tickColor' }) }),
  ];
}

const GROUPS = [
  { title: 'Farben', fields: [
    colorField('bg', 'Hintergrund'),
    colorField('face', 'Zifferblatt'),
    colorField('ink', 'Schrift und Knöpfe'),
    colorField('muted', 'Nebenfarbe'),
    colorField('num', 'Zahlen'),
    colorField('active', 'Aktive Zahlen', { show: v => !behindNumber(v) }),
    colorField('onDisc', 'Zahl auf Scheibe', { show: behindNumber }),
  ] },
  handGroup('hour', 'Stunde'),
  handGroup('minute', 'Minute'),
  handGroup('second', 'Sekunde'),
  { title: 'Spur allgemein', fields: [
    range('doneOpacity', 'Vergangen', 0, 100),
    range('aheadOpacity', 'Kommend', 0, 100),
  ] },
  { title: 'Zahlen', fields: [
    range('numberRadius', 'Zahlenkreis', 90, 170, { times: 2 }),
    select('font', 'Schriftart', [
      ['system-ui, sans-serif', 'Standard'], ['Georgia, serif', 'Serif'],
      ['Consolas, monospace', 'Schreibmaschine'], ['"Comic Sans MS", cursive', 'Handschrift'],
      ['Bahnschrift, "Arial Narrow", sans-serif', 'Schmal'],
    ]),
    range('fontSize', 'Schriftgröße', 12, 36),
    select('fontWeight', 'Schriftdicke', [['300', 'dünn'], ['400', 'normal'], ['700', 'fett'], ['800', 'sehr fett']]),
  ] },
  { title: 'Markierung', fields: [
    select('markStyle', 'Punktlage', [
      ['disc', 'Scheibe hinter der Zahl'], ['ring', 'Ring um die Zahl'], ['unten', 'Punkte unter der Zahl'],
      ['innen', 'Punkte radial innen'], ['aussen', 'Punkte radial außen'],
    ]),
    range('markSize', 'Größe', 12, 30, { show: v => !isDots(v) }),
    range('markRound', 'Abrundung', 0, 100),
    range('markOffset', 'Radialer Abstand', -60, 40, { show: v => !isDots(v) }),
    range('markWidth', 'Ringstärke', 1, 10, { step: 0.5, show: v => v.markStyle === 'ring' }),
    select('dotRow', 'Punktreihe', [
      ['bogen', 'nebeneinander im Bogen'], ['radial', 'hintereinander radial'], ['ringe', 'radial, feste Ringe'],
    ], { show: anyOnCircle }),
    check('dotCustom', 'Individuell', { show: isDots }),
    range('dotGap', 'Abstand zur Zahl', 0, 60, { show: isDots }),
    range('dotSize', 'Punktgröße', 1, 10, { step: 0.5, show: isDots }),
    range('dotSpace', 'Abstand der Punkte', 0, 20, { step: 0.5, show: isDots }),
  ] },
  { title: 'Zifferblatt', fields: [
    check('autoSize', 'Größe an Karte anpassen'),
    range('clockPx', 'Feste Uhrgröße (Pixel)', 80, 800, { show: v => !v.autoSize }),
    range('size', 'Alle Größen (%)', 50, 300),
    range('margin', 'Außenabstand', -60, 60),
    range('faceRound', 'Abrundung Blatt', 0, 100),
    range('rimWidth', 'Randbreite', 0, 16),
    colorField('rimColor', 'Randfarbe', { show: v => v.rimWidth > 0 }),
    range('hubSize', 'Mittelpunkt', 0, 40),
    range('hubRound', 'Mittelpunkt-Abrundung', 0, 100, { show: v => v.hubSize > 0 }),
    colorField('hubColor', 'Mittelpunktfarbe', { show: v => v.hubSize > 0 }),
  ] },
  { title: 'Striche', fields: [
    select('ticks', 'Anzahl', [['0', 'keine'], ['12', '12'], ['60', '60']]),
    ...tickFields('tick', 'Groß', v => v.ticks !== '0'),
    ...tickFields('minor', 'Klein', v => v.ticks === '60'),
  ] },
];
const FIELDS = GROUPS.flatMap(group => group.fields);
const COLOR_KEYS = new Set(FIELDS.filter(f => f.type === 'color').map(f => f.key));

// ---------- Themes ----------
function hand(name, values) {
  const full = { shape: 'line', length: 100, width: 4, tail: 0, round: 100, tip: 0,
    tipOffset: 12, tipRound: 100, tipRing: 0, trailRound: 100,
    trail: 'arc', dotSteps: false, radius: 100, radiusOnDot: false, trailWidth: 6, spacing: 8, trimStart: 0, trimEnd: 0, glow: 0, ...values };
  return Object.fromEntries(Object.entries(full).map(([key, value]) => [name + '.' + key, value]));
}

const BASE = {
  doneOpacity: 100, aheadOpacity: 22, numberRadius: 160, font: 'system-ui, sans-serif', fontSize: 24,
  fontWeight: '700', markStyle: 'disc', markSize: 21, markWidth: 4, dotRow: 'bogen', dotGap: 15, dotSize: 4,
  rimWidth: 0, ticks: '0', tickStyle: 'line', tickWidth: 4, tickLength: 10, hubSize: 6,
  'hour.smooth': true, 'minute.smooth': true, 'second.smooth': false,
  'hour.free': false, 'minute.free': false, 'second.free': false,
  'hour.numbers': true, 'minute.numbers': true, 'second.numbers': true,
  dotCustom: false, margin: 0, size: 100, autoSize: true, clockPx: 300,
  'hour.dotStyle': '', 'minute.dotStyle': '', 'second.dotStyle': '',
  'hour.dotShift': 0, 'minute.dotShift': 0, 'second.dotShift': 0,
  onDisc: '#ffffff', markOffset: 0, markRound: 100, dotSpace: 3,
  faceRound: 100, tickRound: 0, tickInset: 0,
  minorStyle: 'line', minorWidth: 2, minorLength: 10, minorRound: 0, minorInset: 0, hubRound: 100,
};

// Aus wenigen Grundfarben ergeben sich die Standardfarben aller Teile.
function palette({ bg, face, ink, muted, num, hour, minute, second }) {
  return { bg, face, ink, muted, num, active: ink, rimColor: ink, tickColor: ink, hubColor: ink,
    'hour.color': hour, 'minute.color': minute, 'second.color': second };
}

const DOT_LIGHT = { bg: '#ececec', face: '#fafafa', ink: '#161616', muted: '#bdbdbd', num: '#8a8a8a',
  hour: '#e8590c', minute: '#1c7ed6', second: '#2f9e44' };
const DOT_DARK = { bg: '#050505', face: '#111111', ink: '#f5f5f5', muted: '#555555', num: '#777777',
  hour: '#ff7a45', minute: '#4dabf7', second: '#69db7c' };

const BUILT_IN = {
  klassisch: {
    name: 'Klassisch',
    colors: palette({ bg: '#f3f0ea', face: '#fffdf8', ink: '#23211d', muted: '#b9b3a6', num: '#23211d',
      hour: '#d9480f', minute: '#1864ab', second: '#2b8a3e' }),
    values: {
      rimWidth: 6, hubSize: 8,
      ...hand('hour', { length: 86, width: 10, radius: 86, trailWidth: 7 }),
      ...hand('minute', { length: 112, width: 6, radius: 112, trailWidth: 7 }),
      ...hand('second', { length: 134, width: 2, tail: 22, radius: 134, trailWidth: 5 }),
    },
  },
  bahnhof: {
    name: 'Bahnhof',
    colors: { ...palette({ bg: '#d9dbdd', face: '#ffffff', ink: '#111111', muted: '#9a9da1', num: '#111111',
      hour: '#111111', minute: '#1f5fbf', second: '#d6001c' }), hubColor: '#d6001c' },
    values: {
      numberRadius: 154, fontSize: 25, fontWeight: '800', rimWidth: 12, ticks: '12', tickWidth: 8, tickLength: 12,
      ...hand('hour', { length: 84, width: 15, tail: 22, round: 0, radius: 84, trailWidth: 4 }),
      ...hand('minute', { length: 112, width: 10, tail: 22, round: 0, radius: 112, trailWidth: 4 }),
      ...hand('second', { length: 126, width: 3, tail: 34, round: 0, tip: 11, radius: 126, trailWidth: 4 }),
    },
  },
  neon: {
    name: 'Neon',
    colors: { ...palette({ bg: '#07070d', face: '#0d0d17', ink: '#f2f2ff', muted: '#3d3d5c', num: '#8d8db3',
      hour: '#ff2bd6', minute: '#00e5ff', second: '#b6ff00' }), rimColor: '#3d3d5c' },
    values: {
      numberRadius: 162, fontSize: 23, fontWeight: '300', markStyle: 'ring', rimWidth: 2, hubSize: 5,
      ...hand('hour', { length: 86, width: 5, radius: 86, trailWidth: 2.5, glow: 35 }),
      ...hand('minute', { length: 112, width: 3, radius: 112, trailWidth: 2.5, glow: 35 }),
      ...hand('second', { length: 134, width: 1.5, radius: 134, trailWidth: 2.5, glow: 35 }),
    },
  },
  wege: {
    name: 'Wandernde Punkte',
    colors: { ...palette(DOT_LIGHT), hubColor: DOT_LIGHT.muted },
    darkColors: { ...palette(DOT_DARK), hubColor: DOT_DARK.muted },
    values: {
      numberRadius: 162, fontSize: 22, fontWeight: '400', markStyle: 'unten', hubSize: 3,
      doneOpacity: 90, aheadOpacity: 25,
      ...hand('hour', { shape: 'dot', length: 72, width: 26, trail: 'dots', radius: 72, trailWidth: 5 }),
      ...hand('minute', { shape: 'dot', length: 102, width: 20, trail: 'dots', radius: 102, trailWidth: 5 }),
      ...hand('second', { shape: 'dot', length: 130, width: 12, trail: 'dots', radius: 130, trailWidth: 5 }),
    },
  },
  ring: {
    name: 'Punktring',
    onlyActive: true,
    colors: { ...palette(DOT_LIGHT), tickColor: DOT_LIGHT.muted },
    darkColors: { ...palette(DOT_DARK), tickColor: DOT_DARK.muted },
    values: {
      numberRadius: 156, fontWeight: '300', markStyle: 'unten', ticks: '60', tickStyle: 'dot', tickWidth: 6.4, tickRound: 100,
      minorStyle: 'dot', minorWidth: 3.2, minorRound: 100,
      ...hand('hour', { length: 84, width: 7, radius: 84, trailWidth: 2 }),
      ...hand('minute', { length: 112, width: 4, radius: 112, trailWidth: 2 }),
      ...hand('second', { length: 134, width: 1.5, radius: 134, trailWidth: 2 }),
    },
  },
};

// ---------- Zustand ----------
// Ein Zustand beschreibt die komplette Uhr. HTML-Seite, Home-Assistant-Karte und
// Exportdatei verwenden dieselbe Form; nur der Speicherort unterscheidet sich.
const normalSlots = () => [...Array(12).keys()];
const isObject = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const validSlots = slots => Array.isArray(slots) && slots.length === 12 && normalSlots().every(n => slots.includes(n));
// Anordnung für Karten ohne eigene Angabe: auf allen Geräten dieselbe.
const DEFAULT_SLOTS = [0, 7, 10, 3, 6, 1, 9, 2, 11, 5, 8, 4];
const OWN_ID = /^eigen-\d+$/;

// slots[n] = Platz (0..11, 0 = oben) der Zahl n; n = 0 steht für die 12.
// Mischt die Plätze; mit „12 fest oben“ bleibt die 12 auf Platz 0.
function shuffledSlots(fixTwelve) {
  const first = fixTwelve ? 1 : 0;
  const rest = normalSlots().slice(first);
  do {
    for (let i = rest.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [rest[i], rest[j]] = [rest[j], rest[i]];
    }
  } while (rest.every((slot, i) => slot === i + first));
  return [...normalSlots().slice(0, first), ...rest];
}

// Tauscht die Zahl n mit der Zahl, die auf dem Zielplatz liegt.
function swapped(slots, n, target) {
  const next = slots.slice();
  next[next.indexOf(target)] = next[n];
  next[n] = target;
  return next;
}

const builtIn = id => Object.prototype.hasOwnProperty.call(BUILT_IN, id);
const themeOf = (state, id) => builtIn(id) ? BUILT_IN[id] : OWN_ID.test(id) ? state.themes[id] : undefined;

function ownThemes(source) {
  const result = {};
  for (const [id, theme] of Object.entries(isObject(source) ? source : {})) {
    if (OWN_ID.test(id) && isObject(theme) && typeof theme.name === 'string' && isObject(theme.values)) {
      result[id] = { name: theme.name, values: { ...theme.values }, colors: {}, onlyActive: Boolean(theme.onlyActive) };
    }
  }
  return result;
}

// Macht aus beliebigen Eingaben (Speicher, Kartenkonfiguration) einen gültigen Zustand.
function normalizeState(raw = {}, defaults = {}) {
  const input = { ...defaults, ...raw };
  const state = { themes: ownThemes(input.themes), values: {} };
  for (const [id, value] of Object.entries(isObject(input.values) ? input.values : {})) {
    if (themeOf(state, id) && isObject(value)) state.values[id] = { ...value };
  }
  state.theme = themeOf(state, input.theme) ? input.theme : 'klassisch';
  state.slots = validSlots(input.slots) ? [...input.slots] : [...DEFAULT_SLOTS];
  for (const [key, fallback] of Object.entries({ fixTwelve: true, onlyActive: false, dark: true,
    legend: false, digital: false, transparent: false, shuffleOnLoad: false })) {
    state[key] = typeof input[key] === 'boolean' ? input[key] : fallback;
  }
  return state;
}

const isDark = state => Boolean(themeOf(state, state.theme).darkColors) && state.dark;
// Geänderte Farben werden je Hell/Dunkel getrennt gemerkt, alles andere gemeinsam.
const storeKey = (state, key) => COLOR_KEYS.has(key) && isDark(state) ? key + '@dunkel' : key;
const overridesOf = state => state.values[state.theme] || {};

function themeDefaults(state) {
  const theme = themeOf(state, state.theme);
  return { ...BASE, ...theme.values, ...(isDark(state) ? theme.darkColors : theme.colors) };
}

// Alle wirksamen Werte: Standard des Themes, darüber die eigenen Änderungen.
function resolveValues(state) {
  const v = themeDefaults(state);
  const overrides = overridesOf(state);
  for (const { key } of FIELDS) {
    const stored = storeKey(state, key);
    // Unlesbare Farben (etwa aus handgeschriebenem YAML) zählen nicht.
    if (stored in overrides && (!COLOR_KEYS.has(key) || isColor(overrides[stored]))) v[key] = overrides[stored];
  }
  for (const { key, inherit } of FIELDS) {
    if (inherit && (v[key] === undefined || v[key] === '')) v[key] = v[inherit];
  }
  // Früher gab es nur „Sekunde gleitet“.
  if ((overrides.smooth ?? v.smooth) === true && !('second.smooth' in overrides)) v['second.smooth'] = true;
  for (const name of HAND_NAMES) {
    // Früher gespeicherte Themes: Scheibe ohne eigene Farbe folgt dem Zeiger.
    if (v[name + '.tipOwnColor'] === false && !(storeKey(state, name + '.tipColor') in overrides)) {
      v[name + '.tipColor'] = v[name + '.color'];
    }
    const cap = overrides[name + '.cap'];
    if (cap && !(name + '.round' in overrides)) v[name + '.round'] = cap === 'butt' ? 0 : 100;
  }
  return v;
}

// Stärken und Größen, die der gemeinsame Regler „Alle Größen“ verändert. Lagen
// (Radien, Zeigerlängen, Abstände zum Rand) bleiben, damit alles an seinem Platz ist.
const SIZE_KEYS = [
  'fontSize', 'markSize', 'markWidth', 'dotSize', 'dotGap', 'dotSpace', 'hubSize', 'rimWidth',
  'tickWidth', 'tickLength', 'minorWidth', 'minorLength',
  ...HAND_NAMES.flatMap(name => ['width', 'trailWidth', 'tip', 'tipRing', 'dotSize'].map(key => name + '.' + key)),
];
function scaleSizes(v) {
  const result = { ...v };
  for (const key of SIZE_KEYS) result[key] = v[key] * v.size / 100;
  return result;
}

// Übernimmt Werte, die vor dem Umbau je Theme gespeichert wurden.
function migrate(id, old) {
  if (!old) return {};
  const result = {};
  for (const key of ['numberRadius', 'doneOpacity', 'aheadOpacity', 'dotSize', 'dotGap', 'dotRow', 'markStyle']) {
    if (key in old) result[key] = old[key];
  }
  HAND_NAMES.forEach((name, i) => {
    if (old.radii) result[name + '.radius'] = old.radii[i];
    if (old.lengths) result[name + '.length'] = old.lengths[i];
  });
  const base = { ...BASE, ...BUILT_IN[id]?.values };
  return Object.fromEntries(Object.entries(result).filter(([key, value]) => base[key] !== value));
}

// ---------- Export und Import ----------
const FILE_FORMAT = 'verrueckte-uhr';

function exportData(state) {
  const { theme, themes, values, slots, fixTwelve, onlyActive, dark, shuffleOnLoad } = state;
  return { format: FILE_FORMAT, version: 1, theme, themes, values, slots, fixTwelve, onlyActive, dark, shuffleOnLoad };
}

// Der Import ersetzt Werte gleicher Themes; weitere eigene Themes bleiben erhalten.
function importData(state, data) {
  if (!isObject(data) || data.format !== FILE_FORMAT || !isObject(data.themes) || !isObject(data.values)) {
    throw new Error('Das ist kein Export der verrückten Uhr.');
  }
  const pick = key => data[key] === undefined ? state[key] : data[key];
  return normalizeState({
    ...state,
    themes: { ...state.themes, ...ownThemes(data.themes) },
    values: { ...state.values, ...data.values },
    theme: pick('theme'), slots: validSlots(data.slots) ? data.slots : state.slots,
    fixTwelve: pick('fixTwelve'), onlyActive: pick('onlyActive'), dark: pick('dark'), shuffleOnLoad: pick('shuffleOnLoad'),
  });
}
