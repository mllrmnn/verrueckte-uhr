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
