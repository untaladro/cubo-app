// Dados 3D (d6 y d20) y moneda, dibujados en canvas con un mini motor propio: rotación con cuaterniones,
// sombreado por cara, números y puntos mapeados sobre cada cara, y una tirada con rebotes.

// ---------- vectores y cuaterniones ----------
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => mul(a, 1 / Math.hypot(...a));
const qAxis = (ax, ang) => { const s = Math.sin(ang / 2), n = norm(ax); return [Math.cos(ang / 2), n[0] * s, n[1] * s, n[2] * s]; };
const qMul = (a, b) => [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
  a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]];
const qRot = (q, v) => { const [w, x, y, z] = q, u = [x, y, z], t = mul(cross(u, v), 2); return add(add(v, mul(t, w)), cross(u, t)); };
function qFromBasis(m) { // m: filas de la matriz de rotación
  const [[a, b, c], [d, e, f], [g, h, i]] = m, tr = a + e + i;
  let q;
  if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; q = [s / 4, (h - f) / s, (c - g) / s, (d - b) / s]; }
  else if (a > e && a > i) { const s = Math.sqrt(1 + a - e - i) * 2; q = [(h - f) / s, s / 4, (b + d) / s, (c + g) / s]; }
  else if (e > i) { const s = Math.sqrt(1 + e - a - i) * 2; q = [(c - g) / s, (b + d) / s, s / 4, (f + h) / s]; }
  else { const s = Math.sqrt(1 + i - a - e) * 2; q = [(d - b) / s, (c + g) / s, (f + h) / s, s / 4]; }
  const n = Math.hypot(...q); return q.map(x => x / n);
}

// ---------- sólidos ----------
function solid(verts, faces, upFromEdge) {
  const fs = faces.map(ix => {
    let vs = ix.map(i => verts[i]);
    const c = mul(vs.reduce(add, [0, 0, 0]), 1 / vs.length);
    let n = norm(cross(sub(vs[1], vs[0]), sub(vs[2], vs[0])));
    if (dot(n, c) < 0) { ix = [...ix].reverse(); vs = ix.map(i => verts[i]); n = mul(n, -1); }
    const up = norm(sub(upFromEdge ? mul(add(vs[0], vs[1]), 0.5) : vs[0], c));
    return { ix, c, n, up, right: cross(up, n) };
  });
  return { verts, faces: fs };
}
const CUBE = (() => {
  const v = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) v.push([x, y, z]);
  const F = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]];
  const s = solid(v.map(p => mul(p, 0.62)), F, true);
  // caras opuestas suman 7
  const byAxis = f => f.n.findIndex(x => Math.abs(x) > 0.9) * 2 + (f.n.find(x => Math.abs(x) > 0.9) > 0 ? 0 : 1);
  const lab = [1, 6, 2, 5, 3, 4]; s.faces.forEach(f => { f.label = lab[byAxis(f)]; });
  return s;
})();
const D20 = (() => {
  const p = (1 + Math.sqrt(5)) / 2, v = [];
  for (const a of [-1, 1]) for (const b of [-1, 1]) v.push([0, a, b * p], [a, b * p, 0], [b * p, 0, a]);
  const F = [];
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) {
    const d = (a, b) => Math.hypot(...sub(v[a], v[b]));
    if (Math.abs(d(i, j) - 2) < 1e-6 && Math.abs(d(j, k) - 2) < 1e-6 && Math.abs(d(i, k) - 2) < 1e-6) F.push([i, j, k]);
  }
  const s = solid(v.map(x => mul(x, 1 / Math.hypot(1, p))), F, false);
  // caras opuestas suman 21
  const used = new Set(); let n = 1;
  const order = [...s.faces.keys()].sort((a, b) => s.faces[b].n[1] - s.faces[a].n[1] || s.faces[a].n[0] - s.faces[b].n[0]);
  for (const i of order) {
    if (used.has(i)) continue;
    const j = s.faces.findIndex((f, k) => !used.has(k) && k !== i && dot(f.n, s.faces[i].n) < -0.99);
    s.faces[i].label = n; s.faces[j].label = 21 - n; used.add(i); used.add(j); n++;
  }
  return s;
})();

// Orientación final: la cara del resultado mira al jugador, derecha, con una leve inclinación para que se vea 3D.
function targetQ(die, value) {
  const f = die.faces.find(x => x.label === value);
  const B = [f.right, f.up, f.n], T = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const m = [0, 1, 2].map(r => [0, 1, 2].map(c => B.reduce((s, b, k) => s + T[k][r] * b[c], 0)));
  const [tx, ty] = die === CUBE ? [-0.42, 0.32] : [-0.2, 0.15];
  return qMul(qMul(qAxis([1, 0, 0], tx), qAxis([0, 1, 0], ty)), qFromBasis(m));
}

const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
const LIGHT = norm([-0.45, 0.7, 0.85]);
const shadeC = (rgb, k) => `rgb(${rgb.map(c => Math.round(Math.min(255, c * k))).join(',')})`;

function drawDie(ctx, die, q, cx, cy, size, sq, theme) {
  const P = die.verts.map(v => { const r = qRot(q, v); return [cx + r[0] * size, cy - r[1] * size * sq, r[2]]; });
  const faces = die.faces.map(f => ({ f, n: qRot(q, f.n) })).filter(x => x.n[2] > 0).sort((a, b) => a.n[2] - b.n[2]);
  for (const { f, n } of faces) {
    const l = Math.max(0, dot(n, LIGHT)), spec = Math.pow(Math.max(0, dot(norm(add(LIGHT, [0, 0, 1])), n)), 24);
    ctx.beginPath(); f.ix.forEach((i, k) => k ? ctx.lineTo(P[i][0], P[i][1]) : ctx.moveTo(P[i][0], P[i][1])); ctx.closePath();
    ctx.fillStyle = shadeC(theme.body, 0.42 + 0.7 * l + 0.5 * spec); ctx.fill();
    ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(2, size * 0.045); ctx.strokeStyle = theme.edge; ctx.stroke();
    // etiqueta sobre la cara
    const c = qRot(q, f.c), r = qRot(q, f.right), u = qRot(q, f.up), k = size / 100;
    ctx.save();
    ctx.globalAlpha = Math.min(1, Math.max(0, (n[2] - 0.12) / 0.3));
    const D = ctx._dpr || 1;
    ctx.setTransform(D * r[0] * k, -D * r[1] * k * sq, -D * u[0] * k, D * u[1] * k * sq, D * (cx + c[0] * size), D * (cy - c[1] * size * sq));
    if (die === CUBE) {
      ctx.fillStyle = f.label === 1 ? theme.one : theme.ink;
      for (const [x, y] of PIPS[f.label]) { ctx.beginPath(); ctx.arc(x * 30, y * 30, f.label === 1 ? 17 : 11, 0, 7); ctx.fill(); }
    } else {
      const t = String(f.label);
      ctx.font = `400 ${t.length > 1 ? 30 : 36}px "Luckiest Guy", "Bungee", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 5; ctx.strokeStyle = theme.edge; ctx.strokeText(t, 0, 6); ctx.fillStyle = theme.ink; ctx.fillText(t, 0, 6);
      if (t === '6' || t === '9') ctx.fillRect(-9, 22, 18, 4);
    }
    ctx.restore();
  }
}

const THEMES = { 6: { body: [246, 240, 226], edge: '#1a1a1a', ink: '#141414', one: '#d4202a' }, 20: { body: [196, 32, 48], edge: '#2a0508', ink: '#fff6d8' } };

function setup(canvas) {
  const dpr = Math.min(2.5, devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight;
  canvas.width = w * dpr; canvas.height = h * dpr;
  const ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx._dpr = dpr;
  return { ctx, w, h, dpr };
}
function shadow(ctx, x, y, rx, a) { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(x, y, rx, rx * 0.28, 0, 0, 7); ctx.fill(); ctx.restore(); }

// Tirada animada. Devuelve una promesa que se resuelve cuando el dado se queda quieto.
export function rollDie(canvas, sides, value, { onBounce = () => {}, reduced = false } = {}) {
  const die = sides === 6 ? CUBE : D20, theme = THEMES[sides];
  const { ctx, w, h } = setup(canvas);
  const qEnd = targetQ(die, value), a1 = norm([Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5]), a2 = norm([1, Math.random(), Math.random() - 0.5]);
  const spin1 = (5 + Math.random() * 3) * Math.PI, spin2 = (2 + Math.random() * 2) * Math.PI;
  const size = Math.min(w, h) * (sides === 6 ? 0.31 : 0.37), floor = h * 0.64;
  const T = reduced ? 300 : 1900;
  // física vertical simple: caída con rebotes
  let y = h * 0.55, vy = -h * 0.9, x0 = (Math.random() < 0.5 ? -1 : 1) * w * 0.55, t0 = performance.now(), last = t0, bounces = 0, squash = 0;
  return new Promise(done => {
    const frame = now => {
      const t = Math.min(1, (now - t0) / T), dt = Math.min(0.04, (now - last) / 1000); last = now;
      vy += h * 3.4 * dt; y += vy * dt;
      if (y > 0) { y = 0; if (Math.abs(vy) > h * 0.25) { vy = -vy * 0.42; bounces++; squash = 1; onBounce(bounces); } else vy = 0; }
      squash *= 0.82;
      const e = 1 - Math.pow(1 - t, 3), e2 = 1 - Math.pow(1 - t, 2);
      const q = qMul(qMul(qAxis(a1, spin1 * (1 - e)), qAxis(a2, spin2 * (1 - e2) * (1 - e2))), qEnd);
      const cx = w / 2 + x0 * Math.pow(1 - e2, 1.6), cy = floor - size * 0.9 + y;
      ctx.clearRect(0, 0, w, h);
      shadow(ctx, cx, floor + size * 0.25, size * (0.95 - Math.min(0.5, -y / h)), 0.35 - Math.min(0.25, -y / h * 0.5));
      drawDie(ctx, die, q, cx, cy, size * (1 + squash * 0.06), 1 - squash * 0.12, theme);
      if (t < 1 || Math.abs(vy) > 1 || y < -0.5) requestAnimationFrame(frame); else done();
    };
    requestAnimationFrame(frame);
  });
}

// ---------- moneda: cara (corona) o ceca (d20) ----------
function coinFace(ctx, R, cara) {
  const g = ctx.createRadialGradient(-R * 0.35, -R * 0.4, R * 0.1, 0, 0, R);
  g.addColorStop(0, '#fff3b0'); g.addColorStop(0.45, '#f2c230'); g.addColorStop(1, '#a8740c');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill();
  ctx.lineWidth = R * 0.06; ctx.strokeStyle = '#6b4300'; ctx.stroke();
  ctx.lineWidth = R * 0.03; ctx.strokeStyle = 'rgba(107,67,0,.6)'; ctx.beginPath(); ctx.arc(0, 0, R * 0.82, 0, 7); ctx.stroke();
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; ctx.fillStyle = 'rgba(107,67,0,.55)'; ctx.fillRect(Math.cos(a) * R * 0.9 - 1.5, Math.sin(a) * R * 0.9 - 1.5, 3, 3); }
  ctx.fillStyle = '#6b4300';
  const px = R / 9;
  const art = cara
    ? ['..X...X...X..', '.XXX.XXX.XXX.', '..XXXXXXXXX..', '..XXXXXXXXX..', '..X.X.X.X.X..', '..XXXXXXXXX..', '..XXXXXXXXX..']
    : ['.....XXX.....', '...XX...XX...', '.XX.X...X.XX.', '.X...X.X...X.', '.X....X....X.', '.X..XXXXX..X.', '.XXX.....XXX.', '...XX...XX...', '.....XXX.....'];
  const oy = -art.length * px / 2 - (cara ? px * 1.2 : px * 0.2);
  art.forEach((row, j) => [...row].forEach((c, i) => { if (c === 'X') ctx.fillRect((i - 6.5) * px, oy + j * px, px + 0.5, px + 0.5); }));
  ctx.font = `400 ${R * 0.3}px "Luckiest Guy", "Bungee", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(cara ? 'CARA' : 'CECA', 0, R * 0.52);
}

export function flipCoin(canvas, cara, { onLand = () => {}, reduced = false } = {}) {
  const { ctx, w, h } = setup(canvas);
  const R = Math.min(w, h) * 0.26, floor = h * 0.62, T = reduced ? 300 : 1700;
  const turns = 6 + Math.floor(Math.random() * 3), endA = cara ? 0 : Math.PI;
  const total = turns * Math.PI * 2 + endA;
  const t0 = performance.now(); let landed = false;
  return new Promise(done => {
    const frame = now => {
      const t = Math.min(1, (now - t0) / T);
      const air = Math.min(1, t / 0.78), e = 1 - Math.pow(1 - t, 2.4);
      let ang = total * e;
      const hgt = air < 1 ? Math.sin(Math.PI * air) * h * 0.42 : 0;
      if (air >= 1 && !landed) { landed = true; onLand(); }
      const wob = air >= 1 ? Math.sin((t - 0.78) * 60) * 0.5 * Math.max(0, 1 - (t - 0.78) / 0.22) : 0;
      ang += wob;
      const c = Math.cos(ang), cx = w / 2, cy = floor - R - hgt;
      ctx.clearRect(0, 0, w, h);
      shadow(ctx, cx, floor + R * 0.1, R * (1 - hgt / h * 0.8), 0.35 - hgt / h * 0.3);
      // canto
      const th = R * 0.16 * Math.abs(Math.sin(ang));
      ctx.save(); ctx.translate(cx, cy);
      ctx.fillStyle = '#8a5a08';
      ctx.beginPath(); ctx.ellipse(0, th / 2, R, R * Math.abs(c), 0, 0, 7); ctx.fill();
      ctx.fillRect(-R, -th / 2, R * 2, th);
      for (let i = -R; i < R; i += R / 10) { ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(i, -th / 2, R / 30, th); }
      ctx.translate(0, -th / 2); ctx.scale(1, Math.max(0.02, Math.abs(c)));
      coinFace(ctx, R, c >= 0);
      ctx.restore();
      if (t < 1) requestAnimationFrame(frame); else done();
    };
    requestAnimationFrame(frame);
  });
}

// Para probar la geometría desde Node.
export const _test = { CUBE, D20, targetQ, qRot };
