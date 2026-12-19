// Cuberos pixel (busto 24×24 y cuerpo entero 32×44) con contorno negro grueso, al estilo de los arcades de pelea de fines de los 80.
// Diseño propio: cara, pelo, barba, anteojos, vincha y ropa se combinan por rasgos.

export const SKIN = ['#f6d2b0', '#e8b48c', '#c98e62', '#8d5a3b'];
export const HAIR_C = ['#17110d', '#3b2416', '#6b4226', '#d9a441', '#b5482a', '#9a9a9a'];
export const COLORS = ['#e0322b', '#ff8a1e', '#ffd23f', '#3fa34d', '#21a1d8', '#2a4d9b', '#7b3fb5', '#ff5fae', '#f4f1e8', '#8a8f96', '#2b2b2b', '#6b4a2b'];
export const BGS = ['#ff9a3c', '#d9822b', '#2e7d32', '#21a1d8', '#7fc8f0', '#7b3fb5', '#e0322b', '#ffd23f', '#4fd1c5', '#ff5fae', '#5c6b7a', '#2b1840'];

export const PROPS = ['espada', 'd20', 'rayo', 'bastón', 'mazo'];

export const TRAITS = {
  hair: { label: 'Pelo', opts: ['corto', 'revuelto', 'largo', 'pelado', 'gorra', 'gorra atrás', 'cresta'] },
  hc: { label: 'Color de pelo', colors: HAIR_C },
  skin: { label: 'Piel', colors: SKIN },
  beard: { label: 'Barba', opts: ['nada', 'de 3 días', 'tupida', 'candado', 'bigote'] },
  eyes: { label: 'Anteojos', opts: ['nada', 'anteojos', 'lentes negros', 'lentes en la cabeza'] },
  band: { label: 'Vincha', opts: ['nada', ...COLORS.map((_, i) => 'c' + i)], colors: [null, ...COLORS] },
  shirt: { label: 'Ropa', opts: ['remera', 'rayada', 'traje', 'buzo', 'floreada', 'campera'] },
  sc: { label: 'Color de ropa', colors: COLORS },
  cap: { label: 'Color de gorra', colors: COLORS },
  prop: { label: 'En la mano', opts: ['espada', 'd20', 'rayo', 'bastón', 'mazo'] },
  bg: { label: 'Fondo', colors: BGS },
};

function hash(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }

// Rasgos por defecto a partir del apodo, para quien todavía no armó el suyo.
export function defaultTraits(nick) {
  let x = hash(nick || '?');
  const pick = n => { x = Math.imul(x ^ (x >>> 15), 2246822519) >>> 0; return x % n; };
  return { hair: pick(7), hc: pick(4), skin: pick(3), beard: pick(5), eyes: [0, 0, 1, 2, 0][pick(5)], band: [0, 0, 1 + pick(12)][pick(3)],
    shirt: pick(6), sc: pick(12), cap: pick(12), bg: pick(12), prop: pick(5) };
}

const shade = (hex, f) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f))).toString(16).padStart(2, '0')).join('');

const mix = (a, b, f) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - f) + parseInt(b.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join('');

function headGrid(t, bust) {
  const N = 24, g = Array.from({ length: N }, () => Array(N).fill(null));
  const set = (x, y, c) => { if (x >= 0 && x < N && y >= 0 && y < N) g[y][x] = c; };
  const skin = SKIN[t.skin] || SKIN[0], sk2 = shade(skin, 0.8), hc = HAIR_C[t.hc] || HAIR_C[0], hc2 = shade(hc, 1.35);
  const sc = COLORS[t.sc] ?? COLORS[0], sc2 = shade(sc, 0.72), cap = COLORS[t.cap] ?? COLORS[0];
  const head = (x, y) => ((x - 11.5) / 5.7) ** 2 + ((y - 10.2) / 6.3) ** 2 <= 1;

  // Cuerpo (solo en el busto)
  if (bust) for (let y = 19; y < N; y++) for (let x = 0; x < N; x++) {
    const w = y === 19 ? [5, 18] : y === 20 ? [3, 20] : [2, 21];
    if (x < w[0] || x > w[1]) continue;
    let c = sc;
    const s = TRAITS.shirt.opts[t.shirt];
    if (s === 'rayada') c = y % 2 ? sc : '#f4f1e8';
    if (s === 'floreada' && (x * 3 + y * 5) % 7 === 0) c = '#ffd23f';
    if (s === 'floreada' && (x * 5 + y * 3) % 9 === 0) c = '#ff5fae';
    if (s === 'traje') { const d = Math.abs(x - 11.5); if (d < 2.6 - (y - 19) * 0.35) c = '#f4f1e8'; if (d < 1 && y > 19) c = '#a3202a'; }
    if (s === 'campera') { const d = Math.abs(x - 11.5); if (d < 2.5) c = sc2 === sc ? '#21a1d8' : '#21a1d8'; else c = '#2b2b2b'; }
    if (s === 'buzo') { if (y < 21 && (x === 7 || x === 8 || x === 15 || x === 16)) c = shade(sc, 1.25); if ((x === 10 || x === 13) && y > 19 && y < 23) c = '#f4f1e8'; }
    if ((x === w[0] || x === w[1]) && s !== 'campera') c = sc2;
    g[y][x] = c;
  }
  if (bust && TRAITS.shirt.opts[t.shirt] === 'remera') for (let x = 10; x <= 13; x++) set(x, 19, sk2);

  // Cuello, orejas y cara
  for (let y = 16; y <= 18; y++) for (let x = 10; x <= 13; x++) set(x, y, y === 16 ? sk2 : skin);
  for (let y = 4; y <= 16; y++) for (let x = 5; x <= 18; x++) if (head(x, y)) g[y][x] = skin;
  for (let y = 4; y <= 16; y++) for (let x = 18; x >= 5; x--) if (g[y][x] === skin) { g[y][x] = sk2; break; }
  set(5, 10, skin); set(5, 11, sk2); set(18, 10, sk2); set(18, 11, sk2);

  // Ojos, cejas, nariz y boca
  set(8, 10, '#fff'); set(9, 10, '#000'); set(14, 10, '#000'); set(15, 10, '#fff');
  for (const x of [8, 9, 14, 15]) set(x, 8, shade(hc, 0.9));
  set(12, 11, sk2); set(12, 12, sk2);
  for (let x = 10; x <= 13; x++) set(x, 14, '#7a2020');
  set(9, 13, '#7a2020'); set(14, 13, '#7a2020');

  // Barba
  const beard = TRAITS.beard.opts[t.beard];
  if (beard === 'de 3 días') { const st = mix(skin, hc, 0.5); for (let y = 12; y <= 16; y++) for (let x = 5; x <= 18; x++) if (head(x, y) && g[y][x] !== '#7a2020' && !(y <= 13 && x > 7 && x < 16) && (y >= 15 || x <= 7 || x >= 16 || (x + y) % 2)) g[y][x] = st; }
  if (beard === 'tupida') {
    for (let y = 12; y <= 17; y++) for (let x = 5; x <= 18; x++) if ((head(x, y) || (y === 17 && x > 8 && x < 15)) && g[y][x] !== '#7a2020' && !(y === 12 && x > 7 && x < 16)) g[y][x] = hc;
    for (let y = 9; y <= 12; y++) { set(6, y, hc); set(17, y, hc); }
  }
  if (beard === 'candado') { for (let x = 9; x <= 14; x++) set(x, 13, hc); for (let y = 15; y <= 16; y++) for (let x = 10; x <= 13; x++) set(x, y, hc); }
  if (beard === 'bigote') for (let x = 9; x <= 14; x++) set(x, 13, hc);

  // Pelo y gorras
  const hair = TRAITS.hair.opts[t.hair];
  const fillHead = f => { for (let y = 2; y <= 16; y++) for (let x = 4; x <= 19; x++) if (head(x, y) && f(x, y)) g[y][x] = hc; };
  if (hair === 'corto') { fillHead((x, y) => y <= 6 || ((x <= 6 || x >= 17) && y <= 9)); set(9, 4, hc2); set(10, 4, hc2); }
  if (hair === 'revuelto') { fillHead((x, y) => y <= 7 || ((x <= 6 || x >= 17) && y <= 10)); for (const x of [6, 8, 11, 14, 16]) set(x, 3, hc); for (const x of [8, 13]) set(x, 2, hc); set(10, 5, hc2); }
  if (hair === 'largo') { fillHead((x, y) => y <= 6 || x <= 6 || x >= 17); for (let y = 8; y <= 17; y++) { set(4, y, hc); set(19, y, hc); } }
  if (hair === 'pelado') { set(9, 5, '#fff8'); set(10, 5, '#fff8'); for (let y = 8; y <= 10; y++) { set(6, y, hc); set(17, y, hc); } }
  if (hair === 'cresta') { for (let y = 1; y <= 6; y++) for (let x = 10; x <= 13; x++) set(x, y, hc); fillHead((x, y) => (x <= 6 || x >= 17) && y <= 9 && y >= 7); }
  if (hair === 'gorra' || hair === 'gorra atrás') {
    fillHead((x, y) => (x <= 6 || x >= 17) && y <= 10);
    for (let y = 2; y <= 6; y++) for (let x = 5; x <= 18; x++) if (((x - 11.5) / 6.5) ** 2 + ((y - 6.5) / 4.5) ** 2 <= 1) g[y][x] = cap;
    set(11, 2, shade(cap, 0.7)); set(12, 2, shade(cap, 0.7));
    if (hair === 'gorra') for (let x = 4; x <= 20; x++) set(x, 7, shade(cap, 0.7));
    else { for (let x = 2; x <= 6; x++) set(x, 6, shade(cap, 0.7)); for (let x = 5; x <= 18; x++) set(x, 7, shade(cap, 0.85)); }
  }

  // Vincha
  const band = TRAITS.band.colors[t.band];
  if (band && !hair.startsWith('gorra')) {
    for (let x = 4; x <= 19; x++) if (head(x, 6) || head(x, 7)) { set(x, 6, band); set(x, 7, shade(band, 0.75)); }
    set(19, 7, band); set(20, 8, band); set(21, 9, shade(band, 0.75)); set(20, 10, band);
  }

  // Anteojos
  const eyes = TRAITS.eyes.opts[t.eyes];
  if (eyes === 'anteojos') { for (const x0 of [7, 13]) { for (let x = x0; x <= x0 + 3; x++) { set(x, 9, '#000'); set(x, 11, '#000'); } set(x0, 10, '#000'); set(x0 + 3, 10, '#000'); } set(11, 10, '#000'); set(12, 10, '#000'); set(8, 10, '#cfeaff'); set(15, 10, '#cfeaff'); }
  if (eyes === 'lentes negros') { for (let x = 7; x <= 16; x++) { set(x, 9, '#000'); set(x, 10, x === 11 || x === 12 ? sk2 : '#111'); } set(8, 9, '#6cf'); set(14, 9, '#6cf'); set(11, 9, '#000'); set(12, 9, '#000'); }
  if (eyes === 'lentes en la cabeza') { const y = hair.startsWith('gorra') ? 8 : 5; for (let x = 7; x <= 16; x++) set(x, y, '#000'); set(8, y, '#6cf'); set(14, y, '#6cf'); }

  return g;
}

function outline(g) {
  const H = g.length, W = g[0].length, o = g.map(r => r.slice());
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!g[y][x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => g[y + dy]?.[x + dx] && g[y + dy][x + dx] !== '#000')) o[y][x] = '#000';
  return o;
}

function toSvg(o, bg, cls = '') {
  const H = o.length, W = o[0].length;
  let r = '';
  if (bg) {
    const bg2 = shade(bg, 0.82);
    r += `<rect width="${W}" height="${H}" fill="${bg}"/>`;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!o[y][x] && x + y > W + 2 && (x + y) % 2 === 0) r += `<rect x="${x}" y="${y}" width="1" height="1" fill="${bg2}"/>`;
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W;) {
    const c = o[y][x]; if (!c) { x++; continue; }
    let e = x; while (e + 1 < W && o[y][e + 1] === c) e++;
    r += `<rect x="${x}" y="${y}" width="${e - x + 1}" height="1" fill="${c}"/>`; x = e + 1;
  }
  return `<svg viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges" preserveAspectRatio="xMidYMax meet" aria-hidden="true"${cls ? ` class="${cls}"` : ''}>${r}</svg>`;
}

// Busto 24×24 para avatares chicos.
export function fighterSvg(t) { return toSvg(outline(headGrid(t, true)), BGS[t.bg] ?? BGS[0]); }

// Cubero de cuerpo entero 32×44 para la pantalla de selección: brazo en alto con su objeto y abanico de cartas.
export function cuberoSvg(t, { bg = false } = {}) {
  const W = 32, H = 44, g = Array.from({ length: H }, () => Array(W).fill(null));
  const set = (x, y, c) => { if (x >= 0 && x < W && y >= 0 && y < H) g[y][x] = c; };
  const skin = SKIN[t.skin] || SKIN[0], sk2 = shade(skin, 0.8), sk3 = shade(skin, 1.08);
  const sc = COLORS[t.sc] ?? COLORS[0], st = TRAITS.shirt.opts[t.shirt];
  const longSleeve = ['traje', 'buzo', 'campera'].includes(st);
  const cloth = (x, y) => {
    let c = sc;
    if (st === 'rayada') c = y % 2 ? sc : '#f4f1e8';
    if (st === 'floreada') { if ((x * 3 + y * 5) % 7 === 0) c = '#ffd23f'; else if ((x * 5 + y * 3) % 9 === 0) c = '#ff5fae'; }
    if (st === 'traje') { const d = Math.abs(x - 15.5); if (d < 3 - (y - 19) * 0.22) c = '#f4f1e8'; if (d < 1 && y > 19 && y < 32) c = '#a3202a'; }
    if (st === 'campera') { const d = Math.abs(x - 15.5); c = d < 3 ? '#21a1d8' : '#2b2b2b'; }
    if (st === 'buzo') { if ((x === 14 || x === 17) && y > 19 && y < 25) c = '#f4f1e8'; if (y > 29 && y < 33 && x > 10 && x < 21) c = shade(sc, 0.85); }
    return c;
  };
  const lit = (c, x, xl, xr) => x <= xl + 1 ? shade(c, 1.18) : x >= xr - 2 ? shade(c, 0.7) : c;

  // Torso
  for (let y = 19; y <= 34; y++) {
    const [xl, xr] = y === 19 ? [9, 22] : y === 20 ? [7, 24] : y <= 30 ? [6, 25] : [8, 23];
    for (let x = xl; x <= xr; x++) set(x, y, lit(cloth(x, y), x, xl, xr));
  }
  if (st === 'remera' || st === 'rayada' || st === 'floreada') for (let x = 14; x <= 17; x++) set(x, 19, sk2);
  // Cinturón y pantalón
  for (let x = 8; x <= 23; x++) { set(x, 33, '#3b2416'); set(x, 34, '#2a1a10'); }
  set(15, 33, '#ffd23f'); set(16, 33, '#ffd23f'); set(15, 34, '#c79a1e'); set(16, 34, '#c79a1e');
  for (let y = 35; y < H; y++) for (let x = 8; x <= 23; x++) {
    if (y > 38 && (x === 15 || x === 16)) continue;
    set(x, y, x <= 9 ? '#3d5aa8' : x >= 22 || x === 14 || x === 17 ? '#1f2f63' : '#2a4384');
  }

  // Brazo derecho (a la derecha de la pantalla): codo afuera, antebrazo hacia el centro sosteniendo cartas
  for (let y = 20; y <= 27; y++) for (let x = 24; x <= 27; x++) set(x, y, longSleeve || y <= 22 ? lit(cloth(x, y), x, 24, 27) : (x >= 26 ? sk2 : skin));
  for (let y = 26; y <= 29; y++) for (let x = 19; x <= 27; x++) set(x, y, longSleeve && x >= 21 ? lit(cloth(x, y), y, 26, 29) : (y === 29 ? sk2 : skin));
  // Abanico de cartas en la mano derecha
  const card = (x0, y0, back) => { for (let y = y0; y < y0 + 7; y++) for (let x = x0; x < x0 + 5; x++) set(x, y, x === x0 || x === x0 + 4 || y === y0 || y === y0 + 6 ? '#111' : back); };
  card(12, 21, '#c9792c'); card(15, 20, '#f4f1e8'); card(18, 21, '#c9792c');
  set(16, 22, '#21a1d8'); set(17, 22, '#21a1d8'); set(16, 23, '#e0322b'); set(17, 24, '#3fa34d'); set(16, 25, '#111'); set(17, 25, '#111');
  for (const [x, y] of [[13, 23], [14, 24], [19, 23], [20, 24]]) set(x, y, '#3b2416');
  for (let y = 26; y <= 29; y++) for (let x = 15; x <= 19; x++) set(x, y, y === 29 || x === 15 ? sk2 : sk3);

  // Brazo izquierdo en alto
  for (let y = 12; y <= 22; y++) for (let x = 4; x <= 7; x++) set(x, y, (longSleeve || y >= 19) ? lit(cloth(x, y), x, 4, 7) : (x === 4 ? sk3 : x === 7 ? sk2 : skin));
  for (let y = 19; y <= 22; y++) set(8, y, lit(cloth(8, y), 8, 4, 8));
  for (let y = 8; y <= 11; y++) for (let x = 3; x <= 8; x++) set(x, y, y === 11 || x === 8 ? sk2 : x === 3 ? sk3 : skin);

  // Objeto en la mano en alto
  const prop = PROPS[t.prop ?? 0];
  if (prop === 'espada') { for (let y = 0; y <= 6; y++) { set(5, y, '#eef3f8'); set(6, y, '#9fb0c2'); } set(5, 0, null); set(6, 0, '#eef3f8'); for (let x = 2; x <= 9; x++) set(x, 7, '#ffd23f'); set(2, 7, '#c79a1e'); set(9, 7, '#c79a1e'); }
  if (prop === 'd20') { const R = [[3, 6], [2, 7], [1, 8], [1, 8], [1, 8], [2, 7], [3, 6]]; R.forEach(([a, b], i) => { for (let x = a + 1; x <= b + 1; x++) set(x, i, i < 3 ? '#ff4a3d' : '#c8231b'); }); set(5, 3, '#fff'); set(6, 3, '#fff'); set(5, 2, '#fff'); set(6, 4, '#fff'); }
  if (prop === 'rayo') { for (const [x, y] of [[8, 0], [7, 1], [6, 2], [5, 3], [6, 3], [7, 3], [8, 3], [7, 4], [6, 5], [5, 6], [4, 7], [9, 0], [8, 1], [7, 2], [6, 4], [5, 5]]) set(x, y, '#ffd23f'); set(8, 1, '#fff6b0'); set(6, 3, '#fff6b0'); }
  if (prop === 'bastón') { for (let y = 0; y < H; y++) if (y < 8 || y > 11) { if (y < 20 || g[y][5] === null || y > 34) { set(5, y, '#8a5a2b'); set(6, y, '#5b3a1a'); } } for (let x = 3; x <= 8; x++) { set(x, 0, '#7b3fb5'); set(x, 1, '#b59cff'); } set(5, 0, '#fff'); }
  if (prop === 'mazo') { for (let y = 1; y <= 8; y++) for (let x = 2; x <= 9; x++) set(x, y, x === 2 || x === 9 || y === 1 || y === 8 ? '#3b2416' : '#8a5a2b'); for (let y = 3; y <= 6; y++) for (let x = 4; x <= 7; x++) set(x, y, (x + y) % 2 ? '#3b2416' : '#c9792c'); }

  // Cabeza encima
  const hg = headGrid(t, false);
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (hg[y][x]) set(x + 4, y + 1, hg[y][x]);
  return toSvg(outline(g), bg ? (BGS[t.bg] ?? BGS[0]) : null);
}

// Presets sacados de las fotos del grupo.
export const PRESETS = {
  Taladro: { hair: 0, hc: 1, skin: 0, beard: 1, eyes: 0, band: 0, shirt: 0, sc: 8, cap: 0, bg: 0, prop: 2 },
  Raka: { hair: 0, hc: 0, skin: 0, beard: 1, eyes: 0, band: 0, shirt: 1, sc: 10, cap: 0, bg: 1, prop: 0 },
  Teta: { hair: 0, hc: 0, skin: 1, beard: 2, eyes: 0, band: 0, shirt: 2, sc: 5, cap: 0, bg: 2, prop: 1 },
  Porter: { hair: 1, hc: 1, skin: 1, beard: 2, eyes: 3, band: 0, shirt: 4, sc: 3, cap: 0, bg: 8, prop: 4 },
  Turro: { hair: 4, hc: 1, skin: 1, beard: 2, eyes: 2, band: 0, shirt: 0, sc: 11, cap: 11, bg: 9, prop: 3 },
  Ash: { hair: 3, hc: 1, skin: 0, beard: 1, eyes: 0, band: 0, shirt: 5, sc: 4, cap: 0, bg: 10, prop: 1 },
  Gugu: { hair: 5, hc: 0, skin: 1, beard: 2, eyes: 2, band: 0, shirt: 0, sc: 9, cap: 10, bg: 4, prop: 2 },
  Maxi: { hair: 0, hc: 0, skin: 0, beard: 0, eyes: 1, band: 0, shirt: 2, sc: 10, cap: 0, bg: 8, prop: 4 },
  LR: { hair: 1, hc: 2, skin: 0, beard: 1, eyes: 0, band: 0, shirt: 5, sc: 3, cap: 0, bg: 2, prop: 0 },
};
