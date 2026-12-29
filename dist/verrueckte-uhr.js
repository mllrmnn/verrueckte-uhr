// Die verrückte Uhr – Karte für Home Assistant. Erzeugt aus src/ mit build.py.
(() => {
'use strict';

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

// ---------- Geometrie und Formen ----------
function point(angle, radius) {
  const rad = angle * Math.PI / 180;
  return [CENTER + radius * Math.sin(rad), CENTER - radius * Math.cos(rad)];
}

function arc(start, sweep, radius) {
  if (sweep <= 0) return '';
  const [x1, y1] = point(start, radius);
  const [x2, y2] = point(start + sweep, radius);
  return `M ${x1} ${y1} A ${radius} ${radius} 0 ${sweep > 180 ? 1 : 0} 1 ${x2} ${y2}`;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
function el(name, attrs, parent) {
  const node = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  parent.appendChild(node);
  return node;
}

// Quadrat mit Abrundung in Prozent: 0 = eckig, 100 = Kreis.
const square = (parent, cx, cy, r, round, attrs) => el('rect',
  { x: cx - r, y: cy - r, width: 2 * r, height: 2 * r, rx: r * round / 100, ...attrs }, parent);

// Quadrat auf einem Kreis um die Mitte, zur Mitte ausgerichtet.
const disc = (parent, angle, radius, r, round, fill) => {
  const [cx, cy] = point(angle, radius);
  return square(parent, cx, cy, r, round, { fill, transform: `rotate(${angle} ${cx} ${cy})` });
};

// Bogenstück als Fläche: die runde Kontur ergibt Ecken mit frei wählbarem Radius.
function band(path, start, sweep, radius, width, round) {
  if (sweep <= 0) { path.setAttribute('d', ''); return; }
  const corner = width / 2 * round / 100;
  const half = Math.max(width / 2 - corner, .01);
  const outer = radius + half, inner = radius - half, large = sweep > 180 ? 1 : 0;
  const [a, b] = [point(start, outer), point(start + sweep, outer)];
  const [c, d] = [point(start + sweep, inner), point(start, inner)];
  path.setAttribute('stroke-width', 2 * corner);
  path.setAttribute('d', `M ${a} A ${outer} ${outer} 0 ${large} 1 ${b} L ${c} A ${inner} ${inner} 0 ${large} 0 ${d} Z`);
}

// Uhr, Legende und Digitalzeit sind ein einziges Bild. Es füllt die verfügbare Fläche
// und skaliert darin im Ganzen.
const CLOCK_CSS = `
  .uhr { display: flex; flex-direction: column; align-items: center; justify-content: center; width: 100%; height: 100%; min-height: 0; }
  .uhr svg { display: block; flex: 1 1 auto; width: 100%; height: 100%; min-height: 0; }
  .uhr svg.editing { touch-action: none; }
  .uhr svg.editing #numbers > g { cursor: grab; }
  .uhr svg.editing .hit { stroke: var(--muted); stroke-dasharray: 4 4; }
  .uhr #extras text { font-variant-numeric: tabular-nums; fill: currentColor; }
`;

// Zeichnet eine Uhr in `container`. Die Uhr speichert nichts; sie zeigt den übergebenen Zustand.
function createClock(container) {
  const root = document.createElement('div');
  root.className = 'uhr';
  root.innerHTML = `
    <svg id="clock" viewBox="0 0 400 400" role="img" aria-label="Analoge Uhr mit vertauschten Zahlen">
      <g id="face"></g><g id="trails"></g><g id="hands"></g><g id="hub"></g><g id="numbers"></g><g id="extras"></g>
    </svg>`;
  container.append(root);
  const $ = id => root.querySelector('#' + id);
  let digital = null;
  let state, v, slots, timer = 0, frame = 0, running = false;

  const api = {
    editing: false,
    speed: 1,
    now: () => new Date(),
    onSlots: () => {},
    onRender: () => {},
    get values() { return v; },
  };

  // Weg im Uhrzeigersinn von der Zahl `from` zur nächsten; progress läuft von 0 bis 1.
  function segment(from, progress) {
    const to = (from + 1) % 12;
    const start = slots[from] * 30;
    const sweep = (slots[to] * 30 - start + 360) % 360;
    return { from, to, start, sweep, angle: start + sweep * progress, progress };
  }

  // Wie bei einer gewöhnlichen Uhr gleichmäßig im Kreis, unabhängig von der Anordnung.
  // Markiert werden die Zahlen auf den beiden Plätzen, zwischen denen der Zeiger steht.
  function around(position) {
    const place = Math.floor(position), progress = position - place;
    const from = slots.indexOf(place), to = slots.indexOf((place + 1) % 12);
    return { from, to, start: place * 30, sweep: 30, angle: (place + progress) * 30, progress };
  }

  function handsAt(date) {
    const s = date.getSeconds() + date.getMilliseconds() / 1000;
    const m = date.getMinutes();
    const h = date.getHours() % 12;
    // Ein Zeiger ohne „Gleiten“ springt erst zur vollen Sekunde, Minute bzw. Stunde weiter.
    const second = v['second.smooth'] ? s : Math.floor(s);
    const minute = v['minute.smooth'] ? m + s / 60 : m;
    const hour = v['hour.smooth'] ? h + (m + s / 60) / 60 : h;
    return {
      hour:   v['hour.free'] ? around(hour) : segment(Math.floor(hour), hour % 1),
      minute: v['minute.free'] ? around(minute / 5) : segment(Math.floor(minute / 5), (minute / 5) % 1),
      second: v['second.free'] ? around(second / 5) : segment(Math.floor(second / 5), (second / 5) % 1),
    };
  }

  // ---------- Zifferblatt, Zeiger, Spuren ----------
  let handGroups = {}, trails = {};

  function drawFace(g) {
    square(g, CENTER, CENTER, 192, v.faceRound, { fill: 'var(--face)',
      stroke: v.rimWidth > 0 ? v.rimColor : 'none', 'stroke-width': v.rimWidth });
    const count = Number(v.ticks);
    for (let i = 0; i < count; i++) {
      const angle = i * 360 / count;
      const prefix = count === 60 && i % 5 ? 'minor' : 'tick';
      const get = key => v[prefix + key];
      const width = get('Width'), outer = 190 - v.rimWidth / 2 - get('Inset');
      if (get('Style') === 'dot') {
        disc(g, angle, outer - 7, width / 2, get('Round'), get('Color'));
      } else {
        el('rect', { x: CENTER - width / 2, y: CENTER - outer, width, height: get('Length'),
          rx: width / 2 * get('Round') / 100, fill: get('Color'),
          transform: `rotate(${angle} ${CENTER} ${CENTER})` }, g);
      }
    }
  }

  // Ein Zeiger wird in Richtung 12 Uhr gezeichnet; gedreht wird beim Rendern.
  function drawHand(name, g) {
    const get = key => v[name + '.' + key];
    const shape = get('shape'), length = get('length'), width = get('width'), round = get('round');
    const glow = get('glow') / 100;
    const fill = color(name);
    if (shape === 'dot') {
      if (glow) square(g, CENTER, CENTER - length, width, round, { fill: get('glowColor'), opacity: glow * .7 });
      square(g, CENTER, CENTER - length, width / 2, round, { fill });
    }
    if (shape !== 'line') return;
    // Abgerundete Enden ragen um den Radius über Länge und Überstand hinaus.
    const bar = (w, extra) => {
      const corner = w / 2 * round / 100;
      el('rect', { x: CENTER - w / 2, y: CENTER - length - corner, width: w,
        height: length + get('tail') + 2 * corner, rx: corner, fill, ...extra }, g);
    };
    if (glow) bar(width * 3, { fill: get('glowColor'), opacity: glow * .7 });
    bar(width, {});
    const size = get('tip');
    if (!size) return;
    const tipColor = get('tipColor');
    const ring = Math.min(get('tipRing'), size);
    square(g, CENTER, CENTER - length + get('tipOffset'), size - ring / 2, get('tipRound'),
      ring ? { fill: 'none', stroke: tipColor, 'stroke-width': ring } : { fill: tipColor });
  }

  // Sichtbarer Teil eines Weges in Grad ab der Startzahl. Auf kurzen Wegen wird das
  // Kürzen anteilig verringert, damit ein Fünftel der Spur stehen bleibt.
  function trimmed(sweep, start, end) {
    const factor = start + end > 0 ? Math.min(1, sweep * .8 / (start + end)) : 0;
    return [start * factor, sweep - end * factor];
  }

  // Weg zwischen zwei Zahlen als Linie oder Punktespur.
  function drawTrail(name, g) {
    const get = key => v[name + '.' + key];
    const radius = trailRadius(name), width = get('trailWidth'), glow = get('glow') / 100;
    const done = v.doneOpacity / 100, ahead = v.aheadOpacity / 100;

    const round = get('trailRound');

    if (get('trail') === 'arc') {
      const layers = glow ? [[width * 4, glow, true], [width, 1, false]] : [[width, 1, false]];
      const paths = layers.map(([thickness, strength, isGlow]) => {
        const paint = key => {
          const c = get(isGlow ? 'glowColor' : key);
          return { fill: c, stroke: c, 'stroke-linejoin': 'round' };
        };
        const group = el('g', { opacity: strength }, g);
        return { thickness,
          ahead: el('path', { ...paint('aheadColor'), opacity: ahead }, group),
          done: el('path', { ...paint('trailColor'), opacity: done }, group) };
      });
      return h => paths.forEach(path => {
        const [from, to] = h ? trimmed(h.sweep, get('trimStart'), get('trimEnd')) : [0, 0];
        const now = h ? Math.min(to, Math.max(from, h.sweep * h.progress)) : 0;
        band(path.ahead, h ? h.start + now : 0, to - now, radius, path.thickness, round);
        band(path.done, h ? h.start + from : 0, now - from, radius, path.thickness, round);
      });
    }

    if (get('trail') === 'dots') {
      let key = '', dots = [];
      return h => {
        const next = h ? h.start + ':' + h.sweep : '';
        if (next !== key) {
          key = next;
          g.replaceChildren();
          // Je Zeigerschritt: ein Punkt an jeder Stelle, an der der Zeiger ohne „Gleiten“ steht
          // (Minute und Sekunde fünf Schritte zwischen zwei Zahlen, die Stunde einen).
          const perStep = get('dotSteps');
          const [from, to] = !h ? [0, 0] : perStep ? [0, h.sweep] : trimmed(h.sweep, get('trimStart'), get('trimEnd'));
          const steps = !h ? 0 : perStep ? HAND_STEPS[name] : Math.max(1, Math.round((to - from) / get('spacing')));
          dots = [...Array(h ? steps + 1 : 0).keys()].map(i => {
            const offset = from + (to - from) * i / steps;
            const group = el('g', {}, g);
            if (glow) disc(group, h.start + offset, radius, width, round, get('glowColor')).setAttribute('opacity', glow * .7);
            const node = disc(group, h.start + offset, radius, width / 2, round, get('trailColor'));
            return { offset, group, node };
          });
        }
        dots.forEach(dot => {
          const passed = dot.offset <= h.sweep * h.progress + .01;
          dot.group.setAttribute('opacity', passed ? done : ahead);
          dot.node.setAttribute('fill', get(passed ? 'trailColor' : 'aheadColor'));
        });
      };
    }

    return () => {};
  }

  // ---------- Zahlen und Markierungen ----------
  let numberNodes = [];
  let lastMarks = '';

  // Verschiebung vom Mittelpunkt zum Textanker, damit die sichtbaren Ziffern mittig sitzen.
  // Die Schriftzeile selbst hat oben und unten ungleich viel Luft, und eine 1 ist seitlich schief.
  const measure = document.createElement('canvas').getContext('2d');
  function inkOffset(label) {
    measure.font = `${v.fontWeight} ${v.fontSize}px ${v.font}`;
    measure.textAlign = 'center';
    const m = measure.measureText(label);
    return [(m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2,
      (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2];
  }

  function drawNumbers() {
    $('numbers').replaceChildren();
    lastMarks = '';
    numberNodes = slots.map((slot, n) => {
      const [x, y] = point(slot * 30, v.numberRadius);
      const group = el('g', {}, $('numbers'));
      el('circle', { class: 'hit', cx: x, cy: y, r: v.markSize, fill: 'transparent' }, group);
      const marks = el('g', {}, group);
      const [dx, dy] = inkOffset(String(n || 12));
      const text = el('text', {
        x: x + dx, y: y + dy, 'text-anchor': 'middle', 'font-family': v.font,
        'font-size': v.fontSize, 'font-weight': v.fontWeight, fill: v.num,
      }, group);
      text.textContent = n || 12;
      group.onpointerdown = event => startDrag(event, n, group, x, y);
      return { x, y, angle: slot * 30, group, marks, text };
    });
  }

  // Kreisbogen als Pfad-Angabe von `from` bis `to` Grad.
  const slice = (x, y, r, from, to) => {
    const corner = angle => {
      const rad = angle * Math.PI / 180;
      return `${x + r * Math.sin(rad)} ${y - r * Math.cos(rad)}`;
    };
    return { start: corner(from), end: corner(to), large: to - from > 180 ? 1 : 0 };
  };

  // Markierung einer Zahl: gefüllte Sektoren, Ringabschnitte oder kleine Punkte.
  const MARKS = {
    disc({ angle, marks }, colors, n) {
      const r = v.markSize;
      const [x, y] = point(angle, v.numberRadius + v.markOffset);
      if (colors.length === 1) square(marks, x, y, r, v.markRound, { fill: colors[0] });
      if (colors.length < 2) return;
      // Mehrere Farben: Sektoren, auf die Form der Markierung zugeschnitten.
      const clip = el('clipPath', { id: 'mark-' + n }, marks);
      square(clip, x, y, r, v.markRound, {});
      const group = el('g', { 'clip-path': `url(#mark-${n})` }, marks);
      const size = 360 / colors.length;
      colors.forEach((fill, i) => {
        const a = slice(x, y, r * 1.5, i * size, (i + 1) * size);
        el('path', { d: `M ${x} ${y} L ${a.start} A ${r * 1.5} ${r * 1.5} 0 ${a.large} 1 ${a.end} Z`, fill }, group);
      });
    },
    ring({ angle, marks }, colors) {
      const [x, y] = point(angle, v.numberRadius + v.markOffset);
      const size = 360 / colors.length;
      colors.forEach((stroke, i) => square(marks, x, y, v.markSize - 1, v.markRound, {
        fill: 'none', stroke, 'stroke-width': v.markWidth, pathLength: 360,
        'stroke-dasharray': `${size} ${360 - size}`, 'stroke-dashoffset': -i * size,
      }));
    },
    // Punkte unter der Zahl oder auf einem eigenen Punktkreis innerhalb/außerhalb des Zahlenkreises.
    dots({ x, y, angle, marks }, colors, n, names) {
      const layout = dotLayout(names);
      // Nebeneinander steht jeweils, was dieselbe Punktlage hat.
      for (const style of new Set(layout.map(dot => dot.style))) {
        const group = layout.filter(dot => dot.style === style);
        const width = group.reduce((sum, dot) => sum + 2 * dot.r, v.dotSpace * (group.length - 1));
        let left = -width / 2;
        for (const { name, r, d, shift: moved } of group) {
          const fill = v[name + '.markColor'];
          const shift = left + r;
          left += 2 * r + v.dotSpace;
          if (style === 'unten') {
            const cy = Math.min(y + d - moved, CENTER + dotEdge() - r) + moved;
            square(marks, x + shift, cy, r, v.markRound, { fill });
            continue;
          }
          const radius = v.numberRadius + (style === 'innen' ? -d : d);
          disc(marks, angle + (stacked(style) ? 0 : shift / radius * 180 / Math.PI), radius, r, v.markRound, fill);
        }
      }
    },
  };

  const dotEdge = () => v.ticks === '0' ? 188 : 178;
  const stacked = style => style !== 'unten' && (v.dotRow === 'radial' || v.dotRow === 'ringe');

  // Lage, Größe und Abstand zum Zahlenkreis (`d`) der Punkte aller Zeiger in `names`.
  // Die Plätze ergeben sich aus den allgemeinen Werten; eigene Größe und
  // „Punkt verschieben“ (nur mit „Individuell“) wirken nie auf die anderen.
  function dotLayout(names) {
    const step = 2 * v.dotSize + v.dotSpace;
    const room = dotEdge() - v.numberRadius;
    return names.map(name => {
      const style = dotStyle(v, name), inward = style === 'innen', pile = stacked(style);
      const r = v.dotCustom ? v[name + '.dotSize'] : v.dotSize;
      // Feste Ringe: Stunde innen, Sekunde außen, auch wenn Nachbarn fehlen.
      const fixed = pile && v.dotRow === 'ringe';
      // Fest heißt auch: Wechselt ein Zeiger die Lage, bleiben die anderen, wo sie sind.
      const order = fixed ? (inward ? [...HAND_NAMES].reverse() : HAND_NAMES)
        : names.filter(other => dotStyle(v, other) === style);
      // Am Zifferblattrand weicht der ganze Stapel nach innen aus.
      const overflow = !pile || inward ? 0
        : Math.max(0, v.dotGap + 2 * v.dotSize + (order.length - 1) * step - room);
      // Der Abstand zählt nebeneinander bis zum Punktrand, gestapelt bis zum festen Platz.
      let d = (pile ? v.dotSize + order.indexOf(name) * step - overflow : r) + v.dotGap;
      const circle = style !== 'unten';
      if (!inward && circle) d = Math.min(d, room - r);
      // Von Hand verschobene Punkte dürfen überall hin, auch neben das Zifferblatt.
      const shift = v.dotCustom ? v[name + '.dotShift'] : 0;
      d += shift;
      return { name, style, r, d, shift };
    });
  }

  // Ragt etwas über das Zifferblatt hinaus, wird der Ausschnitt größer
  // und die Uhr dadurch gleichmäßig kleiner.
  function fitView() {
    let half = Math.max(CENTER, v.numberRadius + v.fontSize, v.hubSize);
    if (v.markStyle === 'disc' || v.markStyle === 'ring') {
      half = Math.max(half, v.numberRadius + v.markOffset + v.markSize);
    }
    for (const name of HAND_NAMES) {
      if (v[name + '.shape'] !== 'none') {
        half = Math.max(half, v[name + '.length'] + v[name + '.width'] / 2, v[name + '.tail']);
      }
      if (v[name + '.trail'] !== 'none') half = Math.max(half, Math.abs(trailRadius(name)) + v[name + '.trailWidth']);
    }
    if (isDots(v)) {
      for (const { style, r, d } of dotLayout(HAND_NAMES)) {
        const reach = style === 'innen' ? Math.abs(v.numberRadius - d)
          : style === 'aussen' ? Math.abs(v.numberRadius + d) : v.numberRadius + Math.abs(d);
        half = Math.max(half, reach + r + 4);
      }
    }
    half = Math.max(40, half + v.margin);
    // Bei negativem Abstand wird die Uhr größer als ihre Fläche, ohne beschnitten zu werden.
    $('clock').style.overflow = v.margin < 0 ? 'visible' : '';
    const extra = drawExtras(half);
    $('clock').setAttribute('viewBox', `${CENTER - half} ${CENTER - half} ${2 * half} ${2 * half + extra}`);
    // Feste Größe statt Anpassen an die Fläche: die Breite zählt, die Höhe folgt dem Bild.
    Object.assign($('clock').style, v.autoSize ? { flex: '', width: '', height: '' }
      : { flex: 'none', width: v.clockPx + 'px', height: v.clockPx * (2 * half + extra) / (2 * half) + 'px' });
  }

  // Legende und Digitalzeit unter der Uhr; gibt die dafür nötige Höhe zurück.
  // Die Schrift wächst mit dem Ausschnitt, damit sie im Verhältnis zur Uhr gleich bleibt.
  function drawExtras(half) {
    const g = $('extras');
    g.replaceChildren();
    digital = null;
    const scale = half / CENTER;
    const zoom = v.size / 100;
    // Ragt die Uhr bei negativem Außenabstand hinaus, rückt der Text darunter.
    const top = CENTER + Math.max(half, half - v.margin);
    let y = top;
    const line = (size, gap) => {
      y += (size * zoom + gap) * scale;
      return el('text', { x: CENTER, y, 'text-anchor': 'middle', 'font-size': size * zoom * scale }, g);
    };
    if (state.legend) {
      const text = line(18, 10);
      [['hour', 'Stunde'], ['minute', 'Minute'], ['second', 'Sekunde']].forEach(([name, label], i) => {
        el('tspan', { fill: color(name), style: `fill: var(--${name})`, dx: i ? 16 * scale : 0 }, text).textContent = '● ';
        el('tspan', {}, text).textContent = label;
      });
    }
    if (state.digital) digital = line(28, 8);
    return y > top ? y - CENTER - half + 10 * scale : 0;
  }

  // Die Spur liegt auf ihrem eigenen Kreis oder auf dem der Markierung.
  function trailRadius(name) {
    if (!v[name + '.radiusOnDot']) return v[name + '.radius'];
    if (v.markStyle === 'disc' || v.markStyle === 'ring') return v.numberRadius + v.markOffset;
    const [{ style, d }] = dotLayout([name]);
    if (style === 'unten') return v[name + '.radius'];
    return v.numberRadius + (style === 'innen' ? -d : d);
  }

  function paintMark(node, names, n) {
    const colors = names.map(name => v[name + '.markColor']);
    node.marks.replaceChildren();
    node.names = names;
    const active = colors.length > 0;
    node.text.setAttribute('fill', !active ? v.num : behindNumber(v) ? v.onDisc : v.active);
    (MARKS[v.markStyle] || MARKS.dots)(node, colors, n, names);
  }

  // hands: Liste aus [Name, Abschnitt] aller Zeiger, die markiert werden.
  function markNumbers(hands) {
    const key = hands.map(([name, h]) => name + h.from).join();
    if (key === lastMarks) return;
    lastMarks = key;
    numberNodes.forEach((node, n) => paintMark(node, hands
      .filter(([, h]) => n === h.from || n === h.to)
      .map(([name]) => name), n));
  }

  function svgPoint(event) {
    return new DOMPoint(event.clientX, event.clientY).matrixTransform($('clock').getScreenCTM().inverse());
  }

  // Zieht man eine Zahl auf eine andere, tauschen die beiden ihre Plätze.
  function startDrag(event, n, group, x, y) {
    const locked = slot => state.fixTwelve && slot === 0;
    if (!api.editing || locked(slots[n])) return;
    event.preventDefault();
    $('numbers').appendChild(group);
    group.setPointerCapture(event.pointerId);
    group.onpointermove = e => {
      const p = svgPoint(e);
      group.setAttribute('transform', `translate(${p.x - x} ${p.y - y})`);
    };
    const stop = () => {
      group.onpointermove = group.onpointerup = group.onpointercancel = null;
      group.removeAttribute('transform');
    };
    group.onpointercancel = stop;
    group.onpointerup = e => {
      stop();
      const p = svgPoint(e);
      const target = normalSlots().find(slot => {
        const [sx, sy] = point(slot * 30, v.numberRadius);
        return Math.hypot(p.x - sx, p.y - sy) < 36;
      });
      if (target !== undefined && target !== slots[n] && !locked(target)) api.onSlots(swapped(slots, n, target));
    };
  }

  function updateVisibility() {
    const all = api.editing || !state.onlyActive;
    numberNodes.forEach((node, n) => {
      // Die Ziffer lässt sich je Zeiger ausblenden; seine Markierung bleibt stehen.
      const digit = all || (node.names || []).some(name => v[name + '.numbers']) || (n === 0 && state.fixTwelve);
      node.group.setAttribute('visibility', digit || node.marks.childElementCount > 0 ? 'visible' : 'hidden');
      if (digit) node.text.removeAttribute('visibility');
      else node.text.setAttribute('visibility', 'hidden');
    });
  }

  api.update = next => {
    state = next;
    v = scaleSizes(resolveValues(state));
    for (const key of COLOR_KEYS) v[key] = cssColor(v[key]);
    slots = state.slots;
    for (const key of ['bg', 'face', 'ink', 'muted', 'num']) root.style.setProperty('--' + key, v[key]);
    for (const name of HAND_NAMES) root.style.setProperty('--' + name, v[name + '.color']);
    for (const layer of ['face', 'trails', 'hands', 'hub']) $(layer).replaceChildren();
    drawFace($('face'));
    for (const name of HAND_NAMES) {
      trails[name] = drawTrail(name, el('g', {}, $('trails')));
      handGroups[name] = el('g', {}, $('hands'));
      drawHand(name, handGroups[name]);
    }
    if (v.hubSize > 0) square($('hub'), CENTER, CENTER, v.hubSize, v.hubRound, { fill: v.hubColor });
    drawNumbers();
    fitView();
    if (running) api.start();
  };

  api.render = () => {
    if (!state) return;
    const now = api.now();
    const hands = handsAt(now);
    // Im Zeitraffer würde die Sekundenmarkierung nur flackern.
    const showSecond = api.speed <= 1;
    for (const name of HAND_NAMES) {
      handGroups[name].setAttribute('transform', `rotate(${hands[name].angle} ${CENTER} ${CENTER})`);
      trails[name](name !== 'second' || showSecond ? hands[name] : null);
    }
    markNumbers(Object.entries(hands).slice(0, showSecond ? 3 : 2));
    updateVisibility();
    if (digital) digital.textContent = now.toLocaleTimeString('de-DE');
    api.onRender(now);
  };

  api.stop = () => {
    running = false;
    clearTimeout(timer);
    cancelAnimationFrame(frame);
  };

  // Gleitende Zeiger brauchen jedes Bild, sonst reicht ein Takt je Sekunde.
  api.start = () => {
    api.stop();
    running = true;
    const tick = () => {
      api.render();
      if (!running) return;
      if (v && (v['second.smooth'] || v['minute.smooth'] || api.speed > 1)) frame = requestAnimationFrame(tick);
      else timer = setTimeout(tick, 1000 - Date.now() % 1000 + 5);
    };
    tick();
  };

  return api;
}

// ---------- Gestalter ----------
// Uhr samt allen Einstellungen. Die HTML-Seite zeigt ihn als ganze Seite,
// Home Assistant als Editor der Karte. Gespeichert wird außen: jede Änderung
// wird als Ereignis `state-changed` gemeldet.

const ICONS = {
  theme: '<path d="M12 3a9 9 0 1 0 0 18c1.7 0 2-1 1.5-2s0-2.500 2-2.500H18a3 3 0 0 0 3-3C21 7 17 3 12 3z"/><circle cx="7.500" cy="11" r="1"/><circle cx="11" cy="7.500" r="1"/><circle cx="16" cy="9" r="1"/>',
  numbers: '<path d="M4 8l3-2v12M12 8c0-3 6-3 6 0 0 2-6 6-6 10h7"/>',
  hands: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 3"/>',
  face: '<circle cx="12" cy="12" r="9"/><path d="M12 3v3M21 12h-3M12 21v-3M3 12h3"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/>',
  time: '<path d="M7 3h10M7 21h10M8 3c0 5 8 6 8 9s-8 4-8 9M16 3c0 5-8 6-8 9s8 4 8 9"/>',
};

// Aufbau der Einstellungen: Karten → Reiter → Abschnitte. Ein Abschnitt enthält
// Schlüssel von Einstellungen oder mit '#' beginnende feste Bausteine.
const handTab = (name, title) => ({ title, sections: [
  ['Zeiger', ['shape', 'smooth', 'free', 'length', 'width', 'tail', 'round', 'color']],
  ['Scheibe', ['tip', 'tipOffset', 'tipRound', 'tipRing', 'tipColor']],
  ['Spur', ['trail', 'dotSteps', 'radiusOnDot', 'radius', 'trailWidth', 'spacing', 'trailRound', 'trimStart', 'trimEnd', 'trailColor', 'aheadColor']],
  ['Markierung und Leuchten', ['markColor', 'dotStyle', 'dotSize', 'dotShift', 'glow', 'glowColor']],
].map(([label, keys]) => [label, keys.map(key => name + '.' + key)]) });

const tickKeys = prefix => ['Style', 'Width', 'Length', 'Round', 'Inset', 'Color'].map(key => prefix + key);

const LAYOUT = [
  { id: 'theme', title: 'Theme', sub: 'Vorlage wählen, speichern und übertragen', tabs: [
    { title: 'Vorlagen', sections: [['Theme', ['#themes']], ['Eigenes Theme', ['#own']]] },
    { title: 'Export und Import', sections: [['Übertragen', ['#transfer']]] },
  ] },
  { id: 'numbers', title: 'Zahlen', sub: 'Anordnung, Schrift und Markierung', tabs: [
    { title: 'Anordnung', sections: [['Plätze', ['#arrange']], ['Anzeige', ['#fixTwelve', '#onlyActive', '#shuffleOnLoad']],
      ['Sichtbare Zahlen je Zeiger', ['hour.numbers', 'minute.numbers', 'second.numbers']]] },
    { title: 'Schrift', sections: [['Schrift', ['numberRadius', 'font', 'fontSize', 'fontWeight', 'num', 'active', 'onDisc']]] },
    { title: 'Markierung', sections: [
      ['Punktlage', ['markStyle', 'dotRow', 'dotCustom']],
      ['Maße', ['markSize', 'markRound', 'markOffset', 'markWidth', 'dotGap', 'dotSize', 'dotSpace']],
    ] },
  ] },
  { id: 'hands', title: 'Zeiger', sub: 'Stunde, Minute, Sekunde und ihre Spuren', tabs: [
    handTab('hour', 'Stunde'), handTab('minute', 'Minute'), handTab('second', 'Sekunde'),
    { title: 'Allgemein', sections: [['Deckkraft der Spuren', ['doneOpacity', 'aheadOpacity']]] },
  ] },
  { id: 'face', title: 'Zifferblatt', sub: 'Blatt, Striche und Farben', tabs: [
    { title: 'Blatt', sections: [
      ['Größe', ['autoSize', 'clockPx', 'size', 'margin']],
      ['Form und Rand', ['faceRound', 'rimWidth', 'rimColor']],
      ['Mittelpunkt', ['hubSize', 'hubRound', 'hubColor']],
    ] },
    { title: 'Striche', sections: [
      ['Anzahl', ['ticks']], ['Große Striche', tickKeys('tick')], ['Kleine Striche', tickKeys('minor')],
    ] },
    { title: 'Farben', sections: [['Farben', ['#dark', 'bg', 'face', 'ink', 'muted']]] },
  ] },
  { id: 'card', title: 'Anzeige', sub: 'Zusätze rund um die Uhr', tabs: [
    { title: 'Anzeige', sections: [['Zusätze', ['#digital', '#legend', '#transparent']]] },
  ] },
  { id: 'time', title: 'Testzeit', sub: 'Uhrzeit und Tempo zum Ausprobieren', tabs: [
    { title: 'Testzeit', sections: [['Uhrzeit', ['#time']], ['Tempo', ['#speed']]] },
  ] },
];

// Erklärungen hinter dem ⓘ; Zeiger-Einstellungen ohne den Vorsatz "hour." usw.
const HINTS = {
  smooth: 'An: Der Zeiger läuft gleichmäßig. Aus: Er springt erst zur vollen Sekunde, Minute oder Stunde.',
  shape: 'Strich, nur ein Punkt oder gar kein Zeiger.',
  tail: 'Wie weit der Zeiger hinter die Mitte hinausragt.',
  round: '0 ist eckig, 100 ganz rund.',
  tip: 'Scheibe auf dem Zeiger, wie bei der Bahnhofsuhr. 0 schaltet sie aus.',
  tipOffset: 'Abstand der Scheibe von der Zeigerspitze.',
  tipRing: '0 ist eine volle Scheibe, sonst die Stärke des Rings.',
  trail: 'Zeigt den Weg von der letzten zur nächsten Zahl.',
  radius: 'Durchmesser des Kreises, auf dem die Spur liegt.',
  dotSteps: 'Ein Punkt an jeder Stelle, an der der Zeiger ohne „Gleiten“ stehen würde: Minute und Sekunde fünf Schritte je Zahl, die Stunde einen.',
  trimStart: 'Lässt die Spur später beginnen.',
  trimEnd: 'Lässt die Spur früher enden.',
  markColor: 'Farbe, mit der die aktuellen Zahlen dieses Zeigers markiert werden.',
  radiusOnDot: 'Legt die Spur auf den Kreis, auf dem der Punkt, die Scheibe oder der Ring dieses Zeigers liegt. Bei „hintereinander radial“ zählt der Platz eines einzelnen Punkts; mit „fester Ring je Zeiger“ passt es immer.',
  dotCustom: 'Jeder Zeiger bekommt unter Zeiger eigene Punktlage, Punktgröße und Verschiebung.',
  dotShift: 'Verschiebt nur den Punkt dieses Zeigers: positiv weiter weg von der Zahl, negativ näher heran. Liegt er außerhalb, wird die Uhr kleiner dargestellt.',
  numberRadius: 'Durchmesser des Kreises, auf dem die Zahlen sitzen.',
  markStyle: 'Wie die Zahlen gekennzeichnet werden, zwischen denen ein Zeiger steht.',
  dotRow: 'Wie die Punkte angeordnet sind, wenn mehrere Zeiger dieselbe Zahl markieren.',
  markOffset: 'Schiebt Scheibe oder Ring nach innen oder außen.',
  doneOpacity: 'Deckkraft des schon zurückgelegten Teils der Spur.',
  aheadOpacity: 'Deckkraft des noch kommenden Teils der Spur.',
  ink: 'Farbe für Legende und Digitalzeit.',
  autoSize: 'Ausgeschaltet gilt die feste Uhrgröße, unabhängig von der Größe der Karte.',
  'hour.free': 'Der Stundenzeiger läuft wie gewohnt im Kreis, statt von Zahl zu Zahl zu wandern.',
  'minute.free': 'Der Minutenzeiger läuft wie gewohnt im Kreis, statt von Zahl zu Zahl zu wandern.',
  'second.free': 'Der Sekundenzeiger läuft wie gewohnt im Kreis, statt von Zahl zu Zahl zu wandern.',
  'hour.numbers': 'Aus: Die Zahlen, die nur der Stundenzeiger braucht, bleiben unsichtbar. Seine Punkte bleiben.',
  'minute.numbers': 'Aus: Die Zahlen, die nur der Minutenzeiger braucht, bleiben unsichtbar. Seine Punkte bleiben.',
  'second.numbers': 'Aus: Die Zahlen, die nur der Sekundenzeiger braucht, bleiben unsichtbar. Seine Punkte bleiben.',
  size: 'Ändert Schrift, Punkte, Markierungen, Zeiger-, Spur- und Strichstärken gemeinsam. Lagen und Längen bleiben gleich.',
  margin: 'Freier Platz rund um die Uhr samt allem, was über das Zifferblatt hinausragt. Negativ vergrößert die Uhr in den Rand hinein.',
  faceRound: '100 ist rund, 0 quadratisch.',
  color: 'Farbname wie red, blue oder primary, Hex wie #ff8800 oder rgb(255, 136, 0). Leeren setzt den Standard.',
  '#fixTwelve': 'Die 12 bleibt oben, auch beim Mischen.',
  '#shuffleOnLoad': 'Beim Neuladen und bei jedem Öffnen der Dashboard-Ansicht werden die Zahlen neu verteilt. Die eigene Anordnung gilt dann nicht.',
  '#onlyActive': 'Zeigt nur die Zahlen, zwischen denen gerade ein Zeiger steht.',
  '#dark': 'Dunkle Farben, falls das Theme welche mitbringt. Farben werden für Hell und Dunkel getrennt gemerkt.',
  '#transparent': 'Die Karte ohne eigenen Hintergrund.',
};

const SWITCHES = {
  fixTwelve: '12 fest oben', onlyActive: 'Nur aktive Zahlen', dark: 'Dunkel',
  shuffleOnLoad: 'Bei jedem Öffnen neu mischen',
  digital: 'Digitalzeit', legend: 'Legende', transparent: 'Transparenter Hintergrund',
};
const CARD_ONLY = new Set(['transparent']);

const BLOCKS = {
  themes: '<div class="chips" id="themes" aria-label="Theme"></div>',
  own: `<div class="line"><input type="text" id="themeName" placeholder="Name für eigenes Theme" maxlength="30" aria-label="Name für eigenes Theme">
    <button type="button" id="saveTheme">Speichern</button></div>
    <div class="line"><button type="button" id="resetAll">Theme zurücksetzen</button>
    <button type="button" id="deleteTheme">Eigenes Theme löschen</button></div>`,
  transfer: `<div class="line"><button type="button" id="exportFile">Als Datei speichern</button>
    <button type="button" id="importFile">Datei laden</button>
    <input type="file" id="importInput" accept=".json,application/json" hidden></div>
    <textarea id="exportText" aria-label="Export als Text" placeholder="Zum Übertragen: Text erzeugen und kopieren, oder einen Export hier einfügen."></textarea>
    <div class="line"><button type="button" id="copyText">Text erzeugen und kopieren</button>
    <button type="button" id="applyText">Text übernehmen</button></div>
    <div id="fileStatus" aria-live="polite"></div>`,
  arrange: `<div class="line"><button type="button" id="shuffle">Neu mischen</button>
    <button type="button" id="normal">Normale Uhr</button>
    <button type="button" id="edit" aria-pressed="false">Zahlen ziehen</button></div>`,
  time: ['hour:Stunde:11', 'minute:Minute:59', 'second:Sekunde:59'].map(entry => {
    const [name, label, max] = entry.split(':');
    return `<div class="timerow"><span>${label}</span><input type="range" id="${name}Slider" min="0" max="${max}" aria-label="${label}"><output></output></div>`;
  }).join(''),
  speed: `<div class="segment">${[[1, 'Echtzeit'], [0, 'Pause'], [60, '60×'], [600, '600×']]
    .map(([speed, label]) => `<button type="button" data-speed="${speed}" aria-pressed="${speed === 1}">${label}</button>`).join('')}</div>`,
};

const DESIGNER_CSS = `
  :host {
    display: block; container-type: inline-size; font-family: system-ui, sans-serif; font-size: 14px;
    color: var(--ui-ink, #e6e9ee); --accent: var(--ui-accent, #22b455);
    --surface: var(--ui-surface, #253044); --line: var(--ui-border, #3a465c); --soft: var(--ui-muted, #97a3b6);
  }
  [hidden] { display: none !important; }
  /* Die eigenständige Seite zeigt keine Optionen, die nur die Karte betreffen. */
  :host([standalone]) .card-only { display: none; }
  .wrap { display: flex; flex-direction: column; align-items: center; gap: 20px; }
  .stage {
    position: sticky; top: 0; z-index: 1; box-sizing: border-box; padding: 12px; border-radius: 14px;
    display: flex; flex-direction: column; align-items: center; width: min(100%, 520px);
  }
  .stage .uhr svg { width: min(100%, 38vh); }
  .panel { display: flex; flex-direction: column; gap: 10px; width: min(100%, 520px); min-width: 0; }
  /* Breit: Einstellungen links, die Uhr rechts daneben bleibt beim Scrollen stehen. */
  @container (min-width: 820px) {
    .wrap { flex-direction: row; align-items: flex-start; justify-content: center; }
    .stage { order: 2; top: 16px; flex: 1 1 0; min-width: 0; max-width: 760px; width: auto; }
    .stage .uhr svg { width: min(100%, 80vh); }
    .panel { flex: 0 0 440px; }
  }

  button, select, input, textarea { font: inherit; color: inherit; }
  button {
    cursor: pointer; padding: 7px 12px; border-radius: 8px; border: 1px solid var(--line); background: var(--surface);
  }
  button[aria-pressed="true"] { border-color: var(--accent); color: var(--accent); }
  select, input[type="text"], input[type="number"], input[type="search"], textarea {
    box-sizing: border-box; width: 100%; min-width: 0; padding: 8px 10px; border-radius: 8px;
    border: 1px solid transparent; background: var(--surface);
  }
  select option { background: var(--surface); }
  :focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
  textarea { min-height: 90px; resize: vertical; font: 12px Consolas, monospace; }

  .card { border: 1px solid var(--line); border-radius: 12px; }
  .head {
    display: flex; align-items: center; gap: 12px; width: 100%; padding: 12px; text-align: left;
    background: none; border: 0; border-radius: 12px;
  }
  .icon {
    display: grid; place-items: center; width: 34px; height: 34px; flex: none; border-radius: 8px;
    background: var(--surface); color: var(--accent);
  }
  .icon svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
  .titles { flex: 1; min-width: 0; }
  .titles b { display: block; text-transform: uppercase; letter-spacing: .03em; }
  .titles small { display: block; color: var(--soft); }
  .chevron { width: 8px; height: 8px; border: solid var(--soft); border-width: 0 2px 2px 0; transform: rotate(45deg); margin-right: 4px; }
  .card.open .chevron { transform: rotate(225deg); }
  .body { display: none; padding: 0 12px 12px; }
  .card.open .body { display: block; }

  .tabs, .segment { display: flex; flex-wrap: wrap; gap: 4px; padding: 4px; margin-bottom: 4px; border-radius: 10px; background: var(--surface); }
  .tabs button, .segment button {
    flex: 1; border: 0; background: none; font-weight: 600; font-size: 12px; text-transform: uppercase;
    letter-spacing: .03em; color: var(--soft); white-space: nowrap;
  }
  .tabs button[aria-pressed="true"], .segment button[aria-pressed="true"] { background: var(--ui-page, #1a2232); color: var(--accent); }
  .badge { display: inline-block; min-width: 1.5em; margin-left: 6px; border-radius: 9px; background: var(--line); color: var(--accent); }

  h4 {
    margin: 14px 0 8px; padding-bottom: 6px; border-bottom: 1px solid var(--line);
    font-size: 12px; text-transform: uppercase; letter-spacing: .05em; color: var(--soft);
  }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 12px 10px; align-items: end; }
  .cell { min-width: 0; }
  .wide { grid-column: 1 / -1; }
  .caption { display: flex; align-items: center; gap: 4px; margin-bottom: 4px; font-size: 12px; color: var(--soft); }
  .info {
    flex: none; width: 15px; height: 15px; padding: 0; border-radius: 50%; border: 1px solid currentColor;
    background: none; font: italic 10px/1 Georgia, serif;
  }
  .hint { margin: 4px 0 0; font-size: 12px; color: var(--soft); }
  .rangebox { display: grid; grid-template-columns: minmax(0, 1fr) 62px; gap: 6px; align-items: center; }
  .rangebox input[type="number"] { padding: 6px; }
  input[type="range"] { width: 100%; min-width: 0; accent-color: var(--accent); }
  .colorbox { display: grid; grid-template-columns: minmax(0, 1fr) 40px; gap: 6px; }
  input[aria-invalid="true"] { border-color: #f44336; }
  input[type="color"] {
    width: 100%; height: 36px; box-sizing: border-box; padding: 4px; border: 0; border-radius: 8px;
    background: var(--surface); cursor: pointer;
  }
  .switchcell { align-self: center; display: flex; flex-wrap: wrap; align-items: center; gap: 4px; }
  .switchcell label { display: flex; align-items: center; gap: 8px; max-width: calc(100% - 20px); cursor: pointer; }
  .switchcell .hint { flex-basis: 100%; }
  input[role="switch"] {
    appearance: none; position: relative; flex: none; width: 36px; height: 20px; margin: 0;
    border-radius: 10px; background: var(--line); cursor: pointer;
  }
  input[role="switch"]::after {
    content: ""; position: absolute; top: 3px; left: 3px; width: 14px; height: 14px; border-radius: 50%;
    background: #fff; transition: left .15s;
  }
  input[role="switch"]:checked { background: var(--accent); }
  input[role="switch"]:checked::after { left: 19px; }

  .chips, .line { display: flex; flex-wrap: wrap; gap: 8px; }
  .line { margin-bottom: 8px; align-items: center; }
  .line input[type="text"] { flex: 1; width: auto; }
  textarea { margin-bottom: 8px; }
  .timerow { display: grid; grid-template-columns: 5em minmax(0, 1fr) 2.5ch; gap: 8px; align-items: center; margin-bottom: 6px; }
  .reset { margin-top: 14px; font-size: 12px; }

  .panel.searching .tabs, .panel.searching .reset { display: none; }
  .panel.searching .body { display: block; }
  .panel.searching .page { display: block !important; }
  .miss { display: none !important; }
`;

class CrazyClockDesigner extends HTMLElement {
  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>${CLOCK_CSS}${DESIGNER_CSS}</style>
      <div class="wrap"><div class="stage"></div>
        <div class="panel"><input type="search" id="search" placeholder="Einstellungen suchen" aria-label="Einstellungen suchen"></div>
      </div>`;
    this.$ = id => root.getElementById(id);
    this.controls = new Map();
    this.confirmDelete = false;
    this.time = { speed: 1, simBase: 0, realBase: 0, shifted: false };
    this.clock = createClock(root.querySelector('.stage'));
    this.clock.now = () => this.currentTime();
    this.clock.onRender = now => this.syncSliders(now);
    this.clock.onSlots = slots => this.change({ slots });
    this.stage = root.querySelector('.stage');
    this.panel = root.querySelector('.panel');
    this.tabs = [];
    this.probe = document.createElement('span');
    this.probe.hidden = true;
    this.pixel = Object.assign(document.createElement('canvas'), { width: 1, height: 1 })
      .getContext('2d', { willReadFrequently: true });
    const names = document.createElement('datalist');
    names.id = 'colorNames';
    names.append(...Object.keys(HA_COLORS).map(name => new Option(name)));
    root.append(this.probe, names);
    this.buildPanel();
    this.bind();
  }

  connectedCallback() {
    if (!this._state) return;
    // Erst im Dokument lassen sich Farbnamen in die Farbe des Wählers umrechnen.
    this.syncControls();
    this.updateStage();
  }

  disconnectedCallback() {
    this.clock.stop();
  }

  get state() {
    return this._state;
  }

  set state(next) {
    this._state = normalizeState(next);
    this.refresh();
    if (this.isConnected) this.updateStage();
  }

  // Als Karteneditor (`embedded`) zeigt Home Assistant selbst eine Vorschau. Die eigene
  // Uhr erscheint dann nur, wo man sie braucht: beim Ziehen der Zahlen und bei der Testzeit.
  updateStage() {
    const needed = !this.hasAttribute('embedded') || this.clock.editing ||
      this.shadowRoot.querySelector('[data-card="time"]').classList.contains('open');
    this.stage.hidden = !needed;
    if (needed) this.clock.start();
    else this.clock.stop();
  }

  // Übernimmt Änderungen, zeichnet neu und meldet den neuen Zustand.
  change(patch = {}) {
    Object.assign(this._state, patch);
    this.refresh();
    this.dispatchEvent(new CustomEvent('state-changed', { detail: structuredClone(this._state) }));
  }

  setOverrides(overrides) {
    this.change({ values: { ...this._state.values, [this._state.theme]: overrides } });
  }

  refresh() {
    const state = this._state;
    this.clock.update(state);
    this.clock.render();
    this.stage.style.background = this.clock.values.bg;
    this.stage.style.color = this.clock.values.ink;
    this.syncControls();
    this.buildThemeButtons();
    for (const id of Object.keys(SWITCHES)) this.$(id).checked = state[id];
    this.$('dark').closest('.cell').hidden = !themeOf(state, state.theme).darkColors;
    this.$('deleteTheme').hidden = !state.themes[state.theme];
    this.syncSections();
    this.search();
  }

  buildPanel() {
    const node = (tag, className, parent) => {
      const element = document.createElement(tag);
      if (className) element.className = className;
      parent?.append(element);
      return element;
    };
    const fields = new Map(FIELDS.map(field => [field.key, field]));
    const listed = new Set(LAYOUT.flatMap(c => c.tabs.flatMap(t => t.sections.flatMap(([, keys]) => keys))));
    // Neue Einstellungen ohne Platz im Aufbau landen nicht im Nichts.
    const rest = FIELDS.map(f => f.key).filter(key => !listed.has(key));
    const cards = rest.length
      ? [...LAYOUT, { id: 'face', title: 'Weitere', sub: 'Noch nicht einsortiert', tabs: [{ title: 'Weitere', sections: [['Weitere', rest]] }] }]
      : LAYOUT;

    for (const config of cards) {
      const card = node('section', 'card', this.panel);
      card.dataset.card = config.id;
      const head = node('button', 'head', card);
      head.type = 'button';
      head.setAttribute('aria-expanded', 'false');
      head.innerHTML = `<span class="icon"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[config.id]}</svg></span>
        <span class="titles"><b>${config.title}</b><small>${config.sub}</small></span><span class="chevron"></span>`;
      head.onclick = () => {
        head.setAttribute('aria-expanded', card.classList.toggle('open'));
        this.updateStage();
      };
      const body = node('div', 'body', card);
      const bar = node('div', 'tabs', body);
      bar.hidden = config.tabs.length < 2;
      const pages = [];
      config.tabs.forEach((tab, index) => {
        const button = node('button', '', bar);
        button.type = 'button';
        button.textContent = tab.title;
        const badge = node('span', 'badge', button);
        const page = node('div', 'page', body);
        page.hidden = index > 0;
        button.setAttribute('aria-pressed', index === 0);
        button.onclick = () => {
          pages.forEach((p, i) => p.hidden = i !== index);
          bar.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', i === index));
        };
        pages.push(page);
        const keys = [];
        for (const [label, entries] of tab.sections) {
          const section = node('div', 'section', page);
          node('h4', '', section).textContent = label;
          const grid = node('div', 'grid', section);
          for (const entry of entries) {
            if (entry.startsWith('#')) this.buildBlock(entry.slice(1), grid, node);
            else {
              this.buildField(fields.get(entry), grid, node);
              keys.push(entry);
            }
          }
        }
        if (keys.length) {
          const reset = node('button', 'reset', page);
          reset.type = 'button';
          reset.textContent = 'Diesen Reiter zurücksetzen';
          reset.onclick = () => {
            const overrides = { ...overridesOf(this._state) };
            for (const key of keys) delete overrides[storeKey(this._state, key)];
            this.setOverrides(overrides);
          };
        }
        this.tabs.push({ keys, badge, title: tab.title, card: config.title });
      });
    }
  }

  // Name einer Einstellung samt ⓘ, das eine Erklärung ein- und ausblendet.
  buildCaption(text, hintKey, cell, node) {
    const caption = node('div', 'caption', cell);
    node('span', '', caption).textContent = text;
    this.addHint(hintKey, caption, cell, node);
  }

  addHint(key, parent, cell, node) {
    if (!HINTS[key]) return;
    const info = node('button', 'info', parent);
    info.type = 'button';
    info.textContent = 'i';
    info.title = HINTS[key];
    info.setAttribute('aria-label', 'Erklärung');
    const hint = node('p', 'hint', cell);
    hint.textContent = HINTS[key];
    hint.hidden = true;
    info.onclick = () => hint.hidden = !hint.hidden;
  }

  buildBlock(name, grid, node) {
    if (name in SWITCHES) {
      const cell = node('div', 'cell switchcell' + (CARD_ONLY.has(name) ? ' card-only' : ''), grid);
      this.buildSwitch(name, SWITCHES[name], cell, node);
      this.addHint('#' + name, cell, cell, node);
      return;
    }
    const cell = node('div', 'cell wide', grid);
    cell.innerHTML = BLOCKS[name];
  }

  buildSwitch(id, text, cell, node) {
    const label = node('label', '', cell);
    const input = node('input', '', label);
    input.type = 'checkbox';
    input.id = id;
    input.setAttribute('role', 'switch');
    node('span', '', label).textContent = text;
    return input;
  }

  buildField(field, grid, node) {
    const cell = node('div', 'cell', grid);
    const hintKey = field.key.slice(field.key.indexOf('.') + 1);
    let input, number, swatch;
    if (field.type === 'check') {
      cell.classList.add('switchcell');
      input = this.buildSwitch('set-' + field.key, field.label, cell, node);
      this.addHint(hintKey, cell, cell, node);
    } else if (field.type === 'color') {
      this.buildCaption(field.label, hintKey, cell, node);
      ({ input, swatch } = this.buildColor(field, node('div', 'colorbox', cell), node));
    } else {
      this.buildCaption(field.label, hintKey, cell, node);
      const box = field.type === 'range' ? node('div', 'rangebox', cell) : cell;
      input = node(field.type === 'select' ? 'select' : 'input', '', box);
      input.id = 'set-' + field.key;
      input.setAttribute('aria-label', field.label);
      if (field.type === 'select') {
        for (const [value, text] of field.options) input.add(new Option(text, value));
      } else {
        input.type = field.type;
      }
      if (field.type === 'range') {
        const times = field.times || 1;
        Object.assign(input, { min: field.min, max: field.max, step: field.step || 1 });
        number = node('input', '', box);
        // Eintippen darf man auch Werte über den Regler hinaus. Prozentwerte enden bei 100,
        // und eine Untergrenze ab 0 bleibt, weil darunter nichts gezeichnet werden kann.
        const percent = field.min === 0 && field.max === 100;
        const low = field.min < 0 ? -Infinity : field.min, high = percent ? field.max : Infinity;
        Object.assign(number, { type: 'number', step: 'any' });
        if (Number.isFinite(low)) number.min = low * times;
        if (Number.isFinite(high)) number.max = high * times;
        number.setAttribute('aria-label', field.label + ' als Zahl');
        // Erst beim Verlassen übernehmen, damit man ungestört tippen kann.
        number.onchange = () => {
          const value = Number(number.value) / times;
          if (number.value !== '' && Number.isFinite(value)) {
            this.setValue(field, Math.min(high, Math.max(low, value)));
          } else {
            this.syncControls();
          }
        };
      }
    }
    if (field.type !== 'color') {
      input.addEventListener('input', () => this.setValue(field, field.type === 'range' ? Number(input.value)
        : field.type === 'check' ? input.checked : input.value));
    }
    this.controls.set(field.key, { field, label: cell, input, number, swatch });
  }

  // Textfeld für Farbnamen, Hex oder rgb() und daneben der Farbwähler.
  buildColor(field, box, node) {
    const input = node('input', '', box);
    Object.assign(input, { type: 'text', id: 'set-' + field.key, spellcheck: false, autocomplete: 'off' });
    input.setAttribute('aria-label', field.label);
    input.setAttribute('list', 'colorNames');
    const swatch = node('input', '', box);
    swatch.type = 'color';
    swatch.setAttribute('aria-label', field.label + ' wählen');
    // Gültige Eingaben wirken sofort.
    input.addEventListener('input', () => {
      const valid = isColor(input.value);
      input.setAttribute('aria-invalid', !valid);
      if (valid) this.setValue(field, input.value.trim());
    });
    // Ein geleertes Feld kehrt zum Standard zurück, Unlesbares wird verworfen.
    input.addEventListener('change', () => {
      input.removeAttribute('aria-invalid');
      if (input.value.trim() === '') {
        const overrides = { ...overridesOf(this._state) };
        delete overrides[storeKey(this._state, field.key)];
        this.setOverrides(overrides);
      }
      input.value = resolveValues(this._state)[field.key];
    });
    swatch.addEventListener('input', () => {
      input.value = swatch.value;
      input.removeAttribute('aria-invalid');
      this.setValue(field, swatch.value);
    });
    return { input, swatch };
  }

  // Der Farbwähler kennt nur #rrggbb; die Umrechnung übernimmt eine Zeichenfläche.
  hexOf(value) {
    this.probe.style.color = cssColor(value);
    this.pixel.fillStyle = getComputedStyle(this.probe).color;
    this.pixel.fillRect(0, 0, 1, 1);
    const [r, g, b] = this.pixel.getImageData(0, 0, 1, 1).data;
    return '#' + [r, g, b].map(n => n.toString(16).padStart(2, '0')).join('');
  }

  setValue(field, value) {
    this.setOverrides({ ...overridesOf(this._state), [storeKey(this._state, field.key)]: value });
  }

  syncControls() {
    // Die Felder zeigen die Eingabe (etwa „red“), nicht die daraus berechnete Farbe.
    // „Nur aktive Zahlen“ ist kein Wert des Themes, steuert aber, welche Felder passen.
    const v = { ...resolveValues(this._state), onlyActive: this._state.onlyActive };
    const focused = this.shadowRoot.activeElement;
    for (const { field, label, input, number, swatch } of this.controls.values()) {
      const value = v[field.key];
      if (field.type === 'check') input.checked = value;
      else if (field.type === 'color') {
        if (input !== focused) {
          input.value = value;
          input.removeAttribute('aria-invalid');
        }
        swatch.value = this.hexOf(value);
      } else input.value = value;
      if (number && number !== focused) number.value = value * (field.times || 1);
      label.hidden = Boolean(field.show) && !field.show(v);
    }
  }

  // Blendet leere Abschnitte aus und zählt je Reiter die geänderten Einstellungen.
  syncSections() {
    this.shadowRoot.querySelectorAll('.section').forEach(section => {
      section.hidden = [...section.querySelector('.grid').children].every(cell => cell.hidden);
    });
    const overrides = overridesOf(this._state);
    for (const tab of this.tabs) {
      const changed = tab.keys.filter(key => storeKey(this._state, key) in overrides).length;
      tab.badge.textContent = changed;
      tab.badge.hidden = !changed;
      tab.badge.title = 'Geänderte Einstellungen';
    }
  }

  // Die Suche zeigt Treffer aus allen Karten und Reitern zugleich.
  search() {
    const query = this.$('search').value.trim().toLowerCase();
    this.panel.classList.toggle('searching', Boolean(query));
    for (const card of this.panel.querySelectorAll('.card')) {
      let cardHit = false;
      card.querySelectorAll('.page').forEach((page, index) => {
        const tab = card.querySelectorAll('.tabs button')[index];
        const context = card.querySelector('.titles b').textContent + ' ' + tab.firstChild.textContent;
        for (const section of page.querySelectorAll('.section')) {
          let sectionHit = false;
          for (const cell of section.querySelector('.grid').children) {
            const text = `${context} ${section.querySelector('h4').textContent} ${cell.textContent}`.toLowerCase();
            const hit = !query || query.split(/\s+/).every(word => text.includes(word));
            cell.classList.toggle('miss', !hit);
            if (hit && !cell.hidden) sectionHit = true;
          }
          section.classList.toggle('miss', Boolean(query) && !sectionHit);
          cardHit ||= sectionHit;
        }
      });
      card.classList.toggle('miss', Boolean(query) && !cardHit);
    }
  }

  buildThemeButtons() {
    const state = this._state;
    const entries = [...Object.entries(BUILT_IN), ...Object.entries(state.themes)];
    this.$('themes').replaceChildren(...entries.map(([id, theme]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = theme.name;
      button.dataset.themeId = id;
      button.setAttribute('aria-pressed', id === state.theme);
      button.onclick = () => this.chooseTheme(id);
      return button;
    }));
  }

  // Ein Theme-Wechsel übernimmt, ob das Theme von Haus aus nur aktive Zahlen zeigt.
  chooseTheme(id, patch = {}) {
    this.confirmDelete = false;
    this.$('deleteTheme').textContent = 'Eigenes Theme löschen';
    const themes = patch.themes || this._state.themes;
    const theme = themeOf({ themes }, id);
    this.change({ ...patch, theme: id, onlyActive: Boolean(theme.onlyActive) });
  }

  saveOwnTheme() {
    const state = this._state;
    const name = this.$('themeName').value.trim();
    if (!name) { this.$('themeName').focus(); return; }
    // Gleicher Name überschreibt das vorhandene eigene Theme.
    const id = Object.keys(state.themes).find(key => state.themes[key].name === name) || 'eigen-' + Date.now();
    // Farben, die nur der Zeigerfarbe folgen, werden nicht festgeschrieben.
    const fixed = f => !f.inherit || storeKey(state, f.key) in overridesOf(state) || f.key in themeDefaults(state);
    const current = resolveValues(state);
    const values = Object.fromEntries(FIELDS.filter(fixed).map(f => [f.key, current[f.key]]));
    const themes = { ...state.themes, [id]: { name, values, colors: {}, onlyActive: state.onlyActive } };
    this.$('themeName').value = '';
    this.chooseTheme(id, { themes, values: { ...state.values, [id]: {} } });
  }

  deleteOwnTheme() {
    const state = this._state;
    if (!this.confirmDelete) {
      this.confirmDelete = true;
      this.$('deleteTheme').textContent = `„${state.themes[state.theme].name}“ wirklich löschen?`;
      return;
    }
    const themes = { ...state.themes };
    const values = { ...state.values };
    delete themes[state.theme];
    delete values[state.theme];
    this.chooseTheme('klassisch', { themes, values });
  }

  status(text) {
    this.$('fileStatus').textContent = text;
  }

  importText(text, source) {
    try {
      this.change(importData(this._state, JSON.parse(text)));
      this.status(`${source} importiert.`);
    } catch (error) {
      this.status(error instanceof SyntaxError ? 'Das ist kein gültiges JSON.' : error.message);
    }
  }

  exportFile() {
    const blob = new Blob([JSON.stringify(exportData(this._state), null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `verrueckte-uhr-${new Date().toLocaleDateString('sv-SE')}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    this.status(`Gespeichert als ${link.download} (Download-Ordner).`);
  }

  async copyText() {
    const area = this.$('exportText');
    area.value = JSON.stringify(exportData(this._state));
    area.select();
    try {
      await navigator.clipboard.writeText(area.value);
      this.status('In die Zwischenablage kopiert.');
    } catch {
      this.status('Der Text ist markiert, bitte mit Strg+C kopieren.');
    }
  }

  // ---------- Testzeit ----------
  currentTime() {
    const { speed, simBase, realBase, shifted } = this.time;
    return speed === 1 && !shifted ? new Date() : new Date(simBase + (Date.now() - realBase) * speed);
  }

  // „Echtzeit“ verwirft die Testzeit; alle anderen Stufen laufen von ihr aus weiter.
  setSpeed(speed, time = this.currentTime()) {
    this.time = { speed, simBase: time.getTime(), realBase: Date.now(), shifted: speed !== 1 };
    this.clock.speed = speed;
    this.shadowRoot.querySelectorAll('[data-speed]').forEach(b =>
      b.setAttribute('aria-pressed', Number(b.dataset.speed) === speed));
    this.updateStage();
  }

  syncSliders(date) {
    [date.getHours() % 12, date.getMinutes(), date.getSeconds()].forEach((value, i) => {
      const slider = this.$(['hourSlider', 'minuteSlider', 'secondSlider'][i]);
      slider.value = value;
      slider.nextElementSibling.textContent = i === 0 ? value || 12 : value;
    });
  }

  bind() {
    this.$('search').oninput = () => this.search();
    for (const id of ['dark', 'onlyActive', 'digital', 'legend', 'transparent', 'shuffleOnLoad']) {
      this.$(id).onchange = () => this.change({ [id]: this.$(id).checked });
    }
    // Beim Anhaken wandert die 12 sofort nach oben.
    this.$('fixTwelve').onchange = () => {
      const fixTwelve = this.$('fixTwelve').checked;
      const { slots } = this._state;
      this.change({ fixTwelve, slots: fixTwelve && slots[0] !== 0 ? swapped(slots, 0, 0) : slots });
    };
    this.$('shuffle').onclick = () => this.change({ slots: shuffledSlots(this._state.fixTwelve) });
    this.$('normal').onclick = () => this.change({ slots: normalSlots() });
    this.$('edit').onclick = () => {
      this.clock.editing = !this.clock.editing;
      this.$('edit').setAttribute('aria-pressed', this.clock.editing);
      this.shadowRoot.querySelector('.stage svg').classList.toggle('editing', this.clock.editing);
      this.updateStage();
      this.clock.render();
    };
    this.$('saveTheme').onclick = () => this.saveOwnTheme();
    this.$('deleteTheme').onclick = () => this.deleteOwnTheme();
    this.$('resetAll').onclick = () => this.setOverrides({});
    this.$('exportFile').onclick = () => this.exportFile();
    this.$('importFile').onclick = () => this.$('importInput').click();
    this.$('importInput').onchange = async () => {
      const [file] = this.$('importInput').files;
      if (file) this.importText(await file.text(), file.name);
      this.$('importInput').value = '';
    };
    this.$('copyText').onclick = () => this.copyText();
    this.$('applyText').onclick = () => this.importText(this.$('exportText').value, 'Text');
    this.shadowRoot.querySelectorAll('[data-speed]').forEach(b =>
      b.onclick = () => this.setSpeed(Number(b.dataset.speed)));
    const sliders = ['hourSlider', 'minuteSlider', 'secondSlider'].map(id => this.$(id));
    sliders.forEach(slider => slider.oninput = () => {
      const [h, m, s] = sliders.map(x => Number(x.value));
      const time = this.currentTime();
      time.setHours(h, m, s, 0);
      this.setSpeed(0, time);
    });
  }
}

// ---------- Home-Assistant-Karte ----------
// Die Kartenkonfiguration ist der Zustand der Uhr. Damit zeigen alle Geräte dasselbe.
const CARD_TYPE = 'verrueckte-uhr-card';
const STATE_KEYS = ['theme', 'themes', 'values', 'slots', 'fixTwelve', 'onlyActive', 'dark',
  'legend', 'digital', 'transparent', 'shuffleOnLoad'];

class CrazyClockCard extends HTMLElement {
  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>${CLOCK_CSS}
      [hidden] { display: none !important; }
      :host { display: block; height: 100%; }
      ha-card { display: flex; flex-direction: column; padding: min(12px, 3%); box-sizing: border-box; height: 100%; }
      ha-card > .uhr { flex: 1 1 auto; }
      ha-card.transparent { background: none; border: none; box-shadow: none; }
    </style><ha-card></ha-card>`;
    this.card = root.querySelector('ha-card');
    this.clock = createClock(this.card);
  }

  setConfig(config) {
    this.state = normalizeState(config);
    this.show();
  }

  // Zufällige Anordnung je Ansicht; sie wird nicht in der Konfiguration gespeichert
  // und bleibt beim Ändern von Einstellungen bestehen.
  arrangement() {
    const { shuffleOnLoad, fixTwelve, slots } = this.state;
    if (!shuffleOnLoad) return slots;
    if (!this.random || (fixTwelve && this.random[0] !== 0)) this.random = shuffledSlots(fixTwelve);
    return this.random;
  }

  show() {
    this.clock.update({ ...this.state, slots: this.arrangement() });
    const v = this.clock.values;
    this.card.classList.toggle('transparent', this.state.transparent);
    this.card.style.background = this.state.transparent ? '' : v.bg;
    // Ohne eigenen Hintergrund gilt die Schriftfarbe des Dashboards.
    this.card.style.color = this.state.transparent ? '' : v.ink;
    if (this.isConnected) this.clock.start();
  }

  connectedCallback() {
    if (!this.state) return;
    if (this.left) {
      // Die Ansicht wurde neu geöffnet.
      this.left = false;
      this.random = null;
      this.show();
    } else {
      this.clock.start();
    }
  }

  disconnectedCallback() {
    this.clock.stop();
    // Ein bloßes Umhängen im Layout zählt nicht als Verlassen der Ansicht.
    setTimeout(() => this.left = !this.isConnected, 0);
  }

  // Home Assistant setzt `hass` bei jeder Änderung; die Uhr braucht daraus nichts.
  set hass(_) {}

  getCardSize() {
    return 6;
  }

  getGridOptions() {
    return { columns: 12, min_columns: 3 };
  }

  static getConfigElement() {
    return document.createElement(CARD_TYPE + '-editor');
  }

  static getStubConfig() {
    return { theme: 'klassisch', slots: shuffledSlots(true) };
  }
}

// Der Karteneditor ist der vollständige Gestalter.
class CrazyClockCardEditor extends HTMLElement {
  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>
      verrueckte-uhr-designer {
        --ui-ink: var(--primary-text-color, #212121);
        --ui-muted: var(--secondary-text-color, #727272);
        --ui-surface: var(--secondary-background-color, #f0f0f0);
        --ui-border: var(--divider-color, #ccc);
        --ui-page: var(--card-background-color, #fff);
      }
    </style>`;
    this.designer = document.createElement('verrueckte-uhr-designer');
    this.designer.setAttribute('embedded', '');
    root.append(this.designer);
    this.designer.addEventListener('state-changed', event => this.save(event.detail));
  }

  setConfig(config) {
    this.config = config;
    // Home Assistant reicht jede Änderung zurück; Unverändertes wird nicht neu gezeichnet.
    const state = normalizeState(config);
    if (JSON.stringify(state) !== JSON.stringify(this.designer.state)) this.designer.state = state;
  }

  set hass(_) {}

  save(state) {
    const config = { ...this.config };
    for (const key of STATE_KEYS) config[key] = state[key];
    this.config = config;
    this.dispatchEvent(new CustomEvent('config-changed', { detail: { config }, bubbles: true, composed: true }));
  }
}

const define = (name, type) => { if (!customElements.get(name)) customElements.define(name, type); };
define('verrueckte-uhr-designer', CrazyClockDesigner);
define(CARD_TYPE, CrazyClockCard);
define(CARD_TYPE + '-editor', CrazyClockCardEditor);

window.customCards = window.customCards || [];
window.customCards.push({
  type: CARD_TYPE,
  name: 'Die verrückte Uhr',
  description: 'Analoge Uhr mit vertauschten Zahlen',
  preview: true,
});
})();
