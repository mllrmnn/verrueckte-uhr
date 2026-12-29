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
