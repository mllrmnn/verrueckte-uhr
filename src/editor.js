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
