import { fighterSvg, cuberoSvg, defaultTraits, PRESETS } from './sprite.js';
// Piezas visuales compartidas: avatares pixel, skyline, íconos y sonidos 8-bit.

const pal = [["#ff3b30","#ffd23f"],["#33d0f0","#f4f1e8"],["#7ed957","#1b5e20"],["#ff8fd0","#7a1f5c"],["#ffa62b","#5b2a00"],["#b59cff","#2e1a6e"],["#f4f1e8","#3a3a3a"],["#4fd1c5","#0f4c47"],["#ffd23f","#6b4b00"],["#ff6a13","#2a1610"],["#9ad0ff","#123a5c"]];
function hash(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>>0; }

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Un tema puede traer su propio dibujo de los avatares: { cara(t, m), busto(t, m) } o null. Si además trae RASGOS (qué se elige
// y rasgos(m)), el editor usa esos. La foto de cada uno va siempre primero.
let dibujo = null;
export const dibujoPropio = () => dibujo?.RASGOS ? dibujo : null;
export const colorDe = m => m && dibujo?.color?.(m); // el color de equipo, si el tema tiene
export const estiloDe = m => (m && dibujo?.estilo?.(m)) || undefined; // variables CSS propias de cada cubero (el marco de su color, en Magic)
export const SIN_DIBUJO = { cara: () => '', busto: () => '' }; // mientras se baja: mejor vacío que un avatar de otro tema
export const setDibujo = d => { dibujo = d; };

// Avatar: imagen subida si hay; si no, el cubero pixel armado (o uno por defecto según el apodo).
export function avatarHtml(m) {
  if (!m) return (dibujo?.cara || fighterSvg)(defaultTraits('?'), null);
  if (m.avatar_url) return `<img src="${esc(m.avatar_url)}" alt="" style="width:100%;height:100%;object-fit:cover;display:block">`;
  return (dibujo?.cara || fighterSvg)(traitsOf(m), m);
}
export const traitsOf = m => ({ ...defaultTraits(m?.nick || '?'), ...(PRESETS[m?.nick] || {}), ...(m?.avatar || {}) });
// Cubero de cuerpo entero para los paneles de selección.
export function cuberoHtml(m) {
  if (m?.avatar_url) return `<img class="plimg" src="${esc(m.avatar_url)}" alt="">`;
  return dibujo ? dibujo.busto(traitsOf(m), m) : cuberoSvg(traitsOf(m));
}

export function skySvg(light) {
  let b = '';
  const bands = light ? ['#5ec8f2', '#7fd4f5', '#a6e0f7', '#ffe2a3', '#ffc46b'] : ['#2b1840', '#47205a', '#7a2d5c', '#b8414f', '#f08a3c'];
  const bld = light ? '#3b2a4d' : '#120c1c';
  bands.forEach((c, i) => b += `<rect y="${i * 12}" width="160" height="12" fill="${c}"/>`);
  let x = 0, k = 7;
  while (x < 160) {
    k = (k * 73 + 19) % 97; const w = 10 + k % 14, h = 18 + k % 26;
    b += `<rect x="${x}" y="${60 - h}" width="${w}" height="${h}" fill="${bld}"/>`;
    for (let yy = 60 - h + 3; yy < 58; yy += 5) for (let xx = x + 2; xx < x + w - 2; xx += 4) if ((xx * 7 + yy * 3) % 5 < 2) b += `<rect x="${xx}" y="${yy}" width="2" height="2" fill="#ffd23f"/>`;
    x += w + 1;
  }
  b += `<rect x="128" y="6" width="10" height="10" fill="#ffe9a8"/><rect x="0" y="58" width="160" height="2" fill="#000"/>`;
  // Cielo extra arriba: si la barra es alta, la ciudad no se agranda (sigue al ancho) y arriba hay cielo con estrellas.
  let top = `<rect y="-60" width="160" height="61" fill="${bands[0]}"/>`;
  if (!light) for (let i = 0, k = 11; i < 18; i++) { k = (k * 37 + 23) % 101; top += `<rect x="${(k * 13) % 158}" y="${-58 + (k * 7) % 62}" width="1" height="1" fill="#fff6e0" opacity=".7"/>`; }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -60 160 120" preserveAspectRatio="xMidYMax slice" shape-rendering="crispEdges" aria-hidden="true">${top}${b}</svg>`;
}

export const crownSvg = `<svg viewBox="0 0 16 10" shape-rendering="crispEdges" aria-hidden="true"><path d="M0 2h2v2h2V0h2v4h4V0h2v4h2V2h2v8H0z" fill="var(--a2)"/><path d="M0 8h16v2H0z" fill="var(--a1)"/><rect x="3" y="6" width="2" height="1" fill="#fff"/><rect x="11" y="6" width="2" height="1" fill="#fff"/><rect x="7" y="6" width="2" height="1" fill="var(--a3)"/></svg>`;
export const trophySvg = `<svg width="40" height="40" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><rect x="4" y="2" width="8" height="6" fill="var(--a2)"/><rect x="2" y="3" width="2" height="3" fill="var(--a2)"/><rect x="12" y="3" width="2" height="3" fill="var(--a2)"/><rect x="7" y="8" width="2" height="3" fill="var(--a2)"/><rect x="5" y="11" width="6" height="2" fill="var(--a1)"/><rect x="5" y="3" width="2" height="2" fill="#fff" opacity=".6"/></svg>`;

export const icons = {
  home: "M3 10 12 3l9 7v10h-6v-6H9v6H3z",
  sword: "M14 3h7v7l-9 9 2 2-2 2-3-3-3 3-2-2 3-3-3-3 2-2 2 2z",
  cards: "M7 3h9a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm4 4-3 4 3 4 3-4zM19 6l2 .5a2 2 0 0 1 1.4 2.4l-3 11.6a2 2 0 0 1-2.4 1.4l-6-1.5h6a3 3 0 0 0 3-3z",
  cube: "M12 2 3 7v10l9 5 9-5V7zm0 2.3L18.7 8 12 11.7 5.3 8zM5 9.7l6 3.4v6.6l-6-3.4zm8 10v-6.6l6-3.4v6.6z",
  cup: "M6 3h12v3h3v3a4 4 0 0 1-4 4 6 6 0 0 1-4 3v3h4v2H7v-2h4v-3a6 6 0 0 1-4-3 4 4 0 0 1-4-4V6h3zm-1 5v1a2 2 0 0 0 2 2V8zm14 0h-2v3a2 2 0 0 0 2-2z",
  people: "M8 11a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm8 0a3 3 0 1 1 0-6 3 3 0 0 1 0 6zM1 20c0-4 3-7 7-7s7 3 7 7zm15 0c0-2-.6-3.8-1.7-5.2A6 6 0 0 1 23 20z",
  cal: "M7 2h2v2h6V2h2v2h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2zM5 9v11h14V9zm2 2h4v4H7z",
  // Los de organizar (ver Botonera).
  fecha: "M7 2h2v2h6V2h2v2h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2zM5 9v11h14V9zm6 2h2v2.5h2.5v2H13V18h-2v-2.5H8.5v-2H11z",
  sumar: "M9 11a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm-8 9c0-4 3.5-7 8-7s8 3 8 7zM18 4h2v3h3v2h-3v3h-2V9h-3V7h3z",
  nombre: "M3 17.2V21h3.8L17.9 9.9l-3.8-3.8zM20.7 7a1 1 0 0 0 0-1.4l-2.3-2.3a1 1 0 0 0-1.4 0l-1.8 1.8L19 8.9z",
  carpa: "M10.6 3h2.8l-.5 1.6L22.5 20H15l-3-6.5L9 20H1.5l9.6-15.4z",
  registro: "M5 2h14a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1zm3 4v2h8V6zm0 5v2h8v-2zm0 5v2h5v-2z",
  foto: "M9 4h6l1.6 2.5H20a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.5a2 2 0 0 1 2-2h3.4zM12 8.5a4.7 4.7 0 1 0 0 9.4 4.7 4.7 0 0 0 0-9.4zm0 2.2a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z",
  pin: "M12 2a7 7 0 0 1 7 7c0 5-7 13-7 13S5 14 5 9a7 7 0 0 1 7-7zm0 4.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z",
  listo: "M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm4.6 5.6L10.5 14l-3-3-1.6 1.6 4.6 4.7 7.7-8z",
  gear: "M10.3 2h3.4l.5 2.6 1.6.7 2.2-1.5 2.4 2.4-1.5 2.2.7 1.6 2.4.5v3.4l-2.6.5-.7 1.6 1.5 2.2-2.4 2.4-2.2-1.5-1.6.7-.5 2.6h-3.4l-.5-2.6-1.6-.7-2.2 1.5-2.4-2.4 1.5-2.2-.7-1.6L2 13.7v-3.4l2.6-.5.7-1.6-1.5-2.2 2.4-2.4 2.2 1.5 1.6-.7zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z",
  money: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 4v1.1c1.6.3 2.8 1.3 3 2.9h-2c-.2-.7-.9-1.1-2-1.1-1.2 0-2 .5-2 1.2 0 .8.8 1.1 2.3 1.4 2.3.5 3.8 1.2 3.8 3.2 0 1.6-1.3 2.7-3.1 3V19h-2v-1.3c-1.8-.3-3.1-1.4-3.3-3.1h2c.2.8 1 1.3 2.3 1.3s2.1-.5 2.1-1.3c0-.8-.7-1.1-2.4-1.5C9.6 12.6 8 12 8 10.1c0-1.5 1.2-2.6 3-2.9V6z",
  grill: "M3 9h18a9 9 0 0 1-18 0zm4 9.5-2 3.5h2l1.6-2.8M17 18.5l2 3.5h-2l-1.6-2.8M8 2c1 1.2 1 2.3 0 3.5S7 7.8 8 9h-1.5C5.5 7.8 5.5 6.7 6.5 5.5S7.5 3.2 6.5 2zm5 0c1 1.2 1 2.3 0 3.5s-1 2.3 0 3.5h-1.5c-1-1.2-1-2.3 0-3.5s1-2.3 0-3.5zm5 0c1 1.2 1 2.3 0 3.5s-1 2.3 0 3.5h-1.5c-1-1.2-1-2.3 0-3.5s1-2.3 0-3.5z",
};

// ---------- Sonido ----------
let ac = null;
export const sound = {
  get on() { try { return localStorage.getItem('cubo-snd') === '1'; } catch { return false; } },
  set on(v) { try { localStorage.setItem('cubo-snd', v ? '1' : '0'); } catch {} },
};
function tone(f, d, at, type, vol, slide) {
  const o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime + at;
  o.type = type || 'square'; o.frequency.setValueAtTime(f, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t0 + d);
  g.gain.setValueAtTime(vol || .06, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + d);
  o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + d + .02);
}
function noise(d, at, vol) {
  const n = ac.sampleRate * d, b = ac.createBuffer(1, n, ac.sampleRate), x = b.getChannelData(0);
  for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = vol || .12;
  s.connect(g).connect(ac.destination); s.start(ac.currentTime + at);
}
const sfx = {
  coin() { tone(988, .07, 0); tone(1319, .35, .07); },
  full() { [523, 659, 784, 1047].forEach((f, i) => tone(f, .12, .45 + i * .09)); tone(1319, .4, .85); },
  vs() { tone(196, .25, 0, 'sawtooth', .05, 98); tone(1200, .2, .35, 'square', .04, 300); noise(.35, .55, .18); tone(82, .5, .55, 'square', .07, 41); noise(.2, 1.3, .12); tone(880, .1, 1.3); tone(1175, .25, 1.4); },
  win() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, .14, i * .13)); tone(1568, .7, .95); tone(392, .9, .95, 'triangle', .08); },
  up() { tone(880, .05, 0); }, down() { tone(330, .06, 0); },
  tick() { tone(1400 + Math.random() * 600, .02, 0, 'square', .03); },
  ding() { tone(1047, .08, 0); tone(1568, .3, .08); },
  cubilete() { for (let i = 0; i < 7; i++) { noise(.035, i * .07 + Math.random() * .02, .1); tone(2200 + Math.random() * 900, .015, i * .07 + .01, 'square', .025); } },
  ko() { tone(392, .15, 0, 'square', .06, 98); noise(.4, .12, .15); },
};
// Sonidos del tema: un link a un audio, una lista de tonos, o 'nada'.
let delTema = null;
export const setSonidosTema = m => { delTema = m && Object.keys(m).length ? m : null; };
export function play(k) {
  if (!sound.on) return;
  const t = delTema?.[k];
  if (t === 'nada') return;
  if (typeof t === 'string') { try { new Audio(t).play().catch(() => {}); } catch {} return; }
  try { ac = ac || new AudioContext(); ac.resume();
    if (Array.isArray(t)) t.forEach(x => x.ruido ? noise(x.d, x.en, x.vol) : tone(x.f, x.d, x.en, x.tipo, x.vol, x.hasta)); else sfx[k]?.(); } catch {}
}
