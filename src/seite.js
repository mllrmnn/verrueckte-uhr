// ---------- HTML-Seite ----------
// Speichert den Zustand im localStorage des Browsers.
customElements.define('verrueckte-uhr-designer', CrazyClockDesigner);

const PREFIX = 'verrueckte-uhr.';
function read(key, fallback = null) {
  try { return JSON.parse(localStorage.getItem(PREFIX + key)) ?? fallback; } catch { return fallback; }
}
function write(key, value) {
  try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch {}
}
function remove(key) {
  try { localStorage.removeItem(PREFIX + key); } catch {}
}

function loadState() {
  const themes = read('eigene-themes', {});
  const values = {};
  for (const id of [...Object.keys(BUILT_IN), ...Object.keys(themes)]) {
    values[id] = read('werte.' + id) ?? migrate(id, read('darstellung.' + id));
  }
  // Das Theme wurde früher als reiner Text gespeichert.
  let theme = read('theme');
  if (!theme) {
    try { theme = localStorage.getItem(PREFIX + 'theme'); } catch {}
  }
  const fixTwelve = read('fixTwelve') ?? true;
  const saved = read('anordnung');
  const shuffleOnLoad = read('shuffleOnLoad') ?? false;
  return normalizeState({
    theme, themes, values, fixTwelve, shuffleOnLoad,
    slots: validSlots(saved) && !shuffleOnLoad ? saved : shuffledSlots(fixTwelve),
    onlyActive: read('onlyActive'), dark: read('dark'), digital: read('digital'), legend: read('legend') ?? true,
  });
}

let storedThemes = Object.keys(read('eigene-themes', {}));
function saveState(state) {
  for (const id of storedThemes) {
    if (!state.themes[id]) remove('werte.' + id);
  }
  storedThemes = Object.keys(state.themes);
  write('eigene-themes', state.themes);
  for (const id of [...Object.keys(BUILT_IN), ...storedThemes]) write('werte.' + id, state.values[id] || {});
  write('anordnung', state.slots);
  for (const key of ['theme', 'fixTwelve', 'onlyActive', 'dark', 'digital', 'legend', 'shuffleOnLoad']) write(key, state[key]);
}

const designer = document.querySelector('verrueckte-uhr-designer');

designer.addEventListener('state-changed', event => saveState(event.detail));
designer.state = loadState();
saveState(designer.state);
