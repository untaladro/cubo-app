// Lógica pura del torneo y la copa. Sin dependencias: se testea con node (tests/logic.test.mjs).

// Entero aleatorio en [0, n) con el generador criptográfico.
export function rnd(n) {
  const a = new Uint32Array(1);
  globalThis.crypto.getRandomValues(a);
  return a[0] % n;
}

export function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = rnd(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function seedCode() {
  return Array.from({ length: 4 }, () => '0123456789ABCDEF'[rnd(16)]).join('');
}

// Partidos jugados de un draft -> tabla por jugador.
// matches: [{p1, p2, g1, g2, winner_id, round}]; p2 null = bye (cuenta como victoria 2-0).
export function standings(players, matches) {
  const s = new Map(players.map(p => [p, { id: p, pts: 0, w: 0, l: 0, d: 0, gw: 0, gl: 0, opps: [], byes: 0 }]));
  for (const m of matches) {
    const a = s.get(m.p1);
    if (!a) continue;
    if (!m.p2) { a.pts += 3; a.w++; a.gw += 2; a.byes++; continue; }
    const b = s.get(m.p2);
    if (!b || m.g1 == null || m.g2 == null) continue;
    a.opps.push(m.p2); b.opps.push(m.p1);
    a.gw += m.g1; a.gl += m.g2; b.gw += m.g2; b.gl += m.g1;
    if (m.g1 > m.g2) { a.pts += 3; a.w++; b.l++; }
    else if (m.g2 > m.g1) { b.pts += 3; b.w++; a.l++; }
    else { a.pts++; b.pts++; a.d++; b.d++; }
  }
  const mwp = r => { const n = r.w + r.l + r.d; return n ? Math.max(1 / 3, r.pts / (3 * n)) : 1 / 3; };
  const out = [...s.values()].map(r => ({
    ...r,
    gwp: r.gw + r.gl ? r.gw / (r.gw + r.gl) : 0,
    omw: r.opps.length ? r.opps.reduce((t, o) => t + mwp(s.get(o)), 0) / r.opps.length : 0,
  }));
  // Desempate final: el cruce directo entre los dos (si se enfrentaron).
  const h2h = (x, y) => { let v = 0; for (const m of matches) { if (m.g1 == null || !m.p2) continue;
    if (m.p1 === x.id && m.p2 === y.id) v += Math.sign(m.g1 - m.g2); else if (m.p1 === y.id && m.p2 === x.id) v += Math.sign(m.g2 - m.g1); } return v; };
  out.sort((x, y) => y.pts - x.pts || y.omw - x.omw || y.gwp - x.gwp || h2h(y, x));
  return out;
}

// Empate real en la punta del suizo (mismos puntos, OMW, GW% y sin cruce que los separe).
export function topTie(table, matches) {
  if (table.length < 2) return [];
  const [a] = table, same = r => r.pts === a.pts && Math.abs(r.omw - a.omw) < 1e-9 && Math.abs(r.gwp - a.gwp) < 1e-9;
  const tied = table.filter(same);
  if (tied.length < 2) return [];
  const beat = (x, y) => matches.some(m => m.g1 != null && m.p2 && ((m.p1 === x && m.p2 === y && m.g1 > m.g2) || (m.p1 === y && m.p2 === x && m.g2 > m.g1)));
  return tied.length === 2 && (beat(tied[0].id, tied[1].id) !== beat(tied[1].id, tied[0].id)) ? [] : tied.map(r => r.id);
}

// ---------- Eliminación directa ----------
// El que pierde queda afuera. Bye solo en la primera ronda. Después, si sobra uno en carrera,
// juega contra un eliminado que se ofrece ("bajar ganador"): si el eliminado gana, el otro queda afuera;
// el eliminado nunca vuelve. dropped: los que se bajaron del draft (cuentan como eliminados).
export function elimState(seats, matches, dropped = []) {
  const out = new Map(); // id -> ronda en que quedó afuera
  for (const id of dropped) out.set(id, 0);
  const done = matches.filter(m => m.p2 && m.g1 != null && m.g1 !== m.g2).sort((a, b) => a.round - b.round);
  for (const m of done) {
    const loser = m.g1 > m.g2 ? m.p2 : m.p1;
    if (!out.has(loser)) out.set(loser, m.round);
  }
  const alive = seats.filter(id => !out.has(id));
  const round = Math.max(0, ...matches.map(m => m.round || 0));
  return { alive, out, winner: alive.length === 1 ? alive[0] : null, round };
}

// Cruces de la próxima ronda. volunteer: eliminado que se ofrece si sobra uno (rondas 2+).
// Devuelve [[a, b], ...] con b null para bye y {bajar: true} marcado en la última pareja si hay voluntario.
// yaPasaron: los que ya tuvieron un bye o llegaron tarde (no jugaron la primera): si se puede, el que sobra es otro.
export function elimRound(alive, round, volunteer = null, yaPasaron = new Set()) {
  const list = shuffle(alive);
  const pairs = [];
  if (list.length % 2) {
    const i = list.findIndex(id => !yaPasaron.has(id)), solo = list.splice(i < 0 ? 0 : i, 1)[0];
    if (round === 1 || !volunteer) pairs.push([solo, null]);
    else pairs.push([solo, volunteer, 'bajar']);
  }
  for (let i = 0; i < list.length; i += 2) pairs.unshift([list[i], list[i + 1]]);
  return pairs;
}

// Un cruce que no salió del sorteo (lo carga el Admin o un mod): a contra b en esa ronda, con games [de a, de b] o null si falta jugarlo.
// Dice qué partidas de la ronda se sacan y cuáles se ponen: los que quedan sueltos juegan entre ellos y, si sobra uno, pasa directo.
export function cruceAMano({ seats, dropped = [], matches, ronda, elim, a, b, games = null, pasaron = new Set() }) {
  const antes = matches.filter(m => m.round < ronda && (m.g1 != null || !m.p2)), deRonda = matches.filter(m => m.round === ronda);
  const vivos = elim ? elimState(seats, antes, dropped).alive : seats.filter(id => !dropped.includes(id)), vive = id => vivos.includes(id);
  if (!vive(a) && !vive(b)) throw new Error('Los dos ya quedaron afuera: esa partida no cuenta para el draft');
  if (!vive(a)) { [a, b] = [b, a]; games = games && [games[1], games[0]]; }
  const esta = id => id === a || id === b, sacar = deRonda.filter(m => esta(m.p1) || esta(m.p2));
  const poner = [[a, b, vive(b) ? null : 'bajar', games]];
  if (deRonda.length) {
    const sueltos = sacar.flatMap(m => [m.p1, m.p2]).filter(id => id && !esta(id)), quedan = sueltos.filter(vive), baja = sueltos.find(id => !vive(id));
    if (quedan.length === 2) poner.push([quedan[0], quedan[1], null, null]);
    else if (quedan.length) poner.push(baja ? [quedan[0], baja, 'bajar', null] : [quedan[0], null, 'bye', null]);
  } else {
    const resto = vivos.filter(id => !esta(id));
    if (resto.length) poner.push(...(elim ? elimRound(resto, ronda, null, pasaron) : swissRound(resto, antes)).map(([x, y]) => [x, y, y ? null : 'bye', null]));
  }
  return { sacar, poner };
}

// Triangular de la final (3 ganadores distintos): partidas ganadas, después games, después dado.
export function triangular(ids, matches) {
  const t = new Map(ids.map(id => [id, { id, w: 0, gw: 0, gl: 0 }]));
  for (const m of matches) {
    if (m.g1 == null || !t.has(m.p1) || !t.has(m.p2)) continue;
    const a = t.get(m.p1), b = t.get(m.p2);
    a.gw += m.g1; a.gl += m.g2; b.gw += m.g2; b.gl += m.g1;
    if (m.g1 > m.g2) a.w++; else if (m.g2 > m.g1) b.w++;
  }
  const rows = [...t.values()].sort((x, y) => y.w - x.w || (y.gw - y.gl) - (x.gw - x.gl) || y.gw - x.gw);
  const k = r => r.w + ':' + (r.gw - r.gl) + ':' + r.gw;
  const tie = rows.filter(r => k(r) === k(rows[0])).map(r => r.id);
  return { rows, tie: tie.length > 1 ? tie : [] };
}

// Recorrido de la vida en este game, para mostrar debajo del contador: 20 → 17 → 14.
export const recorrido = (log, vida) => { const r = [20, ...(log || [])]; return r[r.length - 1] === vida ? r : [...r, vida]; };

// Qué pasa cuando se acaba el tiempo de la ronda (Magic Tournament Rules, 2.4): se termina el turno en curso, van cinco turnos
// más y listo. t: 0 = turno en curso, 1 a 5 = turnos extra, 6 = se acabaron.
// Si los games no están empatados, gana quien va arriba y el game en curso no cuenta. Empatados: en suizo es empate; en eliminación
// gana quien tiene más vida y, si están iguales, siguen hasta que uno quede abajo.
export function finRonda({ t, elim, games: [a, b], vidas: [x, y] }) {
  if (t < 6) return { turno: t };
  if (a !== b) return { gana: a > b ? 'a' : 'b' };
  if (!elim) return { empate: true };
  return x === y ? { siguen: true } : { vida: x > y ? 'a' : 'b' };
}

// Primera ronda. mode: 'random' | 'seat' (enfrentado en la mesa) | 'elo' (alto contra bajo).
// seats: orden de la mesa (para 'seat'); ratings: {id: número} (para 'elo').
export function firstRound(players, mode = 'random', seats = null, ratings = {}) {
  let order;
  if (mode === 'seat' && seats?.length) {
    const half = Math.ceil(seats.length / 2);
    order = [];
    for (let i = 0; i < half; i++) { order.push(seats[i]); if (seats[i + half]) order.push(seats[i + half]); }
  } else if (mode === 'elo') {
    const byR = shuffle(players).sort((a, b) => (ratings[b] ?? 1500) - (ratings[a] ?? 1500));
    const half = Math.ceil(byR.length / 2);
    order = [];
    for (let i = 0; i < half; i++) { order.push(byR[i]); if (byR[i + half]) order.push(byR[i + half]); }
  } else {
    order = shuffle(players);
  }
  return pairUp(order, []);
}

// Rondas siguientes: suizo. Agrupa por puntos, evita revancha, bye rotativo al de menos puntos que no lo tuvo.
export function swissRound(players, prevMatches) {
  // Quien llegó tarde (no está en la primera ronda) cuenta como que ya tuvo un bye: vino a jugar.
  const r1 = prevMatches.filter(m => m.round === 1), jugo1 = new Set(r1.flatMap(m => [m.p1, m.p2]));
  const table = standings(players, prevMatches).map(r => r1.length && !jugo1.has(r.id) ? { ...r, byes: r.byes + 1 } : r);
  const met = new Set(prevMatches.filter(m => m.p2).flatMap(m => [m.p1 + '|' + m.p2, m.p2 + '|' + m.p1]));
  // Mezcla dentro de cada grupo de puntos para no repetir siempre el mismo orden.
  const groups = new Map();
  for (const r of table) { if (!groups.has(r.pts)) groups.set(r.pts, []); groups.get(r.pts).push(r); }
  const order = [...groups.keys()].sort((a, b) => b - a).flatMap(k => shuffle(groups.get(k)));
  return pairUp(order.map(r => r.id), met, table);
}

function pairUp(order, met, table = null) {
  const list = order.slice();
  const pairs = [];
  if (list.length % 2) {
    // Bye: el de abajo que tenga menos byes.
    const byes = id => table?.find(r => r.id === id)?.byes ?? 0;
    let idx = list.length - 1;
    for (let i = list.length - 1; i >= 0; i--) if (byes(list[i]) < byes(list[idx])) idx = i;
    const [b] = list.splice(idx, 1);
    pairs.push([b, null]);
  }
  const solved = backtrack(list, met instanceof Set ? met : new Set());
  return [...(solved || greedy(list)), ...pairs];
}

function backtrack(list, met) {
  if (!list.length) return [];
  const [a, ...rest] = list;
  for (let i = 0; i < rest.length; i++) {
    if (met.has(a + '|' + rest[i])) continue;
    const sub = backtrack(rest.filter((_, j) => j !== i), met);
    if (sub) return [[a, rest[i]], ...sub];
  }
  return null;
}

function greedy(list) {
  const out = [];
  for (let i = 0; i < list.length; i += 2) out.push([list[i], list[i + 1]]);
  return out;
}

// ---------- Quién jugó cuánto ----------
// Quien se suma con el draft empezado juega con un sealed: está en la lista del draft pero no jugó la primera ronda.
export function conSealed(draft, matches) {
  const r1 = matches.filter(m => m.draft_id === draft.id && m.round === 1);
  if (!r1.length) return new Set();
  const desde = new Set(r1.flatMap(m => [m.p1, m.p2]));
  return new Set((draft.seats || []).filter(id => !desde.has(id)));
}

// Quiénes de una partida juegan con sealed. A la final se va con el mazo del draft que ganó cada uno.
export function sealedDe(drafts, matches) {
  const cache = new Map(), en = d => { if (!cache.has(d.id)) cache.set(d.id, conSealed(d, matches)); return cache.get(d.id); };
  return m => [m.p1, m.p2].filter(id => {
    const ds = m.draft_id ? drafts.filter(d => d.id === m.draft_id) : m.is_final ? drafts.filter(d => d.cubo_id === m.cubo_id && d.winner_id === id) : [];
    return id && ds.length > 0 && ds.every(d => en(d).has(id));
  });
}

// La parte del cubo que jugó cada uno: cada draft entero vale 1, con sealed la mitad, sobre los drafts que hubo.
// gente: cuántos jugaron; peso: la suma de las partes (8 personas donde una jugó un solo draft de dos son 7,5).
export function participacion(drafts, matches) {
  const puntos = new Map(); let total = 0;
  for (const d of drafts) { const s = conSealed(d, matches);
    for (const id of new Set(d.seats || [])) { const x = s.has(id) ? 0.5 : 1; puntos.set(id, (puntos.get(id) || 0) + x); total += x; } }
  return { parte: new Map([...puntos].map(([id, x]) => [id, x / drafts.length])), gente: puntos.size, peso: drafts.length ? total / drafts.length : 0 };
}

// Categoría de un cubo cerrado.
export function category(players, draftsPlayed) {
  if (players <= 5) return 'cupanchito';
  return draftsPlayed >= 2 ? 'cubo' : 'comillas';
}

// Peso de un cubo para desempatar la Copa: más gente vale más; de 8 para arriba vale el doble;
// un cubo de dos drafts vale más que un cucomillas (un draft), y el cupanchito (5) es lo que menos vale.
export const cubeValue = (n, kind) => (n || 0) * (n >= 8 ? 2 : 1) * (kind === 'cubo' ? 1.5 : kind === 'comillas' ? 1 : 0.5);

// Ranking de la copa. results: [{member_id, result, participants, peso?, parte?}]. Todo cubo ganado vale 1; en el desempate,
// quien jugó solo una parte del cubo suma esa parte (ver participacion). El historial viejo no trae peso ni parte: suma entero.
export function cupRanking(results) {
  const by = new Map();
  for (const r of results) {
    if (!by.has(r.member_id)) by.set(r.member_id, { id: r.member_id, wins: 0, size: 0, wv: 0, fv: 0, finals: 0, fsize: 0, quotes: 0, panchos: 0, sanctions: 0, won: [], lost: [] });
    const x = by.get(r.member_id);
    const kind = r.kind === 'comillas' || r.kind === 'cupanchito' ? r.kind : 'cubo';
    const valor = cubeValue(r.peso ?? r.participants, kind) * (r.parte ?? 1);
    if (r.result === 'ganador') { x.wins++; x.size += r.participants || 0; x.wv += valor; if (kind === 'comillas') x.quotes++; if (kind === 'cupanchito') x.panchos++; x.won.push({ n: r.participants || 0, kind }); }
    else if (r.result === 'finalista') { x.finals++; x.fsize += r.participants || 0; x.fv += valor; x.lost.push({ n: r.participants || 0, kind }); }
    else x.sanctions++;
  }
  const order = { cubo: 0, comillas: 1, cupanchito: 2 }, byKind = (a, b) => order[a.kind] - order[b.kind] || b.n - a.n;
  for (const x of by.values()) { x.won.sort(byKind); x.lost.sort(byKind); }
  // Desempate: finales (veces segundo), después el peso de los cubos ganados y, si sigue, el de las finales.
  return [...by.values()].sort(cupCmp);
}

const cupCmp = (a, b) => b.wins - a.wins || b.finals - a.finals || b.wv - a.wv || b.fv - a.fv;

// Campeones de la Copa: el primero, o varios si empatan en todo (título compartido; no hay dado).
export function cupChampions(rank) {
  if (!rank.length || !rank[0].wins) return [];
  return rank.filter(r => cupCmp(r, rank[0]) === 0).map(r => r.id);
}

// Cuántos cubos se jugaron (uno por ganador) y de qué tipo.
export function cupSummary(results) {
  const w = results.filter(r => r.result === 'ganador');
  const k = t => w.filter(r => (r.kind === 'comillas' || r.kind === 'cupanchito' ? r.kind : 'cubo') === t).length;
  const sizes = w.map(r => r.participants || 0).filter(Boolean);
  return { total: w.length, cubo: k('cubo'), comillas: k('comillas'), cupanchito: k('cupanchito'),
    avg: sizes.length ? Math.round(sizes.reduce((a, b) => a + b, 0) / sizes.length) : 0, max: sizes.length ? Math.max(...sizes) : 0 };
}

export function mmss(sec) {
  sec = Math.max(0, Math.floor(sec));
  return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
}

// Reloj de ajedrez guardado como {a, b} segundos restantes, turn, since (ms epoch) cuando corre.
export function chessLeft(clock, side, now = Date.now()) {
  const base = clock?.[side] ?? 0;
  if (clock?.run && clock.turn === side && clock.since) return Math.max(0, base - (now - clock.since) / 1000);
  return base;
}

// Apodo normalizado para detectar imitaciones: sin acentos, mayúsculas, símbolos ni letras repetidas,
// y con los reemplazos típicos (0→o, 1/l→i, 3→e, 4→a, 5→s, 7→t, 8→b, @→a, $→s).
export function normNick(s) {
  const map = { 0: 'o', 1: 'i', l: 'i', '|': 'i', '!': 'i', 3: 'e', 4: 'a', '@': 'a', 5: 's', $: 's', 7: 't', 8: 'b' };
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .split('').map(c => map[c] ?? c).join('').replace(/[^a-z]/g, '').replace(/(.)\1+/g, '$1');
}
// Devuelve el apodo existente que se parece al dado (sin contar el propio), o null.
export function nickClash(nick, nicks, own) {
  const n = normNick(nick); if (!n) return null;
  return nicks.find(x => x && x.toLowerCase() !== String(own || '').toLowerCase() && normNick(x) === n) || null;
}

// Apodo parecido por una letra (de más, de menos o cambiada) o por letras que suenan igual (y/i, k/q/c,
// z/s, v/b): no se bloquea, se pregunta "¿Sos X?". Sólo con apodos de 4 letras o más (los cortos chocan con todo).
const sonido = s => normNick(s).replace(/y/g, 'i').replace(/[kq]/g, 'c').replace(/z/g, 's').replace(/v/g, 'b').replace(/(.)\1+/g, '$1');
function unaLetra(a, b) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1);
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}
export function nickParecido(nick, nicks) {
  const n = sonido(nick); if (n.length < 4) return null;
  return nicks.find(x => { const m = sonido(x); return x && m.length >= 4 && normNick(x) !== normNick(nick) && unaLetra(n, m); }) || null;
}

// ---------- Gastos ----------
// Cómo se divide: {m: modo, v: {id: valor}}. La regla es la del gasto o, si no tiene, la de la cuenta; sin ninguna, partes iguales.
//   dias, noches: según los que va cada uno (cuenta.dias, cuenta.noches) · partes: el que no figura cuenta 1
//   porcentaje, montos: los que no figuran se reparten el resto
const total100 = (m, cents) => m === 'montos' ? cents / 100 : 100;
// Cuánto le toca a cada uno que quedó en blanco, y cuánto falta (o sobra, si es negativo) cuando no quedó nadie.
export function cierre(regla, ids, monto) {
  const v = regla.v || {}, blancos = ids.filter(id => v[id] == null).length, resta = total100(regla.m, Math.round(monto * 100)) - ids.reduce((t, id) => t + (v[id] ?? 0), 0);
  const ok = Math.abs(resta) < (regla.m === 'montos' ? 1 : .1); // 33,33 × 3 está bien
  return { cada: blancos ? Math.max(0, resta) / blancos : 0, falta: ok || (blancos && resta > 0) ? 0 : resta };
}
function pesos(regla, ids, cents, cuenta) {
  const v = regla.v || {}, m = regla.m;
  if (m === 'dias' || m === 'noches') return ids.map(id => cuenta[m] ? cuenta[m](id) : 1);
  if (m === 'partes') return ids.map(id => v[id] ?? 1);
  if (m === 'porcentaje' || m === 'montos') { const { cada } = cierre(regla, ids, cents / 100); return ids.map(id => v[id] ?? cada); }
  return ids.map(() => 1);
}
// Cuánto le toca a cada uno de un gasto, en centavos. Siempre suma justo el gasto: si los valores no cierran, se ajustan en proporción.
export function repartir(e, players, cuenta = {}) {
  const regla = e.reparto || cuenta.reparto || { m: 'iguales' }, v = e.reparto?.v || {};
  const ids = (e.split?.length ? e.split : [...players, ...Object.keys(v).filter(id => v[id] > 0 && !players.includes(id))]).filter(Boolean); // con valor propio paga aunque se haya bajado
  const cents = Math.round(Number(e.amount) * 100); let w = pesos(regla, ids, cents, cuenta), tot = w.reduce((a, b) => a + b, 0);
  if (!(tot > 0)) { w = ids.map(() => 1); tot = ids.length; }
  const x = w.map(p => cents * p / tot), out = x.map(Math.floor); let rest = cents - out.reduce((a, b) => a + b, 0);
  for (const i of x.map((_, i) => i).sort((a, b) => (x[b] - out[b]) - (x[a] - out[a]) || a - b)) { if (rest <= 0) break; out[i]++; rest--; } // los centavos que sobran
  return new Map(ids.map((id, i) => [id, out[i]]));
}
const enLimpio = r => { const m = r?.m || 'iguales'; return m + JSON.stringify(Object.entries(r?.v || {}).filter(([, x]) => !(m === 'partes' && x === 1)).sort(([a], [b]) => a < b ? -1 : 1)); };
export const mismaRegla = (a, b) => enLimpio(a) === enLimpio(b);

// Saldo de cada uno (positivo: le deben; negativo: debe) y las transferencias mínimas para saldar.
// expenses: [{payer_id, amount, split|null, reparto|null}], settlements: [{from_id, to_id, amount}], players: ids anotados.
// unit (opcional): redondea transferencias y saldos a esa cantidad de pesos (ej: 10) y descarta los restos.
export function settle(expenses, settlements, players, unit = 0, cuenta = {}) {
  const bal = new Map();
  const add = (id, v) => bal.set(id, (bal.get(id) || 0) + v);
  for (const id of players) add(id, 0);
  for (const e of expenses) {
    const toca = repartir(e, players, cuenta); if (!toca.size) continue;
    add(e.payer_id, Math.round(Number(e.amount) * 100));
    for (const [id, c] of toca) add(id, -c);
  }
  for (const s of settlements) { const c = Math.round(Number(s.amount) * 100); add(s.from_id, c); add(s.to_id, -c); }
  const debt = [...bal].filter(([, v]) => v < 0).map(([id, v]) => ({ id, v: -v })).sort((a, b) => b.v - a.v);
  const cred = [...bal].filter(([, v]) => v > 0).map(([id, v]) => ({ id, v })).sort((a, b) => b.v - a.v);
  const transfers = [];
  let i = 0, j = 0;
  while (i < debt.length && j < cred.length) {
    const x = Math.min(debt[i].v, cred[j].v);
    if (x > 0) transfers.push({ from: debt[i].id, to: cred[j].id, amount: x / 100 });
    debt[i].v -= x; cred[j].v -= x;
    if (!debt[i].v) i++; if (!cred[j].v) j++;
  }
  if (!unit) return { balance: new Map([...bal].map(([id, v]) => [id, v / 100])), transfers };
  const r = x => Math.round(x / unit) * unit;
  const tr = transfers.map(t => ({ ...t, amount: r(t.amount) })).filter(t => t.amount > 0);
  const b2 = new Map([...bal.keys()].map(id => [id, 0]));
  for (const t of tr) { b2.set(t.to, b2.get(t.to) + t.amount); b2.set(t.from, b2.get(t.from) - t.amount); }
  return { balance: b2, transfers: tr };
}

// En un cucumple, quien cumple no paga: "entre todos" es entre los demás. Si pagó algo, se le devuelve entero.
export const quienesPagan = (players, honor) => { const p = players.filter(id => !(honor || []).includes(id)); return p.length ? p : players; };

// Lista típica de asado según la cantidad de gente.
export function asadoList(n) {
  const kg = Math.max(1, Math.round(n * 0.4 * 2) / 2);
  return [['Carne (asado/vacío)', kg + ' kg'], ['Chorizos', n + ''], ['Morcillas', Math.ceil(n / 2) + ''], ['Pan', Math.ceil(n / 4) + ' kg'],
    ['Carbón', Math.ceil(n / 5) + ' bolsas'], ['Ensalada', ''], ['Bebida', Math.ceil(n * 0.75) + ' L'], ['Hielo', Math.ceil(n / 6) + ' bolsas']];
}

// ---------- Pool: mazo ----------
export const BASICS = [['W', 'Plains', 'Llanura'], ['U', 'Island', 'Isla'], ['B', 'Swamp', 'Pantano'], ['R', 'Mountain', 'Montaña'], ['G', 'Forest', 'Bosque'], ['C', 'Wastes', 'Páramo']];
const CAT_COLOR = { White: 'W', Blue: 'U', Black: 'B', Red: 'R', Green: 'G' };
// Símbolos de color de un costo de maná: "{1}{W}{W/U}{B/P}" → {W:1.5, U:.5, B:1}.
export function pips(m) {
  const out = {};
  for (const [, sym] of String(m || '').matchAll(/\{([^}]+)\}/g)) {
    const cols = sym.split('/').filter(x => 'WUBRG'.includes(x));
    for (const x of cols) out[x] = (out[x] || 0) + 1 / cols.length;
  }
  return out;
}
// Reparte las tierras básicas (~17 en 40) según los símbolos de maná de los hechizos.
// Si una carta no trae costo, usa su color general.
export function suggestLands(cards, target = 40) {
  const nonbasic = cards.filter(c => c.k === 'Lands' || /Land/.test(c.t || '')).length;
  const want = Math.max(0, Math.min(target - cards.length, 17 - nonbasic));
  const w = {};
  for (const c of cards) {
    if (c.k === 'Lands' || /Land/.test(c.t || '')) continue;
    const p = c.m != null ? pips(c.m) : (CAT_COLOR[c.k] ? { [CAT_COLOR[c.k]]: 1 } : {});
    for (const [k, v] of Object.entries(p)) w[k] = (w[k] || 0) + v;
  }
  const tot = Object.values(w).reduce((a, b) => a + b, 0);
  if (!want) return {};
  if (!tot) return { C: want };
  const out = {}, rems = [];
  let used = 0;
  for (const [k, v] of Object.entries(w)) { const x = want * v / tot; out[k] = Math.floor(x); used += out[k]; rems.push([k, x - out[k]]); }
  rems.sort((a, b) => b[1] - a[1]); for (let i = 0; used < want; i++, used++) out[rems[i % rems.length][0]]++;
  for (const k of Object.keys(out)) if (!out[k]) delete out[k];
  return out;
}
export const curve = cards => { const c = [0, 0, 0, 0, 0, 0, 0]; for (const x of cards) if (x.k !== 'Lands') c[Math.min(6, Math.floor(x.v || 0))]++; return c; };

// Detalle de la cuenta de gastos, persona por persona (en pesos): cuánto pagó, cuánto le toca,
// cuánto transfirió y recibió, y el saldo. "outsiders": los que pagaron algo sin estar entre los anotados.
export function breakdown(expenses, settlements, players, cuenta = {}) {
  const rows = new Map();
  const row = id => { if (!rows.has(id)) rows.set(id, { id, paid: 0, share: 0, sent: 0, received: 0 }); return rows.get(id); };
  players.forEach(row);
  for (const e of expenses) {
    row(e.payer_id).paid += Math.round(Number(e.amount) * 100);
    for (const [id, c] of repartir(e, players, cuenta)) row(id).share += c;
  }
  for (const s of settlements) { const c = Math.round(Number(s.amount) * 100); row(s.from_id).sent += c; row(s.to_id).received += c; }
  const out = [...rows.values()].map(r => ({ id: r.id, paid: r.paid / 100, share: r.share / 100, sent: r.sent / 100, received: r.received / 100,
    net: (r.paid - r.share + r.sent - r.received) / 100 }));
  return { rows: out, outsiders: out.filter(r => !players.includes(r.id)).map(r => r.id) };
}

// ---------- Liga eterna: Glicko-2 (Mark Glickman, http://www.glicko.net/glicko/glicko2.pdf) ----------
// Cada jugador: r (puntaje, arranca 1500), rd (incertidumbre, arranca 350), vol (volatilidad).
// Un "período" = un día de cubo: todas sus partidas se procesan juntas.
const G2 = { tau: 0.5, scale: 173.7178, eps: 1e-6 };
export function glickoPeriod(players, games) {
  // players: Map id -> {r, rd, vol}; games: [{a, b, s, w}] con s = 1 si ganó a, 0 si ganó b, 0.5 empate.
  // w = cuánta información da la partida (1 si no se dice): multiplica su término en v y en delta, igual que repetirla w veces.
  const toMu = p => ({ mu: (p.r - 1500) / G2.scale, phi: p.rd / G2.scale, vol: p.vol });
  const g = phi => 1 / Math.sqrt(1 + 3 * phi * phi / (Math.PI * Math.PI));
  const E = (mu, muj, phij) => 1 / (1 + Math.exp(-g(phij) * (mu - muj)));
  const out = new Map();
  for (const [id, p] of players) {
    const me = toMu(p);
    const mine = games.flatMap(x => x.a === id ? [[x.b, x.s, x.w ?? 1]] : x.b === id ? [[x.a, 1 - x.s, x.w ?? 1]] : []);
    if (!mine.length) { out.set(id, { ...p, rd: Math.min(350, Math.sqrt(me.phi ** 2 + me.vol ** 2) * G2.scale) }); continue; }
    let vInv = 0, dSum = 0;
    for (const [oid, s, w] of mine) {
      const o = toMu(players.get(oid)), e = E(me.mu, o.mu, o.phi), gg = g(o.phi);
      vInv += w * gg * gg * e * (1 - e); dSum += w * gg * (s - e);
    }
    const v = 1 / vInv, delta = v * dSum;
    // Nueva volatilidad (algoritmo de Illinois, paso 5 del paper).
    const a = Math.log(me.vol ** 2), f = x => Math.exp(x) * (delta ** 2 - me.phi ** 2 - v - Math.exp(x)) / (2 * (me.phi ** 2 + v + Math.exp(x)) ** 2) - (x - a) / (G2.tau ** 2);
    let A = a, B;
    if (delta ** 2 > me.phi ** 2 + v) B = Math.log(delta ** 2 - me.phi ** 2 - v);
    else { let k = 1; while (f(a - k * G2.tau) < 0) k++; B = a - k * G2.tau; }
    let fA = f(A), fB = f(B);
    while (Math.abs(B - A) > G2.eps) { const C = A + (A - B) * fA / (fB - fA), fC = f(C); if (fC * fB <= 0) { A = B; fA = fB; } else fA /= 2; B = C; fB = fC; }
    const vol = Math.exp(A / 2), phiStar = Math.sqrt(me.phi ** 2 + vol ** 2);
    const phi = 1 / Math.sqrt(1 / phiStar ** 2 + 1 / v), mu = me.mu + phi ** 2 * dSum;
    out.set(id, { r: mu * G2.scale + 1500, rd: phi * G2.scale, vol });
  }
  return out;
}

// Liga a partir de las partidas de los cubos: [{day, p1, p2, g1, g2, w}]. Devuelve ranking + cara a cara.
export function league(matches) {
  const days = [...new Set(matches.map(m => m.day))].sort();
  let P = new Map();
  const stats = new Map(), h2h = new Map();
  const st = id => { if (!stats.has(id)) stats.set(id, { w: 0, l: 0 }); return stats.get(id); };
  for (const d of days) {
    const ms = matches.filter(m => m.day === d && m.p2 && m.g1 != null && m.g1 !== m.g2);
    for (const m of ms) for (const id of [m.p1, m.p2]) if (!P.has(id)) P.set(id, { r: 1500, rd: 350, vol: 0.06 });
    P = glickoPeriod(P, ms.map(m => ({ a: m.p1, b: m.p2, s: m.g1 > m.g2 ? 1 : 0, w: m.w })));
    for (const m of ms) {
      const w = m.g1 > m.g2 ? m.p1 : m.p2, l = w === m.p1 ? m.p2 : m.p1;
      st(w).w++; st(l).l++;
      const k = w + '|' + l; h2h.set(k, (h2h.get(k) || 0) + 1);
    }
  }
  const rows = [...P].map(([id, p]) => ({ id, r: Math.round(p.r), rd: Math.round(p.rd), safe: Math.round(p.r - 2 * p.rd), ...stats.get(id) }))
    .sort((a, b) => b.safe - a.safe || b.r - a.r);
  return { rows, vs: (a, b) => [h2h.get(a + '|' + b) || 0, h2h.get(b + '|' + a) || 0] };
}

// ---------- cumpleaños ----------
// Se guardan solo día y mes. El 29/2, en los años que no lo tienen, se festeja el 28 (igual que cumple_en en la base).
const aMs = s => Date.parse(s + 'T00:00Z'), aDia = t => new Date(t).toISOString().slice(0, 10);
export const cumpleEn = (c, anio) => aDia(Date.UTC(anio, c.mes - 1, Math.min(c.dia, new Date(Date.UTC(anio, c.mes, 0)).getUTCDate())));
export const diasEntre = (a, b) => Math.round((aMs(b) - aMs(a)) / 864e5);
// El próximo de cada uno (el de hoy cuenta), del más cercano al más lejano.
export const proximosCumples = (cumples, hoy) => cumples.map(c => { const dia = [0, 1].map(k => cumpleEn(c, +hoy.slice(0, 4) + k)).find(d => d >= hoy); return { id: c.member_id, dia, falta: diasEntre(hoy, dia) }; }).sort((a, b) => a.falta - b.falta);
// El que cae más cerca de un día, antes o después.
export const cumpleCerca = (c, dia) => [-1, 0, 1].map(k => cumpleEn(c, +dia.slice(0, 4) + k)).sort((a, b) => Math.abs(diasEntre(a, dia)) - Math.abs(diasEntre(b, dia)))[0];
// ¿Ya tiene cucumple? Un cubo en su honor (sin contar los de prueba) a menos de dos meses de su cumpleaños.
export const conCucumple = (cubos, id, cumple) => cubos.some(c => (c.honor || []).includes(id) && !c.is_test && c.status !== 'cancelled' && Math.abs(diasEntre(cumple, c.day || (c.created_at || '').slice(0, 10))) <= 60);
// Los que cumplen a menos de "cerca" días de alguna de esas fechas y todavía no tienen su cucumple.
export const paraFestejar = (cumples, cubos, dias, cerca = 10) => cumples.filter(c => dias.some(d => { const x = cumpleCerca(c, d); return Math.abs(diasEntre(x, d)) <= cerca && !conCucumple(cubos, c.member_id, x); })).map(c => c.member_id);
// El primer sábado desde ese día: festejar antes trae mala suerte.
export const sabadoDesde = dia => aDia(aMs(dia) + (6 - new Date(aMs(dia)).getUTCDay()) * 864e5);
export const enLista = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1];

// ---------- Cucampo: un campamento de varios días (fila de "cubos" con day = llegada y hasta = salida), con un cubo por día ----------
export const masDias = (dia, n) => aDia(aMs(dia) + n * 864e5);
export const diasCampo = c => c.day && c.hasta ? Array.from({ length: diasEntre(c.day, c.hasta) + 1 }, (_, i) => masDias(c.day, i)) : [];
// Qué días va un anotado: los que marcó. Sin marcar (o si cambió la fecha y no le quedó ninguno), todos.
export const nochesDe = dias => dias.filter(d => dias.includes(masDias(d, 1))).length; // duerme si también está al otro día
export const diasQueVa = (s, c) => { const t = diasCampo(c), m = t.filter(d => (s?.dias || []).includes(d)); return m.length ? m : t; };
// El cucampo al que le falta abrir el cubo del día, o que tiene uno viejo sin jugar. Mismo criterio que cucampo_al_dia() en la base.
export function campoAlDia(cubos, hoy) {
  const delDia = cubos.find(c => c.cucampo_id && ['open', 'confirmed', 'playing'].includes(c.status));
  if (delDia) return delDia.status !== 'playing' && delDia.day < hoy ? delDia.cucampo_id : null;
  const c = cubos.find(c => c.status === 'cucampo' && c.day && c.day <= hoy && c.hasta >= hoy);
  return c && diasCampo(c).some(d => d >= hoy && !cubos.some(x => x.cucampo_id === c.id && x.day === d)) ? c.id : null;
}

// ---------- Varios cubos a la vez: uno por día ----------
// "propuesto" es un día que alguien tiró con otro cubo ya armado: los que pueden son sus anotados y a los 5 la base lo arma.
export const ALCANZA = 5;
const EN_PIE = ['propuesto', 'open', 'confirmed', 'playing'];
// Los que están en pie, en el orden en que les toca la portada: el que se juega; el más próximo que ya tiene 5; los que están
// juntando gente; las propuestas; y al final el que ya pasó sin jugarse. El del día de un cucampo, primero para los que van.
// De prueba: lo ve quien lo armó o está anotado (o todos, si no hay ninguno de verdad), y a las 24 h no cuenta.
export function cubosEnPie(cubos, { hoy, ahora = Date.now(), van = () => 0, voy = () => false, yo } = {}) {
  let l = cubos.filter(c => EN_PIE.includes(c.status) && !(c.is_test && ahora - Date.parse(c.created_at) > 864e5) && !(c.status === 'propuesto' && c.day < hoy));
  if (l.some(c => !c.is_test)) l = l.filter(c => !c.is_test || voy(c.id) || c.created_by === yo);
  const ayer = masDias(hoy, -1), sale = c => c.status === 'confirmed' || van(c.id) >= ALCANZA;
  const turno = c => c.cucampo_id ? (voy(c.cucampo_id) ? 0 : 9) : c.is_test ? 6 : c.status === 'propuesto' ? 7
    : c.status === 'playing' ? (!c.day || c.day >= ayer ? 1 : 5) : !c.day ? (sale(c) ? 3 : 4) : c.day >= hoy ? (sale(c) ? 2 : 4) : 8;
  return l.map(c => [turno(c), c]).sort(([a, x], [b, y]) => a - b || ([1, 5, 8].includes(a) ? -1 : 1) * (x.day || '').localeCompare(y.day || '') || (y.created_at || '').localeCompare(x.created_at || '')).map(x => x[1]);
}
// A dónde va una fecha que se propone: ya hay un cubo ese día; el mismo finde de uno (es otra opción para ese); a la votación
// abierta; o es un cubo aparte.
export function aDondeVa(enPie, day, hoy) {
  const l = enPie.filter(c => !c.is_test && !c.cucampo_id), ya = l.find(c => c.day === day), lejos = c => Math.abs(diasEntre(c.day, day));
  if (ya) return { que: 'ya', c: ya };
  const cerca = l.filter(c => ['open', 'confirmed'].includes(c.status) && c.day >= hoy && lejos(c) <= 3).sort((a, b) => lejos(a) - lejos(b))[0];
  if (cerca) return { que: 'finde', c: cerca };
  const vota = l.find(c => c.status === 'open' && !c.day);
  return vota ? { que: 'voto', c: vota } : { que: 'nuevo' };
}
// Los próximos sábados sin cubo, para proponer con un toque.
export const sabadosLibres = (enPie, hoy, n = 4) => { const l = []; for (let d = sabadoDesde(hoy); l.length < n; d = masDias(d, 7)) if (!enPie.some(c => c.day === d)) l.push(d); return l; };
