// Daditos: el juego del desconfío, sin base de datos. Los celus se hablan por un canal en vivo de Supabase
// (broadcast: mensajes que no se guardan), igual que las partidas libres.
//
// Reglas: 5 dados por cabeza; se canta "hay N de X" sobre todos los dados de la mesa (sin comodines).
// El siguiente canta más cantidad, o la misma cantidad de un número más alto, o dice "¡Desconfío!":
// se muestran los dados y pierde uno el que le erró. Sin dados, afuera. Gana el último que queda.
//
// Cómo nadie hace trampa sin servidor: cada celu tira sus dados y manda solo un "sello" (SHA-256 de los
// dados con una sal al azar). Al desconfiar, cada uno muestra dados y sal, y los demás comprueban el sello.
// El que no muestra a tiempo (o muestra otros dados) pierde un dado.
//
// Cada mesa viaja entera en cada mensaje: la parte común ("base") gana la versión más nueva; la lista de
// anotados, los sellos y los dados mostrados se combinan por jugador y ronda. Todos aplican las mismas reglas, así
// que lo que se deduce (quién perdió, quién arranca, a quién se le pasó el tiempo) da igual en todos.

export const TURNO_MS = 45e3, MOSTRAR_MS = 15e3, VIDA_MS = 6 * 36e5, ESPERA_MS = 36e5;
// Cuándo se armó: la hora viaja en el id de la mesa.
export const armada = id => parseInt(id.slice(3, 11), 36);
export const CARAS = [null, ['as', 'ases'], ['dos', 'dos'], ['tres', 'treses'], ['cuatro', 'cuatros'], ['cinco', 'cincos'], ['seis', 'seis']];
export const canto = (q, v) => `${q} ${CARAS[v][q === 1 ? 0 : 1]}`;
export const valida = (pq, pv, q, v, total) => Number.isInteger(q) && v >= 1 && v <= 6 && q >= 1 && q <= total
  && (pq == null || q > pq || (q === pq && v > pv));
// El canto más chico que sube al anterior.
export const minimo = (pq, pv) => pq == null ? [1, 1] : pv < 6 ? [pq, pv + 1] : [pq + 1, 1];
export const total = dados => dados.reduce((a, b) => a + b, 0);
export const vivos = dados => dados.filter(n => n > 0).length;
// Siguiente jugador con dados después de la posición i (desde 0).
export function sig(dados, i) {
  const n = dados.length;
  for (let k = 1; k <= n; k++) { const j = (i + k) % n; if (dados[j] > 0) return j; }
  return null;
}

export async function sello(mesa, r, quien, d, s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode([mesa, r, quien, d.join(''), s].join('|')));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
const azar = n => { const a = new Uint32Array(n); crypto.getRandomValues(a); return [...a]; };
const tirarDados = n => azar(n).map(x => 1 + (x % 6));
const sal = () => azar(4).map(x => x.toString(36)).join('');

// Lo que se ve de la mesa ahora: aplica (sin guardarlo) la mostrada de dados terminada y los turnos vencidos.
// ok(quien, r) dice si el celu ya comprobó el sello de lo que mostró ese jugador.
export function ver(M, now, ok) {
  let b = M.base;
  if (!b) return null;
  if (b.estado === 'espera') {
    const jugadores = Object.entries(M.sum || {}).filter(([, t]) => t > 0).sort((x, y) => x[1] - y[1]).map(([j]) => j);
    return { ...b, jugadores, dados: jugadores.map(() => 5) };
  }
  for (let guard = 0; guard < 50; guard++) {
    if (b.estado === 'revelando') {
      const enJuego = b.jugadores.filter((_, i) => b.dados[i] > 0);
      const rv = j => M.revs?.[j]?.[b.ronda], mostro = j => !!rv(j) && rv(j).t <= b.rev.desde + MOSTRAR_MS && ok(j, b.ronda);
      const listos = enJuego.every(mostro);
      if (!listos && now < b.rev.desde + MOSTRAR_MS) return { ...b, mostro: enJuego.filter(mostro) };
      const dados = [...b.dados], todos = Object.fromEntries(enJuego.filter(mostro).map(j => [j, rv(j).d]));
      let ultima, empieza, desde;
      if (listos) {
        const cuenta = Object.values(todos).flat().filter(x => x === b.rev.v).length;
        const pierde = cuenta >= b.rev.q ? b.rev.por : b.rev.de;
        dados[pierde]--;
        ultima = { ronda: b.ronda, por: b.jugadores[b.rev.por], q: b.rev.q, v: b.rev.v, de: b.jugadores[b.rev.de], cuenta, dados: todos, perdio: b.jugadores[pierde], afuera: dados[pierde] === 0 };
        empieza = dados[pierde] > 0 ? pierde : sig(dados, pierde);
        desde = Math.max(b.rev.desde, ...enJuego.map(j => rv(j).t || 0));
      } else {
        const faltan = enJuego.filter(j => !mostro(j)), idx = faltan.map(j => b.jugadores.indexOf(j));
        idx.forEach(i => dados[i]--);
        ultima = { ronda: b.ronda, por: b.jugadores[b.rev.por], q: b.rev.q, v: b.rev.v, de: b.jugadores[b.rev.de], dados: todos, faltaron: faltan, afuera: idx.some(i => dados[i] === 0) };
        empieza = dados[idx[0]] > 0 ? idx[0] : sig(dados, idx[0]);
        desde = b.rev.desde + MOSTRAR_MS;
      }
      b = vivos(dados) <= 1 ? { ...b, estado: 'fin', dados, ultima, ganador: b.jugadores[dados.findIndex(n => n > 0)] ?? null, turno: null, rev: null }
        : { ...b, estado: 'jugando', dados, ultima, ronda: b.ronda + 1, turno: empieza, q: null, c: null, de: null, desde, rev: null };
      continue;
    }
    if (b.estado === 'jugando' && now >= b.desde + TURNO_MS) { b = auto(b); continue; }
    break;
  }
  return b;
}

// Se le pasó el tiempo al del turno: si nadie cantó, canta lo mínimo; si no, desconfía.
function auto(b) {
  const t = b.desde + TURNO_MS;
  if (b.q == null) return { ...b, q: 1, c: 1, de: b.turno, turno: sig(b.dados, b.turno), desde: t, auto: true };
  return { ...b, estado: 'revelando', rev: { por: b.turno, q: b.q, v: b.c, de: b.de, desde: t }, auto: true };
}

const mejor = (a, b) => !a || (b && (b.v > a.v || (b.v === a.v && (b.t > a.t || (b.t === a.t && String(b.by) > String(a.by))))));

// Un "motor" por jugador. send(evento, datos) manda al canal; guardar(obj) / leer() persisten en el celu.
export function motor(me, { send, guardar = () => {}, leer = () => null, onInvite = () => {}, tirar = tirarDados } = {}) {
  const st = leer() || { mesas: {}, mios: {} };
  // vivas: mesas con alguien sentado que tiene la app abierta (contestó desde la última vez que se preguntó).
  const okRev = new Map(), mirando = new Set(), subs = new Set(), vivas = new Set();
  const save = () => { const lim = Date.now() - VIDA_MS;
    for (const id in st.mesas) if ((st.mesas[id].base?.t || 0) < lim) delete st.mesas[id];
    for (const k in st.mios) if (!st.mesas[k.split('|')[0]]) delete st.mios[k];
    guardar(st); subs.forEach(f => f()); };
  const ok = id => (j, r) => okRev.get(`${id}|${j}|${r}`) === true;
  const compartir = M => send('dd', { ...M, de: me });
  // Una hora esperando sin que se sume nadie: se cierra sola.
  const cerrada = M => M.base.estado === 'espera' && Date.now() - Math.max(M.base.t, ...Object.values(M.sum || {}).map(Math.abs)) > ESPERA_MS;

  async function comprobar(M) {
    for (const [j, porRonda] of Object.entries(M.revs || {})) for (const [r, x] of Object.entries(porRonda)) {
      const k = `${M.id}|${j}|${r}`, h = M.sellos?.[j]?.[r], firma = k + '|' + x.d.join('') + x.s + (h || '');
      if (okRev.get(k) === true || mirando.has(firma)) continue;
      mirando.add(firma);
      if (h && h === await sello(M.id, +r, j, x.d, x.s)) { okRev.set(k, true); subs.forEach(f => f()); }
    }
  }
  function mezclar(M) {
    if (!M?.id || (M.base?.t || 0) < Date.now() - VIDA_MS) return false; // las mesas viejas de otro celu no entran
    const cur = st.mesas[M.id]; let cambio = false;
    if (!cur) { st.mesas[M.id] = JSON.parse(JSON.stringify(M)); cambio = true; }
    else {
      if (mejor(cur.base, M.base)) { cur.base = M.base; cambio = true; }
      for (const [j, t] of Object.entries(M.sum || {})) if (Math.abs(t) > Math.abs(cur.sum[j] || 0)) { cur.sum[j] = t; cambio = true; }
      for (const f of ['sellos', 'revs']) for (const [j, rr] of Object.entries(M[f] || {})) for (const [r, x] of Object.entries(rr || {}))
        if (!cur[f][j]?.[r]) { cur[f][j] = { ...cur[f][j], [r]: x }; cambio = true; }
    }
    return cambio;
  }
  // Cambia la parte común de la mesa a partir de lo que se ve ahora y la manda.
  function cambiar(id, f) {
    const M = st.mesas[id]; if (!M) return;
    const now = Date.now(), b = ver(M, now, ok(id)), nb = f(b);
    if (!nb) return;
    M.base = { ...nb, v: M.base.v + 1, t: Math.max(now, M.base.t + 1), by: me, auto: false };
    save(); compartir(M); paso();
  }
  // Lo que cada celu hace solo: tirar y sellar al empezar la ronda, mostrar al desconfiar, fijar turnos vencidos.
  let ocupado = false;
  async function paso() {
    if (ocupado) return; ocupado = true;
    try {
      const now = Date.now();
      for (const M of Object.values(st.mesas)) {
        const b = ver(M, now, ok(M.id)); if (!b || !['jugando', 'revelando'].includes(b.estado)) continue;
        const i = b.jugadores.indexOf(me); if (i < 0 || !b.dados[i]) continue;
        const k = `${M.id}|${b.ronda}`;
        if (!st.mios[k]) { const d = tirar(b.dados[i], b.ronda), s = sal(); st.mios[k] = { d, s };
          M.sellos[me] = { ...M.sellos[me], [b.ronda]: await sello(M.id, b.ronda, me, d, s) }; save(); compartir(M); }
        if (b.estado === 'revelando' && !M.revs[me]?.[b.ronda]) {
          M.revs[me] = { ...M.revs[me], [b.ronda]: { d: st.mios[k].d, s: st.mios[k].s, t: now } }; save(); compartir(M); comprobar(M); }
        // Un turno vencido se fija en la base (todos calculan lo mismo, así que da igual quién lo mande).
        if (M.base.estado === 'jugando' && now >= M.base.desde + TURNO_MS) { const nb = ver(M, now, ok(M.id));
          M.base = { ...nb, v: M.base.v + 1, t: M.base.desde + TURNO_MS, by: 'auto' }; save(); compartir(M); }
      }
    } finally { ocupado = false; }
  }

  const api = {
    me,
    recibir(ev, m) {
      const { de, ...x } = m || {};
      if (ev === 'dd') { const nueva = !st.mesas[x?.id]; if (mezclar(x)) { save(); comprobar(st.mesas[x.id]); paso();
        if (nueva && x.base?.estado === 'espera' && x.base.creador !== me && Date.now() - x.base.t < 6e4) onInvite(x.base.creador); }
        if (!vivas.has(x.id) && api.mesa(x.id)?.jugadores.includes(de)) { vivas.add(x.id); subs.forEach(f => f()); } }
      if (ev === 'who') for (const M of Object.values(st.mesas)) compartir(M);
    },
    hola() { vivas.clear(); send('who', {}); for (const M of Object.values(st.mesas)) compartir(M); },
    paso,
    sub(f) { subs.add(f); return () => subs.delete(f); },
    mesas: () => Object.values(st.mesas).filter(M => !cerrada(M)).map(M => ({ id: M.id, viva: vivas.has(M.id), ...ver(M, Date.now(), ok(M.id)) })).filter(b => b.estado),
    mesa: id => st.mesas[id] && !cerrada(st.mesas[id]) && { id, ...ver(st.mesas[id], Date.now(), ok(id)) },
    misDados: (id, r) => st.mios[`${id}|${r}`]?.d || null,
    crear() {
      const ya = api.mesas().find(b => ['espera', 'jugando', 'revelando'].includes(b.estado) && b.jugadores.includes(me));
      if (ya) return ya.id;
      const id = 'dd-' + Date.now().toString(36) + azar(1)[0].toString(36), now = Date.now();
      st.mesas[id] = { id, base: { estado: 'espera', creador: me, v: 1, t: now, by: me }, sum: { [me]: now }, sellos: {}, revs: {} };
      save(); compartir(st.mesas[id]); return id;
    },
    unirme(id) { const M = st.mesas[id]; if (!M || M.base.estado !== 'espera') return; M.sum[me] = Date.now(); save(); compartir(M); },
    salir(id) {
      const M = st.mesas[id]; if (!M) return;
      if (M.base.estado === 'espera') { M.sum[me] = -Date.now(); save(); compartir(M); return; }
      cambiar(id, b => {
        const i = b.jugadores.indexOf(me); if (i < 0 || !b.dados[i] || !['jugando', 'revelando'].includes(b.estado)) return null;
        const dados = [...b.dados]; dados[i] = 0;
        if (vivos(dados) <= 1) return { ...b, estado: 'fin', dados, ganador: b.jugadores[dados.findIndex(n => n > 0)] ?? null, turno: null, rev: null, ultima: { ronda: b.ronda, abandono: me } };
        return { ...b, estado: 'jugando', dados, ronda: b.ronda + 1, turno: sig(dados, i), q: null, c: null, de: null, desde: Date.now(), rev: null, ultima: { ronda: b.ronda, abandono: me } };
      });
    },
    arrancar(id, empieza) {
      cambiar(id, b => {
        if (b.estado !== 'espera' || b.jugadores[0] !== me || b.jugadores.length < 2) return null;
        const n = Math.min(b.jugadores.length, 6), jugadores = b.jugadores.slice(0, n);
        return { ...b, estado: 'jugando', jugadores, dados: jugadores.map(() => 5), ronda: 1, turno: empieza ?? azar(1)[0] % n, q: null, c: null, de: null, desde: Date.now(), rev: null, ultima: null };
      });
    },
    cantar(id, q, v) {
      cambiar(id, b => {
        const i = b.jugadores.indexOf(me);
        if (b.estado !== 'jugando' || b.turno !== i || !valida(b.q, b.c, q, v, total(b.dados))) return null;
        return { ...b, q, c: v, de: i, turno: sig(b.dados, i), desde: Date.now() };
      });
    },
    desconfio(id) {
      cambiar(id, b => {
        const i = b.jugadores.indexOf(me);
        if (b.estado !== 'jugando' || b.turno !== i || b.q == null) return null;
        return { ...b, estado: 'revelando', rev: { por: i, q: b.q, v: b.c, de: b.de, desde: Date.now() } };
      });
    },
  };
  return api;
}

// ---------- el de la app: uno solo, sobre el canal de Supabase ----------
const K = 'cubo-daditos';
let yo = null, ch = null, cliente = null, timer = null;
const subsApp = new Set();
export const dd = {
  m: null,
  start(sb, me, onInvite) {
    if (yo && yo.me === me) return;
    if (ch) cliente?.removeChannel(ch);
    cliente = sb;
    ch = sb.channel('daditos', { config: { broadcast: { self: false } } });
    yo = motor(me, {
      send: (event, payload) => { ch?.send({ type: 'broadcast', event, payload })?.catch?.(() => {}); },
      guardar: x => { try { localStorage.setItem(K, JSON.stringify(x)); } catch {} },
      leer: () => { try { const x = JSON.parse(localStorage.getItem(K) || 'null'); return x?.mesas ? x : null; } catch { return null; } },
      onInvite,
    });
    dd.m = yo;
    yo.sub(() => subsApp.forEach(f => f()));
    for (const ev of ['dd', 'who']) ch.on('broadcast', { event: ev }, ({ payload }) => yo.recibir(ev, payload));
    ch.subscribe(st => { if (st === 'SUBSCRIBED') yo.hola(); });
    addEventListener('online', () => yo.hola());
    document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && yo.hola());
    clearInterval(timer); timer = setInterval(() => yo.paso(), 1000);
  },
  sub(f) { subsApp.add(f); return () => subsApp.delete(f); },
};
