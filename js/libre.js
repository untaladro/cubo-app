// Partidas libres: no pasan por la base. Viven en el celu (localStorage) y se sincronizan
// entre los dos jugadores por un canal en vivo de Supabase (broadcast: mensajes que no se guardan).
// Cada valor del contador lleva su hora: si llegan dos versiones, gana la más nueva.
const K = 'cubo-libres', DAY = 864e5;
const DEF = { la: 20, lb: 20, pa: 0, pb: 0, ga: 0, gb: 0 };
let box = {}, ended = {}, me = null, ch = null, client = null;
const subs = new Set();
try { ({ box = {}, ended = {} } = JSON.parse(localStorage.getItem(K) || '{}')); } catch {}

const save = () => {
  const now = Date.now();
  for (const id in box) if (now - box[id].t0 > DAY) delete box[id];
  for (const id in ended) if (now - ended[id] > DAY) delete ended[id];
  try { localStorage.setItem(K, JSON.stringify({ box, ended })); } catch {}
  subs.forEach(f => f());
};
const send = (event, payload) => { ch?.send({ type: 'broadcast', event, payload }).catch?.(() => {}); };
const mineM = m => m && (m.p1 === me || m.p2 === me);
const share = m => send('m', m);

function merge(m) {
  if (!m?.id || ended[m.id] || !mineM(m)) return;
  const cur = box[m.id];
  if (!cur) { box[m.id] = m; save(); return 'nueva'; }
  let changed = false;
  for (const [k, x] of Object.entries(m.v || {})) if (!cur.v[k] || x.t > cur.v[k].t) { cur.v[k] = x; changed = true; }
  if (changed) save();
}

export const libre = {
  // Arranca el canal una vez logueado. onInvite avisa cuando otro te arma una partida.
  start(sb, myId, onInvite = () => {}) {
    if (ch && me === myId) return;
    if (ch) client?.removeChannel(ch);
    me = myId; client = sb;
    ch = sb.channel('libres', { config: { broadcast: { self: false } } });
    ch.on('broadcast', { event: 'm' }, ({ payload }) => { if (merge(payload) === 'nueva' && payload.by !== me) onInvite(payload); });
    ch.on('broadcast', { event: 'end' }, ({ payload }) => { if (box[payload.id]) { delete box[payload.id]; ended[payload.id] = Date.now(); save(); } });
    // Quien entra pregunta; el otro jugador le reenvía las partidas que tienen en común.
    ch.on('broadcast', { event: 'who' }, ({ payload }) => { for (const m of Object.values(box)) if (m.p1 === payload.me || m.p2 === payload.me) share(m); });
    ch.subscribe(st => { if (st === 'SUBSCRIBED') { send('who', { me }); for (const m of Object.values(box)) share(m); } });
    addEventListener('online', () => send('who', { me }));
    // Al desbloquear el celu se ponen al día los dos: pide lo del otro y manda lo propio.
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { send('who', { me }); for (const m of Object.values(box)) share(m); } });
  },
  create(p1, p2) {
    const id = 'libre-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), t = Date.now();
    const m = { id, p1, p2, by: me, t0: t, v: Object.fromEntries(Object.entries(DEF).map(([k, v]) => [k, { v, t: 0 }])) };
    box[id] = m; save(); share(m); return id;
  },
  val: (id, k) => box[id]?.v[k]?.v ?? DEF[k] ?? 0,
  add(id, k, d) { this.set(id, k, this.val(id, k) + d); },
  set(id, k, v) { const m = box[id]; if (!m) return; m.v[k] = { v, t: Date.now() }; save(); share(m); },
  end(id) { delete box[id]; ended[id] = Date.now(); save(); send('end', { id }); },
  // Con la misma forma que una partida de la base, para reusar las pantallas.
  list: () => Object.values(box).filter(mineM).map(m => ({
    id: m.id, is_free: true, p1: m.p1, p2: m.p2, created_by: m.by, g1: null, created_at: new Date(m.t0).toISOString(),
    live: Object.fromEntries(Object.entries(m.v).map(([k, x]) => [k, x.v])) })),
  sub(f) { subs.add(f); return () => subs.delete(f); },
};
