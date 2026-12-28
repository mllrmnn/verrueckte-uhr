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
