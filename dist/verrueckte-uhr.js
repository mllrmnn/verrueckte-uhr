// Die verrückte Uhr – Karte für Home Assistant. Erzeugt aus src/ mit build.py.
(() => {
'use strict';

const CENTER = 200;
const HAND_NAMES = ['hour', 'minute', 'second'];
const color = name => `var(--${name})`;

// ---------- Einstellungen ----------
// Jede Einstellung gibt es in jedem Theme; ein Theme ist nur ein Satz von Standardwerten.
const range = (key, label, min, max, extra = {}) => ({ key, label, type: 'range', min, max, ...extra });
const colorField = (key, label, extra = {}) => ({ key, label, type: 'color', ...extra });
const select = (key, label, options, extra = {}) => ({ key, label, type: 'select', options, ...extra });
const check = (key, label, extra = {}) => ({ key, label, type: 'check', ...extra });

const isDots = v => !['disc', 'ring'].includes(v.markStyle);
const behindNumber = v => v.markStyle === 'disc' && Math.abs(v.markOffset) < v.markSize;
const onCircle = v => v.markStyle === 'innen' || v.markStyle === 'aussen';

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
    colorField(k('glowColor'), 'Farbe Leuchten', { inherit: k('color'), show: v => v[k('glow')] > 0 }),
    check(k('smooth'), 'Gleiten'),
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
    range(k('radius'), 'Spur-Durchmesser', 40, 150, { show: hasTrail, times: 2 }),
    range(k('trailWidth'), 'Spur-Stärke', 0.5, 16, { step: 0.5, show: hasTrail }),
    range(k('spacing'), 'Punktabstand (Grad)', 4, 30, { show: v => v[k('trail')] === 'dots' }),
    range(k('trailRound'), 'Spur-Abrundung', 0, 100, { show: hasTrail }),
    range(k('trimStart'), 'Anfang kürzen (Grad)', 0, 60, { show: hasTrail }),
    range(k('trimEnd'), 'Ende kürzen (Grad)', 0, 60, { show: hasTrail }),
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
      ['bogen', 'nebeneinander im Bogen'], ['radial', 'hintereinander radial'], ['ringe', 'radial, fester Ring je Zeiger'],
    ], { show: onCircle }),
    range('dotGap', 'Abstand zur Zahl', 0, 60, { show: isDots }),
    range('dotSize', 'Punktgröße', 1, 10, { step: 0.5, show: isDots }),
    range('dotSpace', 'Abstand der Punkte', 0, 20, { step: 0.5, show: isDots }),
  ] },
  { title: 'Zifferblatt', fields: [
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
    trail: 'arc', radius: 100, trailWidth: 6, spacing: 8, trimStart: 0, trimEnd: 0, glow: 0, ...values };
  return Object.fromEntries(Object.entries(full).map(([key, value]) => [name + '.' + key, value]));
}

const BASE = {
  doneOpacity: 100, aheadOpacity: 22, numberRadius: 160, font: 'system-ui, sans-serif', fontSize: 24,
  fontWeight: '700', markStyle: 'disc', markSize: 21, markWidth: 4, dotRow: 'bogen', dotGap: 15, dotSize: 4,
  rimWidth: 0, ticks: '0', tickStyle: 'line', tickWidth: 4, tickLength: 10, hubSize: 6,
  'hour.smooth': true, 'minute.smooth': true, 'second.smooth': false,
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
    legend: false, digital: false, transparent: false })) {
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
    if (storeKey(state, key) in overrides) v[key] = overrides[storeKey(state, key)];
  }
  for (const { key, inherit } of FIELDS) {
    if (inherit && !v[key]) v[key] = v[inherit];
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
  const { theme, themes, values, slots, fixTwelve, onlyActive, dark } = state;
  return { format: FILE_FORMAT, version: 1, theme, themes, values, slots, fixTwelve, onlyActive, dark };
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
    fixTwelve: pick('fixTwelve'), onlyActive: pick('onlyActive'), dark: pick('dark'),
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

const CLOCK_CSS = `
  .uhr { display: flex; flex-direction: column; align-items: center; gap: 8px; width: 100%; }
  .uhr svg { width: 100%; height: auto; display: block; }
  .uhr svg.editing { touch-action: none; }
  .uhr svg.editing #numbers > g { cursor: grab; }
  .uhr svg.editing .hit { stroke: var(--muted); stroke-dasharray: 4 4; }
  .uhr .legend span { display: inline-flex; align-items: center; gap: 6px; margin: 0 8px; }
  .uhr .legend i { width: 12px; height: 12px; border-radius: 50%; }
  .uhr .digital { font-size: 1.4rem; font-variant-numeric: tabular-nums; }
`;

// Zeichnet eine Uhr in `container`. Die Uhr speichert nichts; sie zeigt den übergebenen Zustand.
function createClock(container) {
  const root = document.createElement('div');
  root.className = 'uhr';
  root.innerHTML = `
    <svg id="clock" viewBox="0 0 400 400" role="img" aria-label="Analoge Uhr mit vertauschten Zahlen">
      <g id="face"></g><g id="trails"></g><g id="hands"></g><g id="hub"></g><g id="numbers"></g>
    </svg>
    <div class="legend">
      <span><i style="background:var(--hour)"></i>Stunde</span>
      <span><i style="background:var(--minute)"></i>Minute</span>
      <span><i style="background:var(--second)"></i>Sekunde</span>
    </div>
    <div class="digital"></div>`;
  container.append(root);
  const $ = id => root.querySelector('#' + id);
  const digital = root.querySelector('.digital');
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

  function handsAt(date) {
    const s = date.getSeconds() + date.getMilliseconds() / 1000;
    const m = date.getMinutes();
    const h = date.getHours() % 12;
    // Ein Zeiger ohne „Gleiten“ springt erst zur vollen Sekunde, Minute bzw. Stunde weiter.
    const second = v['second.smooth'] ? s : Math.floor(s);
    const minute = v['minute.smooth'] ? m + s / 60 : m;
    const hour = v['hour.smooth'] ? h + (m + s / 60) / 60 : h;
    return {
      hour:   segment(Math.floor(hour), hour % 1),
      minute: segment(Math.floor(minute / 5), (minute / 5) % 1),
      second: segment(Math.floor(second / 5), (second / 5) % 1),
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
    const radius = get('radius'), width = get('trailWidth'), glow = get('glow') / 100;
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
          const [from, to] = h ? trimmed(h.sweep, get('trimStart'), get('trimEnd')) : [0, 0];
          const steps = h ? Math.max(1, Math.round((to - from) / get('spacing'))) : 0;
          dots = [...Array(h ? steps + 1 : 0).keys()].map(i => {
            const offset = from + (to - from) * i / steps;
            const group = el('g', {}, g);
            if (glow) disc(group, h.start + offset, radius, width, round, get('glowColor')).setAttribute('opacity', glow * .7);
            const node = disc(group, h.start + offset, radius, width / 2, round, get('trailColor'));
            return { offset, group, node };
          });
        }
        dots.forEach(dot => {
          const passed = dot.offset <= h.sweep * h.progress;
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
      const r = v.dotSize, step = 2 * r + v.dotSpace;
      const edge = v.ticks === '0' ? 188 : 178;
      colors.forEach((fill, i) => {
        const shift = (i - (colors.length - 1) / 2) * step;
        if (v.markStyle === 'unten') {
          const cy = Math.min(y + r + v.dotGap, CENTER + edge - r);
          square(marks, x + shift, cy, r, v.markRound, { fill });
          return;
        }
        // Der Abstand zählt bis zum Punktrand; am Zifferblattrand weicht der Punktkreis nach innen aus.
        const offset = r + v.dotGap;
        const inward = v.markStyle === 'innen';
        const fixed = v.dotRow === 'ringe';
        const stacked = fixed || v.dotRow === 'radial';
        // Feste Ringe: Stunde innen, Minute in der Mitte, Sekunde außen, auch wenn Nachbarn fehlen.
        const slot = fixed ? HAND_NAMES.indexOf(names[i]) : i;
        const depth = stacked ? ((fixed ? HAND_NAMES.length : colors.length) - 1) * step : 0;
        const first = inward
          ? v.numberRadius - offset : Math.min(v.numberRadius + offset, edge - r - depth);
        const radius = !stacked ? first
          : fixed ? (inward ? first - depth : first) + slot * step
          : first + (inward ? -1 : 1) * slot * step;
        disc(marks, angle + (stacked ? 0 : shift / radius * 180 / Math.PI), radius, r, v.markRound, fill);
      });
    },
  };

  function paintMark(node, names, n) {
    const colors = names.map(name => v[name + '.markColor']);
    node.marks.replaceChildren();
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
      const visible = all || node.marks.childElementCount > 0 || (n === 0 && state.fixTwelve);
      node.group.setAttribute('visibility', visible ? 'visible' : 'hidden');
    });
  }

  api.update = next => {
    state = next;
    v = resolveValues(state);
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
    root.querySelector('.legend').hidden = !state.legend;
    digital.hidden = !state.digital;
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
    if (state.digital) digital.textContent = now.toLocaleTimeString('de-DE');
    api.onRender(now);
  };

  api.stop = () => {
    running = false;
    clearTimeout(timer);
    cancelAnimationFrame(frame);
  };

  // Die gleitende Sekunde braucht jedes Bild, die gleitende Minute wenige Takte je Sekunde,
  // sonst reicht ein Takt je Sekunde. Das schont Wandtablets.
  api.start = () => {
    api.stop();
    running = true;
    const tick = () => {
      api.render();
      if (!running) return;
      if (v && (v['second.smooth'] || api.speed > 1)) frame = requestAnimationFrame(tick);
      else if (v && v['minute.smooth']) timer = setTimeout(tick, 200 - Date.now() % 200 + 5);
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
const DESIGNER_CSS = `
  :host { display: block; container-type: inline-size; color: var(--ui-ink); font-family: system-ui, sans-serif; }
  [hidden] { display: none !important; }
  /* Die eigenständige Seite zeigt keine Optionen, die nur die Karte betreffen. */
  :host([standalone]) .card-only { display: none; }
  .wrap { display: flex; flex-direction: column; align-items: center; gap: 24px; }
  .stage {
    position: sticky; top: 0; z-index: 1; background: var(--ui-page); padding: 4px 0 8px;
    display: flex; flex-direction: column; align-items: center; width: min(100%, 560px);
  }
  .stage .uhr svg { width: min(100%, 45vh); }
  .panel { display: flex; flex-direction: column; gap: 12px; width: min(100%, 460px); }
  /* Breit: Einstellungen neben der Uhr, die Uhr bleibt beim Scrollen stehen. */
  @container (min-width: 820px) {
    .wrap { flex-direction: row; align-items: flex-start; justify-content: center; }
    .stage { top: 16px; flex: 1 1 0; min-width: 0; max-width: 760px; width: auto; }
    .stage .uhr svg { width: min(100%, 82vh); }
    .panel { flex: 0 0 420px; }
  }
  .row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; align-items: center; }
  .row label { display: inline-flex; align-items: center; gap: 6px; cursor: pointer; }
  button, select, input[type="text"], textarea {
    font: inherit; padding: 6px 12px; border-radius: 8px;
    border: 1px solid var(--ui-border); background: var(--ui-bg); color: var(--ui-ink);
  }
  textarea { width: 100%; box-sizing: border-box; min-height: 90px; font: 12px Consolas, monospace; }
  button { cursor: pointer; }
  button[aria-pressed="true"] { background: var(--ui-ink); color: var(--ui-bg); border-color: var(--ui-ink); }
  details { border: 1px solid var(--ui-border); border-radius: 8px; padding: 8px 12px; }
  summary { cursor: pointer; font-weight: 600; }
  details[open] summary { margin-bottom: 8px; }
  details button { margin-top: 8px; font-size: .85rem; }
  .fields { display: grid; grid-template-columns: 12em minmax(0, 1fr) 3.5ch; gap: 6px 10px; align-items: center; }
  .fields label { display: contents; }
  .fields select { padding: 4px; min-width: 0; }
  .fields input[type="range"] { min-width: 0; }
  .fields input[type="checkbox"] { justify-self: start; }
  .fields input[type="color"] { width: 48px; height: 28px; padding: 0; border: 0; background: none; cursor: pointer; }
  .fields output { text-align: right; font-variant-numeric: tabular-nums; }
  @container (max-width: 420px) { .fields { grid-template-columns: 8em minmax(0, 1fr) 3.5ch; } }
`;

const DESIGNER_HTML = `
  <div class="wrap">
    <div class="stage"></div>
    <div class="panel">
      <div class="row" id="themes" aria-label="Theme"></div>
      <div class="row">
        <label id="darkLabel"><input type="checkbox" id="dark"> Dunkel</label>
        <button type="button" id="deleteTheme">Eigenes Theme löschen</button>
      </div>
      <div class="row">
        <button type="button" id="shuffle">Neu mischen</button>
        <button type="button" id="normal">Normale Uhr</button>
        <button type="button" id="edit" aria-pressed="false">Zahlen anordnen</button>
      </div>
      <div class="row">
        <label><input type="checkbox" id="fixTwelve"> 12 fest oben</label>
        <label><input type="checkbox" id="onlyActive"> Nur aktive Zahlen</label>
      </div>
      <div class="row">
        <label><input type="checkbox" id="digital"> Digitalzeit</label>
        <label class="card-only"><input type="checkbox" id="legend"> Legende</label>
        <label class="card-only"><input type="checkbox" id="transparent"> Transparenter Hintergrund</label>
      </div>
      <div id="settings"></div>
      <div class="row">
        <input type="text" id="themeName" placeholder="Name für eigenes Theme" maxlength="30" aria-label="Name für eigenes Theme">
        <button type="button" id="saveTheme">Als eigenes Theme speichern</button>
      </div>
      <div class="row">
        <button type="button" id="resetAll">Theme zurücksetzen</button>
      </div>
      <details>
        <summary>Export und Import</summary>
        <div class="row">
          <button type="button" id="exportFile">Als Datei speichern</button>
          <button type="button" id="importFile">Datei laden</button>
          <input type="file" id="importInput" accept=".json,application/json" hidden>
        </div>
        <p><textarea id="exportText" aria-label="Export als Text" placeholder="Zum Übertragen: Text erzeugen und kopieren, oder einen Export hier einfügen."></textarea></p>
        <div class="row">
          <button type="button" id="copyText">Text erzeugen und kopieren</button>
          <button type="button" id="applyText">Text übernehmen</button>
        </div>
      </details>
      <div class="row" id="fileStatus" aria-live="polite"></div>
      <div class="fields" aria-label="Testzeit einstellen">
        <label><span>Stunde</span><input type="range" id="hourSlider" min="0" max="11"><output></output></label>
        <label><span>Minute</span><input type="range" id="minuteSlider" min="0" max="59"><output></output></label>
        <label><span>Sekunde</span><input type="range" id="secondSlider" min="0" max="59"><output></output></label>
      </div>
      <div class="row" aria-label="Testmodus">
        <button type="button" data-speed="1" aria-pressed="true">Echtzeit</button>
        <button type="button" data-speed="0" aria-pressed="false">Pause</button>
        <button type="button" data-speed="60" aria-pressed="false">60×</button>
        <button type="button" data-speed="600" aria-pressed="false">600×</button>
      </div>
    </div>
  </div>`;

class CrazyClockDesigner extends HTMLElement {
  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>${CLOCK_CSS}${DESIGNER_CSS}</style>${DESIGNER_HTML}`;
    this.$ = id => root.getElementById(id);
    this.controls = new Map();
    this.confirmDelete = false;
    this.time = { speed: 1, simBase: 0, realBase: 0, shifted: false };
    this.clock = createClock(root.querySelector('.stage'));
    this.clock.now = () => this.currentTime();
    this.clock.onRender = now => this.syncSliders(now);
    this.clock.onSlots = slots => this.change({ slots });
    this.buildControls();
    this.bind();
  }

  connectedCallback() {
    if (this._state) this.clock.start();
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
    if (this.isConnected) this.clock.start();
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
    this.syncControls();
    this.buildThemeButtons();
    for (const id of ['dark', 'fixTwelve', 'onlyActive', 'digital', 'legend', 'transparent']) this.$(id).checked = state[id];
    this.$('darkLabel').hidden = !themeOf(state, state.theme).darkColors;
    this.$('deleteTheme').hidden = !state.themes[state.theme];
  }

  buildControls() {
    for (const group of GROUPS) {
      const details = document.createElement('details');
      details.innerHTML = '<summary></summary><div class="fields"></div><button type="button">Gruppe zurücksetzen</button>';
      details.querySelector('summary').textContent = group.title;
      for (const field of group.fields) {
        const label = document.createElement('label');
        const caption = document.createElement('span');
        caption.textContent = field.label;
        const input = document.createElement(field.type === 'select' ? 'select' : 'input');
        const output = document.createElement('output');
        input.id = 'set-' + field.key;
        if (field.type === 'select') {
          for (const [value, text] of field.options) input.add(new Option(text, value));
        } else {
          input.type = field.type === 'check' ? 'checkbox' : field.type;
        }
        if (field.type === 'range') {
          Object.assign(input, { min: field.min, max: field.max, step: field.step || 1 });
        }
        input.addEventListener('input', () => {
          const value = field.type === 'range' ? Number(input.value)
            : field.type === 'check' ? input.checked : input.value;
          this.setOverrides({ ...overridesOf(this._state), [storeKey(this._state, field.key)]: value });
        });
        label.append(caption, input, output);
        details.querySelector('.fields').append(label);
        this.controls.set(field.key, { field, label, input, output });
      }
      details.querySelector('button').onclick = () => {
        const overrides = { ...overridesOf(this._state) };
        for (const { key } of group.fields) delete overrides[storeKey(this._state, key)];
        this.setOverrides(overrides);
      };
      this.$('settings').append(details);
    }
  }

  syncControls() {
    const v = this.clock.values;
    for (const { field, label, input, output } of this.controls.values()) {
      const value = v[field.key];
      if (field.type === 'check') input.checked = value;
      else input.value = value;
      output.textContent = field.type === 'range' ? value * (field.times || 1) : '';
      const hidden = Boolean(field.show) && !field.show(v);
      for (const child of label.children) child.hidden = hidden;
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
    const values = Object.fromEntries(FIELDS.filter(fixed).map(f => [f.key, this.clock.values[f.key]]));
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
    this.clock.start();
  }

  syncSliders(date) {
    [date.getHours() % 12, date.getMinutes(), date.getSeconds()].forEach((value, i) => {
      const slider = this.$(['hourSlider', 'minuteSlider', 'secondSlider'][i]);
      slider.value = value;
      slider.nextElementSibling.textContent = i === 0 ? value || 12 : value;
    });
  }

  bind() {
    for (const id of ['dark', 'onlyActive', 'digital', 'legend', 'transparent']) {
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
  'legend', 'digital', 'transparent'];

class CrazyClockCard extends HTMLElement {
  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>${CLOCK_CSS}
      [hidden] { display: none !important; }
      ha-card { display: block; padding: 12px; box-sizing: border-box; height: 100%; }
      ha-card.transparent { background: none; border: none; box-shadow: none; }
    </style><ha-card></ha-card>`;
    this.card = root.querySelector('ha-card');
    this.clock = createClock(this.card);
  }

  setConfig(config) {
    this.state = normalizeState(config);
    this.clock.update(this.state);
    const v = this.clock.values;
    this.card.classList.toggle('transparent', this.state.transparent);
    this.card.style.background = this.state.transparent ? '' : v.bg;
    // Ohne eigenen Hintergrund gilt die Schriftfarbe des Dashboards.
    this.card.style.color = this.state.transparent ? '' : v.ink;
    if (this.isConnected) this.clock.start();
  }

  connectedCallback() {
    if (this.state) this.clock.start();
  }

  disconnectedCallback() {
    this.clock.stop();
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
        --ui-bg: var(--card-background-color, #fff);
        --ui-border: var(--divider-color, #ccc);
        --ui-page: var(--mdc-theme-surface, var(--card-background-color, #fff));
      }
    </style>`;
    this.designer = document.createElement('verrueckte-uhr-designer');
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
