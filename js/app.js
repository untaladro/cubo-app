import { html, render, useState, useEffect, useLayoutEffect, useMemo, useRef, useErrorBoundary } from '../vendor/preact-htm.js';
import { configured, sb, publicNicks, login, logout, loadAll, loadTable, subscribe, onEcho, api, copia, sesionGuardada, haySesion } from './db.js';
import * as L from './logic.js';
import { libre } from './libre.js';
import * as DD from './daditos.js';
import * as FI from './fichas.js';
import * as TE from './temas.js';
import { LISTOS } from './temas-ejemplos.js';
import { rollDie, flipCoin } from './dice3d.js';
import { defaultTraits, TRAITS } from './sprite.js';
import { setDibujo, dibujoPropio, SIN_DIBUJO, avatarHtml, cuberoHtml, colorDe, estiloDe, traitsOf, skySvg, crownSvg, trophySvg, icons, play, sound, setSonidosTema } from './ui.js';

// ---------- utilidades ----------
const PCOL = ['#1d4fe0', '#ff9a00', '#9b30e8', '#f02a2a', '#f0c800', '#22a845', '#ff4fa3', '#14b8c4'];
// Panel de selección estilo arcade: cajita HUD arriba, panel de color con el cubero que se sale del marco.
const Panel = ({ m, i, top, sub, free, sel, empty, onClick, stats, listo, label, invita, honor, lapiz }) => {
  const T = onClick ? 'button' : 'div';
  return html`<${T} type=${onClick ? 'button' : undefined} class=${'pl' + (free ? ' free' : '') + (sel ? ' sel' : '') + (empty ? ' empty' : '') + (listo ? ' listo' : '') + (invita ? ' invita' : '')} style=${'--pc:' + (!empty && colorDe(m) || PCOL[i % PCOL.length]) + ';' + (!empty && estiloDe(m) || '')} onClick=${onClick} aria-label=${label}>
    <span class="plhud"><span class="plup">${i + 1}<small>UP</small></span><span class="plst">${stats || ''}</span><b class="plnm">${top}</b></span>
    <span class="plps">${!empty && sub}</span>
    <span class="plp">${!empty && html`<span class="plspr" dangerouslySetInnerHTML=${{ __html: cuberoHtml(m) }} />`}${empty && html`<span class="plq">?${sub && html`<b>${sub}</b>`}</span>`}${lapiz && html`<svg class="pllap" viewBox="0 0 24 24" aria-hidden="true"><path d=${icons.nombre} /></svg>`}${honor && html`<span class="pltorta" role="img" aria-label="Cumple años">🎂</span>`}${listo && html`<span class="plok" aria-hidden="true">${txt('ready').replace(/!$/, '')}</span>`}</span>
  </${T}>`;
};
const Av = ({ m, cls = '' }) => html`<span class=${'av ' + cls} dangerouslySetInnerHTML=${{ __html: avatarHtml(m) }} />`;
const Raw = ({ h, cls = '' }) => html`<span class=${cls} dangerouslySetInnerHTML=${{ __html: h }} />`;
// Íconos: los del tema (trazo o imagen) si los trae; si no, los de siempre.
// El Arcade tiene los suyos, sacados del juego: la tortuga, el casco de Shredder y la caja de pizza.
const ICONOS_ARCADE = { cal: 'tortuga', sword: 'shredder', cube: 'pizza' };
const Icon = ({ k }) => { const t = TE.iconoDe(temaIA, k) || (!temaIA && ICONOS_ARCADE[k] ? { img: `temas/arcade/${ICONOS_ARCADE[k]}.png` } : null);
  return html`<svg viewBox="0 0 24 24" aria-hidden="true">${t?.img ? html`<image href=${t.img} width="24" height="24" preserveAspectRatio="xMidYMid meet" />` : html`<path d=${t?.d || icons[k]} fill-rule=${t || k === 'gear' || k === 'money' || k === 'cal' ? 'evenodd' : undefined} />`}</svg>`; };
const DAYS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const parseDay = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const fmtDay = s => { if (!s) return ''; const d = parseDay(s); return `${DAYS[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`; };
// Un día, o de un día a otro: 'vie 15 al dom 17/1'.
const fmtRango = (a, b) => !b || b === a ? fmtDay(a) : `${a.slice(0, 7) === b.slice(0, 7) ? fmtDay(a).split('/')[0] : fmtDay(a)} al ${fmtDay(b)}`;
const isoDay = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = () => isoDay(new Date());
const hhmm = t => { const d = new Date(t); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
const hace = t => { const m = Math.floor((Date.now() - t) / 6e4); return m < 1 ? 'recién' : m < 60 ? `hace ${m} min` : `hace ${Math.floor(m / 60)} h`; };
const horaDe = t => { const d = new Date(t), h = hhmm(t); return isoDay(d) === today() ? 'las ' + h : `${fmtDay(isoDay(d))} a las ${h}`; };
const nextSat = () => { const d = new Date(); d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7)); return isoDay(d); };
// Tema hecho con IA: la ficha de prueba de este aparato (luego, la del grupo).
let temaIA = null;
// Salida de emergencia: abrir la app con ?sintema apaga el tema en este aparato (hasta abrirla sin eso).
const sinTema = /[?&]sintema\b/.test(location.search);
const leerTemaIA = () => { if (sinTema) return null; try { const t = localStorage.getItem('cubo-tema-prueba'); return t ? TE.validar(t).ficha : null; } catch { return null; } };
// Tema propio: lo elige cada uno en Ajustes y queda en ese celu, hasta que el Admin o un mod cambia el del grupo.
const selloTema = S => `${S.settings.theme || 'arcade'}|${S.settings.theme_at || ''}`;
const temaPropio = S => { try { const p = JSON.parse(localStorage.getItem('cubo-tema-propio')); return p && (p.t === 'arcade' || LISTOS[p.t]) && (!S || p.sello === selloTema(S)) ? p.t : null; } catch { return null; } };
const elegirTema = (S, t) => { try { if (S && t !== (S.settings.theme || 'arcade')) localStorage.setItem('cubo-tema-propio', JSON.stringify({ t, sello: selloTema(S) })); else localStorage.removeItem('cubo-tema-propio'); } catch {} dispatchEvent(new Event('cubo-tema')); };
const temaDeTodos = t => api.upsert('settings', [{ key: 'theme', value: t }, { key: 'theme_at', value: Date.now() }]);
const txt = k => TE.textoDe(temaIA, k);
const pref = { get: (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
const KEYS = { aviso_prefs: ['member_id'], cumples: ['member_id'], date_votes: ['date_id', 'member_id'], signups: ['cubo_id', 'member_id'], cubo_venues: ['cubo_id', 'venue_id'], settings: ['key'] };
// Cucumple: el cubo en honor a quien cumple años (cubos.honor).
const honorDe = (S, c) => (c?.honor || []).filter(id => S.mem.has(id));
const nicksDe = (S, ids) => L.enLista(ids.map(id => S.mem.get(id)?.nick || '?'));
const nombreCubo = (S, c) => c.cucampo ? 'Cucampo' + (c.day ? ' ' + fmtRango(c.day, c.hasta) : '') : honorDe(S, c).length ? 'Cucumple de ' + nicksDe(S, honorDe(S, c)) : 'Cubo ' + (c.day ? fmtDay(c.day) : '');
const diaCucumple = (S, c) => honorDe(S, c).length > 0 && c.day && fmtDay(c.day); // el título ya no dice el día: va abajo
const COLLECTIONS = ['Cuoriginal', 'Cuchori', 'Cubreas', 'MTGO Vintage Cube (prueba)', 'LSVCube (prueba)', "wtwlf123's Cube (prueba)", 'AlphaFrog Vintage Cube (prueba)', 'The Pauper Cube (prueba)'];
const SCORES = [[2, 0], [2, 1], [1, 1], [1, 2], [0, 2]];
let toastFn = () => {};
// Estado del canal de tiempo real, para el indicador "EN VIVO".
const syncState = { ok: null, was: null, subs: new Set() };
// Versión de la app: tiene que ser la misma que en version.json (lo controla tests/version.test.mjs).
// 0.9.3 → el tercer número sube con arreglos, el segundo con cosas nuevas. La 1.0.0 es para cuando esté bien probada entre todos.
const VERSION = '0.32.0';
const masNueva = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number), i = x.findIndex((n, k) => n !== y[k]); return i >= 0 && x[i] > y[i]; };
// Aviso de versión nueva: compara el número propio con el publicado, al abrir, al volver a la pantalla y cada 15 minutos.
// (Las firmas de los archivos no sirven: cambian según qué servidor de GitHub conteste, aunque no se haya publicado nada.)
// Con mala señal el cartel espera (hasta un minuto) a que la nueva esté bajada: si no, tocarlo no cambiaría nada.
async function bajada(v) {
  const sw = navigator.serviceWorker?.controller, n = 'cubo-app-' + v;
  for (let i = 0; sw && i < 20; i++) {
    if (await caches.has(n) && await (await caches.open(n)).match('version.json')) return;
    if (i % 5 === 0) sw.postMessage({ bajar: true });
    await new Promise(r => setTimeout(r, 3000));
  }
}
function useNewVersion() {
  const [nv, setNv] = useState(null);
  useEffect(() => {
    const check = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const r = await fetch('version.json', { cache: 'no-store' }), n = r.ok && await r.json();
        if (n && /^\d+\.\d+\.\d+$/.test(n.version)) { const hay = masNueva(n.version, VERSION); if (hay) await bajada(n.version); setNv(hay ? n : null); }
      } catch {} // sin señal o respuesta rara: no se avisa nada
    };
    check(); const id = setInterval(check, 15 * 60e3); document.addEventListener('visibilitychange', check);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', check); };
  }, []);
  return nv;
}
function useSync() { const [ok, setOk] = useState(syncState.ok); useEffect(() => { syncState.subs.add(setOk); return () => syncState.subs.delete(setOk); }, []); return ok; }
const toast = (msg, bad) => { if (bad) play('error'); toastFn({ msg, bad, t: Date.now() }); };
// Acciones de botones: errores como aviso, y un segundo toque mientras la primera se guarda se ignora
// (evita sedes, gastos o cubos duplicados por doble toque).
// Releer todo de la base (después de acciones que borran mucho de una).
let reloadAll = async () => {};
const inFlight = new Set();
const run = fn => async (...a) => {
  const key = fn.toString() + '|' + a.map(x => x && typeof x === 'object' ? (x.id ?? (x.preventDefault ? 'ev' : JSON.stringify(x))) : String(x)).join('|');
  a.forEach(x => x?.preventDefault && x.type === 'submit' && x.preventDefault()); // nunca dejar que el form recargue la página
  if (inFlight.has(key)) return;
  inFlight.add(key);
  try { await fn(...a); } catch (e) { console.error(e); toast(e.message || String(e), true); } finally { inFlight.delete(key); }
};

// ---------- datos derivados ----------
// Lo que suma a la Copa un cubo cerrado en la app: en el desempate, cada uno por la parte que jugó.
const draftsDe = (D, c) => D.drafts.filter(d => d.cubo_id === c.id).sort((a, b) => a.n - b.n);
const filasCopa = (D, c) => {
  const p = L.participacion(draftsDe(D, c), D.matches);
  const fila = (id, result) => ({ member_id: id, result, participants: c.players, kind: c.category, ...(p.gente ? { peso: p.peso, parte: p.parte.get(id) ?? 1 } : {}) });
  return [fila(c.winner_id, 'ganador'), ...(c.finalist_id ? [fila(c.finalist_id, 'finalista')] : [])];
};
// ver: el cubo que se está mirando, si no es el de la portada.
function derive(D, userId, ver) {
  D = { ...D, cubos: D.cubos.filter(c => c.status !== 'propuesto' || c.day >= today()) }; // la propuesta que no salió no cuenta para nada
  const mem = new Map(D.members.map(m => [m.id, m]));
  const me = D.members.find(m => m.user_id === userId);
  const settings = Object.fromEntries(D.settings.map(s => [s.key, s.value]));
  const byNew = (a, b) => (b.created_at || '').localeCompare(a.created_at || '');
  // Puede haber varios cubos en pie, uno por día: en la portada va el que toca y con los boletos se pasa a los otros.
  const voy = id => D.signups.some(s => s.cubo_id === id && s.member_id === me?.id), van = new Map(); for (const s of D.signups) van.set(s.cubo_id, (van.get(s.cubo_id) || 0) + 1);
  const enPie = L.cubosEnPie(D.cubos, { hoy: today(), van: id => van.get(id) || 0, voy, yo: me?.id }), principal = enPie[0] || null;
  const cubo = ver && (enPie.find(c => c.id === ver) || D.cubos.find(c => c.id === ver && c.is_test && ['open', 'playing'].includes(c.status))) || principal;
  const campos = D.cubos.filter(c => c.status === 'cucampo').sort(byNew), campo = campos.find(c => !(c.hasta < today())) || null;
  const closed = D.cubos.filter(c => c.status === 'closed' && !c.is_test).sort((a, b) => (b.closed_at || '').localeCompare(a.closed_at || ''));
  // El cubo de un cucampo que no se jugó no se muestra, salvo que haya quedado algo cargado.
  const conAlgo = c => [...(D.expenses || []), ...(D.cubo_photos || [])].some(x => x.cubo_id === c.id);
  const cancelled = D.cubos.filter(c => c.status === 'cancelled' && !c.is_test && (!c.cucampo_id || conAlgo(c))).sort(byNew);
  const adminId = closed[0]?.winner_id || D.members.find(m => m.nick.toLowerCase() === String(settings.admin_nick || '').toLowerCase())?.id;
  const anotadosDe = id => D.signups.filter(s => s.cubo_id === id).sort((a, b) => a.created_at.localeCompare(b.created_at));
  const signups = cubo ? anotadosDe(cubo.id) : [];
  const stats = new Map();
  const bump = (id, k) => { if (!id) return; const s = stats.get(id) || { w: 0, f: 0 }; s[k]++; stats.set(id, s); };
  for (const h of D.hist_results || []) bump(h.member_id, h.result === 'ganador' ? 'w' : h.result === 'finalista' ? 'f' : 'x');
  for (const c of closed) { bump(c.winner_id, 'w'); if (c.finalist_id && c.finalist_id !== c.winner_id) bump(c.finalist_id, 'f'); }
  // Puntaje de la Liga eterna para el cartelito de cada jugador (vacío hasta que tenga partidas en la liga).
  let liga; const puntaje = id => { liga = liga || ligaDe(D); return String(liga.rows.find(r => r.id === id)?.r || ''); };
  const alias = new Map(signups.filter(s => s.alias).map(s => [s.member_id, s.alias]));
  const name = id => alias.get(id) || mem.get(id)?.nick;
  const year = new Date().getFullYear();
  const season = (D.seasons || []).find(x => x.year === year);
  const cupFromApp = closed.filter(c => (c.day || c.closed_at || '').startsWith(String(year))).flatMap(c => filasCopa(D, c));
  const cupLeader = L.cupRanking([...(D.hist_results || []).filter(h => h.season === year), ...cupFromApp]).filter(r => r.wins)[0] || null;
  const cup = { year, name: season?.name || 'Cucopa', leader: cupLeader };
  // Los anotados y también quien jugó algún draft aunque después se haya bajado (en un cucampo, en el cubo de cualquier día).
  const playersOf = id => [...new Set([...anotadosDe(id).map(s => s.member_id), ...D.drafts.filter(d => d.cubo_id === id || D.cubos.find(c => c.id === d.cubo_id)?.cucampo_id === id).flatMap(d => d.seats || [])])];
  // La cuenta de un cubo: cómo se divide y, en un cucampo, cuántos días y noches va cada uno (sin anotarse, los que jugó).
  const cuentaDe = c => {
    if (!c.cucampo || !c.day) return { reparto: c.reparto };
    const van = id => { const s = D.signups.find(x => x.cubo_id === c.id && x.member_id === id); return s ? L.diasQueVa(s, c) : D.cubos.filter(x => x.cucampo_id === c.id && x.status !== 'cancelled' && playersOf(x.id).includes(id)).map(x => x.day); };
    return { reparto: c.reparto, dias: id => van(id).length, noches: id => L.nochesDe(van(id)) };
  };
  // Gastos que quedaron sin saldar en cubos ya cerrados.
  const owed = new Map();
  const cuando = c => c.cucampo ? L.masDias(c.hasta, 2) : c.closed_at || ''; // el cucampo, arriba de sus cubos
  const pasados = [...closed, ...campos.filter(c => c.hasta < today())].sort((a, b) => cuando(b).localeCompare(cuando(a)));
  for (const c of [...pasados, ...cancelled]) {
    const ex = (D.expenses || []).filter(x => x.cubo_id === c.id); if (!ex.length) continue;
    const r = L.settle(ex, (D.settlements || []).filter(x => x.cubo_id === c.id), L.quienesPagan(playersOf(c.id), c.honor), 10, cuentaDe(c));
    if (r.transfers.length) owed.set(c.id, r);
  }
  // Deudas viejas en una sola lista (la más vieja primero) y cuánto arrastra cada uno.
  const oldDebts = [...owed].flatMap(([id, r]) => r.transfers.map(t => ({ ...t, cubo: [...pasados, ...cancelled].find(c => c.id === id) })))
    .sort((a, b) => (a.cubo.day || '').localeCompare(b.cubo.day || ''));
  const carry = new Map(); for (const t of oldDebts) carry.set(t.from, (carry.get(t.from) || 0) + t.amount);
  return { ...D, mem, me, settings, cubo, enPie, principal, campo, closed, pasados, cancelled, anotadosDe, adminId, cup, playersOf, cuentaDe, owed, oldDebts, carry, signups, alias, name, stats, puntaje, conSealed: L.sealedDe(D.drafts, D.matches), players: signups.map(s => s.member_id) };
}

// Aplica un cambio (llegado en vivo o recién escrito) sobre los datos.
function aplicar(D, table, p) {
  if (!D || !D[table]) return D;
  const keys = KEYS[table] || ['id'];
  const same = r => keys.every(k => r[k] === (p.old?.[k] ?? p.new?.[k]));
  const was = D[table].find(same);
  let rows = D[table].filter(r => !same(r));
  if (p.eventType !== 'DELETE') rows = [...rows, { ...was, ...p.new }];
  return { ...D, [table]: rows };
}

// ---------- app ----------
function App() {
  const [session, setSession] = useState(undefined);
  const [D, setD] = useState(null);
  const [corte, setCorte] = useState(null); // hora de los datos que se ven cuando el servidor no contesta
  const [route, setRoute] = useState(location.hash.slice(1) || 'cubo');
  const [mode, setMode] = useState(pref.get('cubo-mode', 'dark'));
  const [t, setToast] = useState(null);
  toastFn = setToast;

  useEffect(() => { const f = () => setRoute(location.hash.slice(1) || 'cubo'); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  useEffect(() => { if (t) { const id = setTimeout(() => setToast(null), 3500); return () => clearTimeout(id); } }, [t]);
  useEffect(() => {
    // Sin señal, Supabase no puede renovar la sesión y dice que no hay: mientras siga guardada en el aparato, vale.
    const poner = s => { const x = s || sesionGuardada(); if (!x) copia.borrar(); setSession(x); };
    const g = sesionGuardada(); if (g && copia.leer(g.user.id)) setSession(g); // abre al toque con la última copia
    sb.auth.getSession().then(({ data }) => poner(data.session)).catch(() => poner(null));
    const { data } = sb.auth.onAuthStateChange((_e, s) => poner(s));
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!session) { setD(null); setCorte(null); return; }
    const uid = session.user.id, c = copia.leer(uid);
    let live = true, hay = !!c, visto = c?.t || 0, pide = 0, otra, cortado = false, desde = 0, respaldo;
    const cortar = v => { cortado = v != null; setCorte(v); };
    // Cambios que llegan mientras se está leyendo todo: la lectura pudo salir antes de que existieran, así que se
    // aplican encima. Sin esto se perdían (un celu se quedó sin ver su partida y otro sorteó la ronda siguiente).
    let durante = [];
    if (c) setD({ ...c.d, viejo: true }); // hasta que conteste el servidor, "viejo": nada se dispara solo
    // Si el servidor no contesta en 5 segundos (o falla), se avisa que lo que se ve es lo último guardado y se reintenta.
    const load = async () => {
      const n = ++pide, lento = setTimeout(() => live && n === pide && hay && cortar(visto), 5000);
      clearTimeout(otra); clearTimeout(respaldo); durante = []; desde = Date.now();
      try {
        if (!await haySesion()) throw new Error('Sin conexión: probá de nuevo en un rato');
        const d = await loadAll();
        if (!live || n !== pide) return;
        hay = true; visto = Date.now(); setD(durante.reduce((x, a) => aplicar(x, ...a), d)); cortar(null);
      } catch (e) {
        if (!live || n !== pide) return;
        if (hay) cortar(visto); else toast(e.message, true);
        otra = setTimeout(load, 15e3);
      } finally { clearTimeout(lento); if (n === pide) desde = 0; }
    };
    // Al volver a la app pasan dos cosas juntas (se ve la pantalla y se cae el canal): alcanza con una lectura.
    // Si la que está en curso es de hace más de 2 segundos (el celu se durmió en el medio), se empieza otra.
    const releer = () => { if (Date.now() - desde > 2000) load(); };
    reloadAll = load;
    load();
    const apply = (table, p) => { durante.push([table, p]); setD(prev => aplicar(prev, table, p)); };
    onEcho(apply);
    // La señal se cortó con la app abierta: hasta recién lo de la pantalla estaba al día, así que vale la hora de ahora.
    const alDia = () => { if (syncState.ok) visto = Date.now(); };
    const seCorto = () => { alDia(); if (hay) cortar(visto); load(); };
    const unsub = subscribe(apply, ok => {
      // Si el canal se cayó y volvió (celu dormido, wifi), se relee todo para no perder cambios: de eso se encarga el último
      // paso ("load", cuando el canal ya manda los cambios). Si no llega en 4 segundos, o si está la franja de sin conexión, acá.
      // Al caerse también: si es que no hay conexión (wifi sin internet), la lectura falla y aparece la franja.
      if (ok && syncState.was === false) { clearTimeout(respaldo); if (cortado) load(); else respaldo = setTimeout(load, 4000); }
      if (live && !ok && syncState.was) { alDia(); releer(); }
      syncState.was = ok; syncState.ok = ok; syncState.subs.forEach(f => f(ok));
    }, load); // lo que cambió entre la primera lectura y este momento no llegó por el canal: se relee
    const onVis = () => document.visibilityState === 'visible' && releer();
    document.addEventListener('visibilitychange', onVis);
    addEventListener('online', load); addEventListener('offline', seCorto);
    return () => { live = false; clearTimeout(otra); clearTimeout(respaldo); unsub(); document.removeEventListener('visibilitychange', onVis); removeEventListener('online', load); removeEventListener('offline', seCorto); };
  }, [session?.user?.id]);

  // Se guarda la última copia cada vez que cambian los datos (no la que recién se leyó del aparato).
  useEffect(() => { if (!D || D.viejo || !session) return; const id = setTimeout(() => copia.guardar(session.user.id, D, Date.now()), 800); return () => clearTimeout(id); }, [D, session?.user?.id]);

  const [lv, setLv] = useState(0);
  useEffect(() => libre.sub(() => setLv(x => x + 1)), []);
  useEffect(() => DD.dd.sub(() => setLv(x => x + 1)), []);
  // Las partidas libres no vienen de la base: se suman las del celu (ver libre.js).
  // #cubo/ID y #ajustes/cubo/ID miran ese cubo. El resto de la app, el de la portada; salvo que se esté mirando uno de prueba o en juego.
  const [tab, arg, arg2] = route.split('/'), mirando = useRef(null), ver = tab === 'cubo' ? arg : tab === 'ajustes' && arg === 'cubo' ? arg2 : mirando.current;
  const S = useMemo(() => D && session ? derive({ ...D, matches: [...D.matches.filter(m => !m.is_free), ...libre.list()] }, session.user.id, ver) : null, [D, session, lv, ver]);
  if (tab === 'cubo') mirando.current = S?.cubo?.is_test || S?.cubo?.status === 'playing' ? S.cubo.id : null;
  const meId = S?.me?.id, nameRef = useRef(null); nameRef.current = S?.name;
  useEffect(() => { if (meId && S.me.status === 'active') libre.start(sb, meId, m => { toast(`${nameRef.current?.(m.by) || 'Alguien'} te armó una partida libre`); play('vs'); });
    if (meId && S.me.status === 'active') DD.dd.start(sb, meId, by => { toast(`${nameRef.current?.(by) || 'Alguien'} armó una mesa de Daditos`); play('coin'); }); }, [meId]);
  const myStatus = S?.me?.status;
  // Cucampo: el cubo de cada día se abre solo, desde el primer celu que lo ve (la base se fija que sea uno). Sin señal, reintenta.
  const abrir = S && !D.viejo && myStatus === 'active' ? L.campoAlDia(D.cubos, today()) : null;
  useEffect(() => {
    if (!abrir) return;
    let t; const pedir = () => { t = setTimeout(() => api.rpc('cucampo_al_dia', { p_cucampo: abrir }).catch(() => { t = setTimeout(pedir, 20e3); }), 500 + Math.random() * 1500); };
    pedir(); return () => clearTimeout(t);
  }, [abrir, abrir && today()]);
  const wasStatus = useRef(myStatus);
  useEffect(() => { if (wasStatus.current && wasStatus.current !== 'active' && myStatus === 'active') reloadAll(); wasStatus.current = myStatus; }, [myStatus]);
  const [tour, setTour] = useState(() => pref.get('cubo-tour', '') !== 'visto');
  useEffect(() => { const ver = () => setTour(true); addEventListener('cubo-tour', ver); return () => removeEventListener('cubo-tour', ver); }, []);
  // Tema: la prueba de este aparato (si hay) o el tema hecho con IA que eligió el grupo.
  const [prueba, setPrueba] = useState(leerTemaIA), [, setPropio] = useState(0);
  useEffect(() => { const f = () => { setPrueba(leerTemaIA()); setPropio(x => x + 1); }; addEventListener('cubo-tema', f); return () => removeEventListener('cubo-tema', f); }, []);
  // El propio de este celu o el del grupo: uno de los que vienen con la app (settings theme = 'starcraft'…) o uno pegado a mano (theme = 'ia').
  const propio = temaPropio(S), th = propio || S?.settings?.theme;
  useEffect(() => { if (S && !D.viejo && !propio) elegirTema(null); }, [S && selloTema(S)]); // cambió el del grupo: el propio se olvida
  const fichaGrupo = th === 'ia' ? S?.settings?.tema_ia : LISTOS[th]?.ficha || null;
  const grupo = useMemo(() => !sinTema && fichaGrupo ? TE.validar(fichaGrupo).ficha : null, [fichaGrupo]);
  const tema = prueba || grupo;
  temaIA = tema;
  useEffect(() => TE.aplicar(tema), [tema]);
  // Los avatares con el dibujo del tema, si trae uno (se baja solo con ese tema puesto). El Arcade tiene las tortugas.
  const [dibujos, setDibujos] = useState({}), av = tema ? tema.avatares : 'tortugas';
  useEffect(() => { if (av && !dibujos[av]) import(`./avatares-${av}.js`).then(async m => { await m.listo; return m; }).then(m => setDibujos(d => ({ ...d, [av]: m })), () => setDibujos(d => ({ ...d, [av]: null }))); }, [av]);
  setDibujo(av ? av in dibujos ? dibujos[av] : SIN_DIBUJO : null);
  const skin = tema?.base || 'arcade';
  const sec = { cubo: 'iasejuega', historial: 'iasejuega', cucampo: 'iasejuega', torneo: 'partida', partida: 'partida', daditos: 'partida', pool: 'cubo', cartas: 'cubo' }[tab || 'cubo'];
  setSonidosTema(TE.sonidosDe(tema, sec));
  const newVer = useNewVersion();
  const shell = body => html`<div class=${'app' + (tema ? '' : ' a89')} data-skin=${skin} data-mode=${mode} data-tema=${tema ? 'ia' : undefined} data-sec=${sec}>${corte != null && html`<div class="sincon" role="status"><span>Sin conexión · ves lo de ${horaDe(corte)}</span><button onClick=${() => reloadAll()}>Reintentar</button></div>`}${body}${newVer && html`<button class="newver" onClick=${() => location.reload()}>✨ Versión ${newVer.version}${newVer.trae ? ': ' + newVer.trae : ''} · <u>tocá para actualizar</u></button>`}${t && html`<div class=${'toast ' + (t.bad ? 'bad' : '')} role="status" onClick=${() => setToast(null)}>${t.msg}</div>`}</div>`;

  if (session === undefined) return shell(html`<div class="center"><p class="lbl">Cargando…</p><${Lento} /></div>`);
  if (!session) return shell(html`<${Login} />`);
  if (!S) return shell(html`<div class="center"><p class="lbl">Cargando el cubo…</p><${Lento} /></div>`);
  if (!S.me) return shell(html`<${Claim} />`);
  if (S.me.status !== 'active') return shell(html`<${Pending} me=${S.me} />`);

  const pend = S.members.filter(m => m.status === 'pending').length;
  const VIEWS = { cubo: CuboTab, torneo: TorneoTab, partida: PartidaTab, pool: PoolTab, cartas: PoolTab, copa: CopaTab, gente: GenteTab, ajustes: AjustesRuta, historial: HistTab, cucampo: CampoTab, daditos: DaditosTab };
  const view = VIEWS[tab] || CuboTab;
  const cur = { cartas: 'pool', partida: 'torneo', historial: 'cubo', cucampo: 'cubo', daditos: 'torneo' }[tab] || (VIEWS[tab] ? tab : 'cubo');
  barS = { S, pend, cur };
  const { n: mesas, dice } = tab === 'daditos' ? {} : ddAviso(S.me.id); // en Daditos ya se está viendo
  return shell(html`
    <${view} S=${S} arg=${arg} mode=${mode} setMode=${m => { setMode(m); pref.set('cubo-mode', m); }} />
    <${Overlays} S=${S} />
    ${tour ? html`<${Tour} onClose=${() => setTour(false)} />` : prueba ? !(tab === 'ajustes' && arg === 'tema') && html`<div class="probando" role="status"><span>🎨 Probando <b>${prueba.nombre}</b></span><a href="#ajustes/tema">Editar</a><button onClick=${() => probarTema(null)}>Quitar</button></div>`
      : html`<${Cartel} S=${S} jugando=${tab === 'partida' || tab === 'daditos'} pide=${tab === 'cubo' || tab === 'torneo' || !VIEWS[tab]} />`}
    <nav class="tabs">${[['cubo', 'cal', 'iasejuega'], ['torneo', 'sword', 'Partida'], ['pool', 'cube', 'Cubo']].map(([r, k, l]) =>
      html`<a href=${'#' + r} class=${cur === r ? 'on' : ''} aria-current=${cur === r ? 'page' : undefined}><${Icon} k=${k} />${TE.pestanaDe(temaIA, { cubo: 'iasejuega', torneo: 'partida', pool: 'cubo' }[r], l)}${r === 'torneo' && mesas > 0 && html`<b class="dot" role="img" aria-label=${dice}>${mesas}</b>`}</a>`)}</nav>`);
}

// Banner de arriba: título, accesos (copa, gente, ajustes) y la cinta con el Admin y la copa del año.
let barS = null;
const Bar = ({ title, sub, chip }) => {
  const b = barS, S = b?.S;
  const admin = S && S.mem.get(S.adminId), lead = S?.cup.leader;
  return html`<header class="bar">
  ${fondoDe(S) ? html`<span class="sky"><img src=${fondoDe(S)} alt="" /></span>` : !temaIA ? html`<span class="sky" />` : html`<span class="sky city" style=${{ backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(conNs(skySvg(document.querySelector('.app')?.dataset.mode === 'light')))}")` }} />`}
  <div class="bart"><h2 class="fit" style=${{ '--n': Math.max(8, String(title).length) }}>${title}</h2><div class="barsub">${sub && html`<small>${sub}</small>`}${chip}</div></div>
  ${S && html`<nav class="barico" aria-label="Accesos">
    <a href="#copa" class=${b.cur === 'copa' ? 'on' : ''} aria-label="Copa anual"><${Icon} k="cup" /></a>
    <a href="#gente" class=${b.cur === 'gente' ? 'on' : ''} aria-label=${'Gente' + (b.pend ? `, ${b.pend} para aprobar` : '')}><${Icon} k="people" />${b.pend > 0 && html`<b class="dot">${b.pend}</b>`}</a>
    <a href="#ajustes" class=${b.cur === 'ajustes' ? 'on' : ''} aria-label="Ajustes"><${Icon} k="gear" /></a></nav>`}
  ${S && html`<a class="ticker" href="#copa">
    ${admin && html`<span class="tk-ad" title="Admin del cubo"><small>♛<em> ADMIN</em></small><${Av} m=${admin} /><b>${admin.nick}</b></span>`}
    ${S.cubo && html`<span class="tk-sup" title="Anotados al cubo"><small>SUMINISTRO</small><b class=${S.players.length >= 8 ? 'full' : ''}>${S.players.length}/8</b></span>`}
    <span class="tk-cp" title=${'Copa ' + S.cup.year}><${Raw} h=${trophySvg} cls="tk-cup" /><small>${S.cup.name}</small><b>${lead ? `1° ${S.mem.get(lead.id)?.nick} (${lead.wins})` : 'arranca'}</b></span>
    <i aria-hidden="true">›</i></a>`}
</header>`;
};

// ---------- ingreso ----------
function Login() {
  const [nicks, setNicks] = useState(null);
  const [pick, setPick] = useState(null);
  const [newNick, setNewNick] = useState('');
  const [parece, setParece] = useState(null); // { n: apodo nuevo, ex: ficha del que se parece }
  const [pin, setPinS] = useState(''), pinR = useRef('');
  const setPin = v => { pinR.current = v; setPinS(v); }; // el teclado puede apretar más rápido de lo que se dibuja
  const [first, setFirst] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => { publicNicks().then(setNicks).catch(e => setErr(/fetch|load failed|network/i.test(e.message) ? 'Sin conexión: probá de nuevo en un rato' : e.message)); }, []);
  const press = async d => {
    setErr('');
    const ya = pinR.current; if (d !== 'del' && ya.length >= 4) return;
    const p = d === 'del' ? ya.slice(0, -1) : ya + d;
    setPin(p); play('up');
    if (p.length < 4) return;
    const mine = pref.get('cubo-device', ''), sigue = nicks?.some(n => n.claimed && n.nick.toLowerCase() === mine.toLowerCase()); // si a ese apodo lo borraron, el celu queda libre
    if (!pick.claimed && sigue && mine.toLowerCase() !== pick.nick.toLowerCase()) { setErr(`Este celu ya es de ${mine}. Cada uno se registra desde su propio celu.`); setPin(''); play('down'); return; }
    if (!pick.claimed && first === null) { setFirst(p); setPin(''); return; }
    if (!pick.claimed && first !== p) { setErr('Los PIN no coinciden. Probá de nuevo.'); setFirst(null); setPin(''); return; }
    setBusy(true);
    try { await login(pick.nick, p, pick.claimed); if (!pick.claimed || !pref.get('cubo-device', '')) pref.set('cubo-device', pick.nick); play('coin'); location.reload(); return; }
    catch (e) { setErr(e.message); setPin(''); play('down'); }
    setBusy(false);
  };
  const volver = () => { setPick(null); setPin(''); setFirst(null); setErr(''); };
  // En la compu: números de arriba o del teclado numérico, Retroceso/Supr para borrar, Escape para volver.
  const [hit, setHit] = useState(null);
  useEffect(() => {
    if (!pick) return;
    const tecla = e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,textarea')) return;
      const num = /^Numpad([0-9])$/.exec(e.code); // teclado numérico, con o sin Bloq Num
      const d = num ? num[1] : /^[0-9]$/.test(e.key) ? e.key : e.key === 'Backspace' || e.key === 'Delete' ? 'del' : null;
      if (e.key === 'Escape') { e.preventDefault(); volver(); return; }
      if (!d || busy) return;
      e.preventDefault(); setHit(d); setTimeout(() => setHit(h => h === d ? null : h), 120); press(d);
    };
    document.addEventListener('keydown', tecla); return () => document.removeEventListener('keydown', tecla);
  });
  if (pick) return html`<${Bar} title=${pick.nick} sub=${pick.claimed ? 'Ingresá tu PIN' : first === null ? 'Elegí un PIN de 4 números' : 'Repetí el PIN'} chip=${html`<button class="crown" onClick=${volver}>Volver</button>`} />
    <div class="body center">
      <div class="plbig"><${Panel} m=${pick} i=${0} top=${pick.nick} sub=${pick.claimed ? txt('jugador_listo') : txt('nuevo_retador')} sel /></div>
      <div class="pinbox">${[0, 1, 2, 3].map(i => html`<span class=${i < pin.length ? 'on' : ''}></span>`)}</div>
      ${err && html`<p class="err">${err}</p>`}
      <div class="pad">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map(d => d === '' ? html`<span></span>` :
        html`<button type="button" class=${hit === d ? 'hit' : ''} disabled=${busy} onClick=${() => press(d)} aria-label=${d === 'del' ? 'Borrar' : d}>${d === 'del' ? '⌫' : d}</button>`)}</div>
      ${!pick.claimed && html`<p class="hint">Con este apodo y PIN vas a entrar siempre. Alguien del grupo te tiene que aprobar.</p>`}
    </div>`;
  return html`<${Bar} title="App del Cubo" />
    <div class="hud"><span class="up">1UP</span><span>CUBO ${new Date().getFullYear()}</span><span class="cr">CREDIT ${nicks ? nicks.filter(n => n.claimed).length : 0}</span></div>
    <div class="body">
      ${err && html`<p class="err">${err}</p>`}
      ${!nicks ? html`<p class="lbl">Cargando…</p>` : html`<h1 class="sel-t">${txt('elegi_cubero')}</h1><div class="plgrid">${nicks.map((n, i) => html`
        <${Panel} m=${n} i=${i} top=${n.nick} sub=${n.claimed ? txt('press_start') : txt('insert_coin')} free=${!n.claimed} onClick=${() => { setPick(n); play('coin'); }} />`)}</div>`}
      <form class="newnick" onSubmit=${e => { e.preventDefault(); const n = newNick.trim(); if (n.length < 2) return; const ex = nicks?.find(x => x.nick.toLowerCase() === n.toLowerCase());
        const sim = !ex && L.nickClash(n, (nicks || []).map(x => x.nick)); if (sim) { setErr(`"${n}" se parece demasiado a ${sim}. Elegí otro apodo.`); play('down'); return; }
        if (!L.normNick(n) || !/\p{L}/u.test(n)) { setErr('El apodo tiene que tener letras.'); return; }
        const par = !ex && L.nickParecido(n, (nicks || []).map(x => x.nick));
        if (par) { setParece({ n, ex: nicks.find(x => x.nick === par) }); play('ding'); return; }
        setPick(ex || { nick: n, claimed: false }); }}>
        <label class="lbl" for="nn">¿No estás en la lista?</label>
        <div class="row2"><input id="nn" maxlength="20" placeholder="Tu apodo" value=${newNick} onInput=${e => { setNewNick(e.target.value); setParece(null); }} /><button class="btn" type="submit">Soy nuevo</button></div>
      </form>
      ${parece && html`<div class="parece card" role="alert" ref=${el => el && !el.dataset.visto && (el.dataset.visto = 1, el.scrollIntoView({ block: 'end', behavior: 'smooth' }))}>
        <p>¿Sos <b>${parece.ex.nick}</b>? Si ya estás en la lista, tocá tu nombre.</p>
        <div class="row2"><button class="btn" onClick=${() => { setPick(parece.ex); setParece(null); play('coin'); }}>Sí, soy ${parece.ex.nick}</button>
        <button class="btn ghost" onClick=${() => { setPick({ nick: parece.n, claimed: false }); setParece(null); play('coin'); }}>No, soy otra persona</button></div>
      </div>`}
    </div>`;
}

function Claim() {
  const [n, setN] = useState('');
  const go = run(async e => { e.preventDefault(); await api.rpc('claim_member', { p_nick: n.trim() }); location.reload(); });
  return html`<${Bar} title="Tu apodo" sub="Falta elegir con qué nombre aparecés" chip=${''} />
    <form class="body form" onSubmit=${go}><label class="lbl" for="cn">Apodo</label><input id="cn" maxlength="20" value=${n} onInput=${e => setN(e.target.value)} />
      <button class="btn" type="submit">Listo</button><button type="button" class="btn ghost" onClick=${logout}>Salir</button></form>`;
}

function Pending({ me }) {
  return html`<${Bar} title=${'Hola ' + me.nick} sub="Esperando aprobación" chip=${''} />
    <div class="body center"><${Av} m=${me} cls="big" />
      <p class="ready">${me.status === 'inactive' ? 'Cuenta desactivada' : txt('insert_coin') + '…'}</p>
      <p>Cualquier miembro del grupo te puede aprobar desde la pestaña Gente. Esta pantalla se actualiza sola.</p>
      <button class="btn ghost" onClick=${logout}>Salir</button></div>`;
}

// ---------- AVATAR ----------
// Achica la imagen para que suba rápido (lado mayor 640 px), sin pixelarla ni recortarla.
async function shrink(file, max = 640, jpg = false) {
  let img;
  try { img = await createImageBitmap(file); }
  catch { throw new Error('No pude abrir esa foto' + (/heic|heif/i.test(file.type + file.name) ? ' (formato HEIC del iPhone): en Ajustes > Cámara > Formatos elegí "Más compatible", o mandá una captura' : '')); }
  const k = Math.min(1, max / Math.max(img.width, img.height));
  if (k === 1 && file.size < 400e3 && /^image\/(jpeg|png|webp|gif)$/.test(file.type)) return file;
  const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height);
  const png = !jpg && (file.type === 'image/png' || file.type === 'image/gif');
  return new Promise(r => c.toBlob(bl => r(new File([bl], png ? 'avatar.png' : 'avatar.jpg', { type: png ? 'image/png' : 'image/jpeg' })), png ? 'image/png' : 'image/jpeg', 0.88));
}

// Si el tema trae sus propios avatares se elige eso (se guarda aparte, en avatar.tn o en la clave que diga el dibujo).
// Arriba se elige qué se ve: el avatar o cualquiera de las imágenes que ya subió. Ninguna se pierde al cambiar.
const AvatarEditor = p => html`<${AvatarEditor1} key=${dibujoPropio() ? dibujoPropio().CLAVE || 'tn' : 'cubero'} ...${p} />`;
function AvatarEditor1({ m, onClose }) {
  const D = dibujoPropio(), R = D?.RASGOS || TRAITS;
  const [t, setT] = useState(D ? D.rasgos(m) : traitsOf(m));
  const cap = !D && TRAITS.hair.opts[t.hair].startsWith('gorra'), avatar = D ? { ...m.avatar, [D.CLAVE || 'tn']: t } : t;
  const [subidas, setSubidas] = useState([]), imgs = m.avatar_url && !subidas.includes(m.avatar_url) ? [m.avatar_url, ...subidas] : subidas;
  useEffect(() => { api.imagenesDe(m.id).then(setSubidas).catch(() => {}); }, [m.id]);
  const usar = run(async url => { if (url === (m.avatar_url || null)) return; await api.update('members', { id: m.id }, { avatar_url: url }); play('coin'); });
  const keys = D ? D.claves?.(t) || Object.keys(R) : ['hair', 'hc', 'skin', 'beard', 'eyes', ...(cap ? ['cap'] : ['band']), 'shirt', 'sc', 'prop', 'bg'];
  const len = k => (R[k].opts || R[k].colors).length;
  const step = (k, d) => { setT({ ...t, [k]: (t[k] + d + len(k)) % len(k) }); play('up'); };
  const save = run(async () => { await api.update('members', { id: m.id }, { avatar, avatar_url: null }); toast('Cubero guardado'); play('coin'); onClose(); });
  const upload = run(async e => {
    let f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
    if (!f.type.startsWith('image/')) throw new Error('Eso no es una imagen');
    f = await shrink(f);
    const url = await api.uploadAvatar(m.id, f); setSubidas(l => [url, ...l]); await api.update('members', { id: m.id }, { avatar_url: url }); toast('Imagen puesta'); play('coin');
  });
  return html`<div class="card avedit">
    <div class="fondos avimgs">
      <span class=${'fo' + (m.avatar_url ? '' : ' on')}><button type="button" aria-pressed=${!m.avatar_url} aria-label="Usar el avatar" onClick=${() => usar(null)}><span dangerouslySetInnerHTML=${{ __html: avatarHtml({ nick: m.nick, avatar: m.avatar }) }} /></button></span>
      ${imgs.map((u, i) => html`<span key=${u} class=${'fo' + (m.avatar_url === u ? ' on' : '')}><button type="button" aria-pressed=${m.avatar_url === u} aria-label=${'Usar la imagen ' + (i + 1)} onClick=${() => usar(u)}><img src=${u} alt="" loading="lazy" /></button></span>`)}
      <label class="fo fadd" for=${'up-' + m.id}>+ Imagen</label><input id=${'up-' + m.id} type="file" accept="image/*" hidden onChange=${upload} />
    </div>
    <div class="avprev"><div class="plbig"><${Panel} m=${{ nick: m.nick, avatar }} i=${D ? 0 : t.bg} top=${m.nick} sub="PLAYER SELECT" sel /></div><span class="av big" dangerouslySetInnerHTML=${{ __html: avatarHtml({ nick: m.nick, avatar }) }} /></div>
    <div class="traits">${keys.map(k => { const T = R[k], col = T.colors ? T.colors[t[k]] : undefined;
      return html`<div class="trait"><span class="tl">${T.label}</span><button type="button" aria-label=${T.label + ': anterior'} onClick=${() => step(k, -1)}>◀</button>
        <span class="tv">${col ? html`<i style=${'background:' + col}></i>` : col === null ? T.nulo || 'nada' : T.opts[t[k]]}</span>
        <button type="button" aria-label=${T.label + ': siguiente'} onClick=${() => step(k, 1)}>▶</button></div>`; })}</div>
    <div class="row2"><button class="btn ghost" onClick=${() => { setT(D ? D.alAzar() : { ...t, ...defaultTraits(m.nick + Math.random()) }); play('up'); }}>Al azar</button><button class="btn" onClick=${save}>Guardar cubero</button></div>
    <button class="link" onClick=${onClose}>Cerrar</button>
  </div>`;
}

// ---------- CARTAS ----------
const CATS = [['White', 'Blanco', '#f4f1e8'], ['Blue', 'Azul', '#21a1d8'], ['Black', 'Negro', '#3a3a3a'], ['Red', 'Rojo', '#e0322b'], ['Green', 'Verde', '#3fa34d'],
  ['Multicolored', 'Multicolor', '#d9a441'], ['Hybrid', 'Híbrido', '#b59cff'], ['Colorless', 'Incoloro', '#9a9a9a'], ['Lands', 'Tierras', '#8a5a2b']];
const POWER9 = ['Black Lotus', 'Ancestral Recall', 'Time Walk', 'Timetwister', 'Mox Pearl', 'Mox Sapphire', 'Mox Jet', 'Mox Ruby', 'Mox Emerald'];
const cardImg = (id, size = 'small') => `https://cards.scryfall.io/${size}/front/${id[0]}/${id[1]}/${id}.jpg`;
const cubeCache = {};
const loadJson = u => (cubeCache[u] ||= fetch(u).then(r => { if (!r.ok) throw new Error('No se pudo cargar ' + u); return r.json(); }));

// ---------- desplegable con la estética del tema (en vez del <select> del sistema) ----------
// Al cerrar a mano deshacemos el paso de historial que pusimos al abrir; ese "atrás" lo tragamos acá
// para que no le llegue al próximo desplegable o ficha que se abra enseguida.
let tragar = 0;
addEventListener('popstate', e => { if (tragar > 0) { tragar--; e.stopImmediatePropagation(); } });
const deshacerPaso = k => { if (history.state?.[k]) { tragar++; history.back(); } };
// Se cierra tocando afuera, con Escape o con el botón de atrás del celu.
// Capa: dibuja algo fuera de su contenedor (dentro de .app, para que tome los colores del tema),
// así ninguna barra o tarjeta con su propia capa lo tapa ni lo recorta.
function Capa({ children }) {
  const el = useRef(null); // de una (layout): lo que se escribe adentro se ve en el momento
  useLayoutEffect(() => { const d = document.createElement('div'); (document.querySelector('.app') || document.body).appendChild(d); el.current = d; return () => { render(null, d); d.remove(); }; }, []);
  useLayoutEffect(() => { if (el.current) render(children, el.current); });
  return null;
}

function Desplegable({ id, label, value, options, onChange, placeholder = 'Elegí…', cls = '' }) {
  const [pos, setPos] = useState(null), ref = useRef(null), lista = useRef(null);
  const open = !!pos, igual = o => String(o.v) === String(value ?? '');
  const abrir = () => {
    // La lista flota (fixed) para que ningún contenedor la recorte; si no entra abajo, se abre para arriba.
    const r = ref.current.getBoundingClientRect(), alto = Math.min(innerHeight * .55, 360), pie = document.querySelector('.tabs')?.getBoundingClientRect().top ?? innerHeight, abajo = Math.min(innerHeight, pie) - r.bottom - 8;
    const w = Math.max(r.width, 200), left = Math.max(8, Math.min(r.left, innerWidth - w - 8));
    setPos(abajo >= Math.min(alto, 180) || abajo >= r.top ? { left, width: w, top: r.bottom + 4, maxHeight: Math.min(alto, abajo) } : { left, width: w, bottom: innerHeight - r.top + 4, maxHeight: Math.min(alto, r.top - 8) });
  };
  useEffect(() => {
    if (!open) return;
    const fuera = e => { if (!ref.current?.contains(e.target) && !lista.current?.contains(e.target)) setPos(null); };
    const scroll = e => { if (!lista.current?.contains(e.target)) setPos(null); };
    const tecla = e => {
      if (e.key === 'Escape') { setPos(null); ref.current?.querySelector('.desp-b')?.focus(); return; }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault(); const bs = [...lista.current.querySelectorAll('button:not(:disabled)')], k = bs.indexOf(document.activeElement);
      bs[(k + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length]?.focus();
    };
    const atras = () => setPos(null);
    history.pushState({ desp: 1 }, ''); addEventListener('popstate', atras);
    document.addEventListener('pointerdown', fuera); document.addEventListener('keydown', tecla); document.addEventListener('scroll', scroll, true);
    const sel = lista.current?.querySelector('[aria-selected=true] button') || lista.current?.querySelector('button:not(:disabled)');
    sel?.scrollIntoView({ block: 'nearest' }); sel?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener('pointerdown', fuera); document.removeEventListener('keydown', tecla); document.removeEventListener('scroll', scroll, true);
      removeEventListener('popstate', atras); deshacerPaso('desp');
    };
  }, [open]);
  const cur = options.find(o => igual(o) && o.v !== '');
  return html`<div class=${'desp ' + cls + (open ? ' open' : '')} ref=${ref}>
    <button type="button" id=${id} class="desp-b" aria-haspopup="listbox" aria-expanded=${open} aria-label=${label} onClick=${() => open ? setPos(null) : abrir()}>
      ${cur ? html`<span class="desp-v">${cur.av && html`<${Av} m=${cur.av} />`}<b>${cur.l}</b></span>` : html`<span class="desp-v mute">${placeholder}</span>`}<i aria-hidden="true">▾</i></button>
    ${open && html`<${Capa}><ul class="desp-l" role="listbox" aria-label=${label} ref=${lista} style=${pos}>${options.map(o => html`<li role="option" aria-selected=${igual(o)}>
      <button type="button" disabled=${o.off} onClick=${() => { setPos(null); if (!igual(o)) onChange(o.v); play('tick'); }}>${o.av && html`<${Av} m=${o.av} />`}<span><b>${o.l}</b>${o.sub && html`<small>${o.sub}</small>`}</span></button></li>`)}</ul><//>`}
  </div>`;
}

// ---------- ficha de carta: todo oficial (Scryfall), nada escrito a mano ----------
const CRUZ = html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="3" stroke-linecap="square" /></svg>`;
const GIRAR = html`<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 4V1L8 5l4 4V6a6 6 0 0 1 6 6c0 1-.25 1.97-.7 2.8l1.46 1.46A7.95 7.95 0 0 0 20 12a8 8 0 0 0-8-8zm0 14a6 6 0 0 1-6-6c0-1 .25-1.97.7-2.8L5.24 7.74A7.95 7.95 0 0 0 4 12a8 8 0 0 0 8 8v3l4-4-4-4v3z"/></svg>`;
const imgCara = (id, atras, size = 'normal') => `https://cards.scryfall.io/${size}/${atras ? 'back' : 'front'}/${id[0]}/${id[1]}/${id}.jpg`;
const Oracle = ({ caras, nombre }) => html`${caras.map(f => html`<div class="fo-cara">${(nombre || caras.length > 1) && html`<b>${f.n}</b>`}<small class="mute">${f.t}${f.m ? ' · ' + f.m : ''}</small>
  ${f.o.split('\n').map(l => html`<p>${l}</p>`)}</div>`)}`;

function Mazmorra({ d }) {
  const k = 'cubo-mazmorra:' + d.n, ss = FI.salas(d.f[0].o);
  const [en, setEn] = useState(pref.get(k, ''));
  const marcar = n => { setEn(n); pref.set(k, n); play('tick'); };
  const actual = ss.find(s => s.n === en), sig = new Set(actual ? actual.sig : [ss[0]?.n]);
  const niveles = [...new Set(ss.map(s => s.nivel))].map(n => ss.filter(s => s.nivel === n));
  const otra = d.f[1]; // Undercity // The Initiative: la otra cara explica la iniciativa
  return html`<div class="mazm">
    <p class="mazm-t"><b>${d.f[0].n}</b> <a class="mute" href=${d.u} target="_blank" rel="noopener">Scryfall ↗</a></p>
    ${otra && html`<div class="card fo-ayuda"><${Oracle} caras=${[otra]} nombre /></div>`}
    ${d.f[0].o.split('\n').filter(l => !/ — /.test(l)).map(l => html`<p class="mute">${l}</p>`)}
    <p class="hint">${actual ? `Estás en ${actual.n}. ${actual.sig.length ? 'Las que siguen están marcadas.' : 'Es la última sala: la mazmorra se completa.'}` : 'Tocá la sala en la que estás (queda guardado en este celu).'}</p>
    ${niveles.map(fila => html`<div class="mazm-fila">${fila.map(s => html`<button class=${'sala' + (s.n === en ? ' en' : '') + (sig.has(s.n) ? ' sig' : '')} aria-pressed=${s.n === en} onClick=${() => marcar(s.n)}>
      <b>${s.n}</b><small>${s.t}</small></button>`)}</div>`)}
    ${en && html`<button class="link small" onClick=${() => marcar('')}>Empezar de nuevo</button>`}
  </div>`;
}

function Rulings({ id }) {
  const [r, setR] = useState(null), [err, setErr] = useState(null);
  useEffect(() => { let ok = true; setR(null); setErr(null); FI.rulings(id).then(x => ok && setR(x)).catch(e => ok && setErr(e.message)); return () => { ok = false; }; }, [id]);
  if (err) return html`<p class="hint">No se pudieron traer (¿sin internet?). Probá de nuevo en un rato.</p>`;
  if (!r) return html`<p class="hint">Trayendo rulings…</p>`;
  if (!r.length) return html`<p class="hint">Esta carta no tiene rulings oficiales.</p>`;
  return html`<ul class="rul">${r.map(x => html`<li><small class="mute">${x.d}${x.s === 'wotc' ? ' · Wizards' : ' · Scryfall'}</small><p>${x.c}</p></li>`)}</ul>`;
}

const esCache = new Map();
function TextoEs({ n }) {
  const [t, setT] = useState(esCache.get(n));
  useEffect(() => { if (t !== undefined) return; let ok = true; FI.textoEs(n).then(x => { esCache.set(n, x); ok && setT(x); }).catch(() => ok && setT(false)); return () => { ok = false; }; }, [n]);
  if (t === undefined) return html`<p class="hint">Buscando la impresión en castellano…</p>`;
  if (!t) return html`<p class="hint">${t === null ? 'Esta carta no tiene impresión en castellano con texto.' : 'No se pudo traer (¿sin internet?).'}</p>`;
  return html`<div class="card fo-es"><small class="mute">Impreso en ${t.set}. Puede estar desactualizado: el que vale es el texto Oracle.</small><${Oracle} caras=${t.caras} /></div>`;
}

function Ficha({ id, nombre, ficha, ayudas, onClose }) {
  const [atras, setAtras] = useState(false), [sub, setSub] = useState(null), subR = useRef(null);
  subR.current = sub;
  useEffect(() => { setAtras(false); }, [id]);
  useEffect(() => {
    // Con una sub-ficha abierta, el "atrás" del celu cierra sólo la de arriba.
    history.pushState({ ficha: 1 }, ''); const atrasF = () => { if (!subR.current) onClose(); }; addEventListener('popstate', atrasF);
    return () => { removeEventListener('popstate', atrasF); deshacerPaso('ficha'); };
  }, []);
  const [lang, setLang] = useState('en');
  const girar = () => { setAtras(!atras); play('up'); };
  const rel = (ficha?.r || []).map(r => [r, ayudas?.[r]]).filter(([, a]) => a && !/Dungeon/.test(a.f[0].t));
  const mazs = FI.mazmorrasDe(ficha, ayudas);
  if (sub) return html`<${Ficha} id=${sub} nombre=${ayudas[sub].n} ficha=${{ ...ayudas[sub], k: [], r: [] }} ayudas=${ayudas} onClose=${() => setSub(null)} />`;
  return html`<div class="ficha" role="dialog" aria-label=${'Carta ' + nombre}>
    <div class="ficha-h"><b>${nombre}</b><button class="cerrar" onClick=${onClose} aria-label="Cerrar">${CRUZ}</button></div>
    <div class="ficha-c">
      <div class="ficha-cara">
        <img class=${'ficha-img' + (atras ? ' atras' : '')} src=${imgCara(id, atras)} alt=${nombre + (atras ? ' (dorso)' : '')} onClick=${ficha?.d ? girar : undefined} />
        ${ficha?.d && html`<button class="girar" onClick=${girar} aria-label=${atras ? 'Ver el frente' : 'Ver el dorso'} title=${atras ? 'Ver el frente' : 'Ver el dorso'}>${GIRAR}</button>`}
      </div>
      ${!ficha ? html`<p class="hint">Cargando la ficha…</p>` : html`
        <h4 class="sec">Texto</h4>
        <div class="seg2 idioma" role="group" aria-label="Idioma del texto">
          <button aria-pressed=${lang === 'en'} onClick=${() => { setLang('en'); play('tick'); }}><b>Oracle</b><small>oficial</small></button>
          <button aria-pressed=${lang === 'es'} onClick=${() => { setLang('es'); play('tick'); }}><b>Castellano</b><small>impreso</small></button></div>
        ${lang === 'en' ? html`<div class="card"><${Oracle} caras=${ficha.f} /></div>` : html`<${TextoEs} n=${nombre} />`}
        ${rel.length > 0 && html`<h4 class="sec">Fichas y cartas relacionadas</h4><div class="fo-rel">${rel.map(([r, a]) => html`<button onClick=${() => setSub(r)} aria-label=${'Ver ' + a.n}>
          <img src=${imgCara(r, false, 'small')} alt="" loading="lazy" /><small>${a.n}</small></button>`)}</div>`}
        ${mazs.length > 0 && html`<h4 class="sec">${mazs.length > 1 ? 'Mazmorras' : 'Mazmorra'}</h4>${mazs.map(d => html`<${Mazmorra} d=${d} />`)}`}
        <h4 class="sec">Rulings oficiales <small class="mute">(en inglés)</small></h4><${Rulings} id=${id} />
        <p class="hint">Fuente: <a href=${ficha.u} target="_blank" rel="noopener">Scryfall ↗</a>. Cada ruling dice si es de Wizards (Gatherer) o una nota de Scryfall.</p>`}
    </div></div>`;
}

function PoolTab({ S, arg }) {
  const [idx, setIdx] = useState(null);
  const [cube, setCube] = useState(null);
  const [cat, setCat] = useState('');
  const [q, setQ] = useState('');
  const [zoom, setZoom] = useState(null);
  const [mode, setModeS] = useState(pref.get('cubo-poolmode', 'ver'));
  const setMode = m => { pref.set('cubo-poolmode', m); setModeS(m); play('tick'); };
  const sel = arg || pref.get('cubo-cartas', 'mtgo-vintage');
  useEffect(() => { loadJson('data/cubos/index.json').then(setIdx).catch(e => toast(e.message, true)); }, []);
  const [fichas, setFichas] = useState(null), [ayudas, setAyudas] = useState(null), buscar = useRef(null);
  useEffect(() => { loadJson('data/fichas/ayudas.json').then(setAyudas).catch(() => {}); }, []);
  useEffect(() => { setFichas(null); loadJson(`data/fichas/${sel}.json`).then(setFichas).catch(() => {}); }, [sel]);
  // Desde la partida (📖): directo al buscador.
  useEffect(() => { if (sessionStorage.getItem('cubo-buscar')) { sessionStorage.removeItem('cubo-buscar'); setMode('ver'); setTimeout(() => { buscar.current?.focus(); buscar.current?.scrollIntoView({ block: 'center' }); }, 300); } }, []);
  const textos = useMemo(() => fichas && ayudas ? new Map((cube?.cards || []).map(c => [c.i, FI.textoBusqueda(fichas[c.i], ayudas)])) : null, [fichas, ayudas, cube]);
  useEffect(() => { setCube(null); setCat(''); setQ(''); pref.set('cubo-cartas', sel); loadJson(`data/cubos/${sel}.json`).then(setCube).catch(e => toast(e.message, true)); }, [sel]);
  // Mazo: se guarda en el servidor (uno por persona y por lista), con un respiro para no escribir en cada toque.
  const saved = (S.decks || []).find(d => d.member_id === S.me.id && d.cube === sel);
  const [deck, setDeck] = useState({ cards: [], lands: {} });
  const dirty = useRef(false), saveT = useRef(null);
  useEffect(() => { if (!dirty.current) setDeck({ cards: saved?.cards || [], lands: saved?.lands || {} }); }, [sel, saved?.updated_at]);
  const change = nd => {
    setDeck(nd); dirty.current = true; clearTimeout(saveT.current);
    saveT.current = setTimeout(() => api.upsert('decks', { member_id: S.me.id, cube: sel, cubo_id: S.principal?.id || null, cards: nd.cards, lands: nd.lands }, 'member_id,cube')
      .then(() => { dirty.current = false; }).catch(e => toast(e.message, true)), 700);
  };
  const byName = useMemo(() => new Map((cube?.cards || []).map(c => [c.n, c])), [cube]);
  const picked = deck.cards.map(n => byName.get(n)).filter(Boolean);
  const nLands = Object.values(deck.lands).reduce((a, b) => a + b, 0);
  const total = picked.length + nLands;
  const inDeck = new Set(deck.cards);
  const togglePick = c => { const has = inDeck.has(c.n); change({ ...deck, cards: has ? deck.cards.filter(n => n !== c.n) : [...deck.cards, c.n] }); play(has ? 'down' : 'up'); navigator.vibrate?.(8); };
  const setLand = (k, d) => { const v = Math.max(0, (deck.lands[k] || 0) + d); const lands = { ...deck.lands, [k]: v }; if (!v) delete lands[k]; change({ ...deck, lands }); };
  const cards = useMemo(() => {
    if (!cube) return [];
    const t = q.trim().toLowerCase();
    return cube.cards.filter(c => (!cat || c.k === cat) && (!t || FI.coincide(textos?.get(c.i) || (c.n + ' ' + (c.t || '')).toLowerCase(), t)))
      .sort((a, b) => (a.v - b.v) || a.n.localeCompare(b.n));
  }, [cube, cat, q, textos]);
  const p9 = cube ? POWER9.map(n => cube.cards.find(c => c.n === n)).filter(Boolean) : [];
  const counts = cube ? Object.fromEntries(CATS.map(([k]) => [k, cube.cards.filter(c => c.k === k).length])) : {};
  const building = mode === 'mazo';
  const card = c => html`<button key=${c.i + c.n} class=${'mcard' + (inDeck.has(c.n) ? ' picked' : '')} onClick=${() => building ? togglePick(c) : (setZoom(c), play('up'))} title=${c.n} aria-pressed=${building ? inDeck.has(c.n) : undefined} aria-label=${building ? (inDeck.has(c.n) ? 'Sacar ' : 'Sumar ') + c.n : c.n}><img loading="lazy" src=${cardImg(c.i)} alt="" width="146" height="204" /></button>`;
  const cv = L.curve(picked), cmax = Math.max(1, ...cv);
  const groups = [['Criaturas', c => /Creature/.test(c.t)], ['Hechizos', c => /Instant|Sorcery/.test(c.t)], ['Otros', c => !/Creature|Instant|Sorcery|Land/.test(c.t)], ['Tierras', c => /Land/.test(c.t)]];
  const exportTxt = () => {
    const lines = [...picked.map(c => '1 ' + c.n), ...L.BASICS.filter(([k]) => deck.lands[k]).map(([k, en]) => `${deck.lands[k]} ${en}`)].join('\n');
    navigator.clipboard?.writeText(lines).then(() => toast('Lista copiada'), () => toast('No se pudo copiar', true));
  };
  return html`<${Bar} title="Pool" sub=${cube ? cube.cards.length + ' cartas' : 'Colecciones'} />
    <div class="body">
      <div class="seg2 poolmode"><button aria-pressed=${!building} onClick=${() => setMode('ver')}><b>Ver el cubo</b></button><button aria-pressed=${building} onClick=${() => setMode('mazo')}><b>Mi mazo${total ? ' ' + total : ''}</b></button></div>
      <${Desplegable} label="Cubo" cls="cubosel" value=${sel} onChange=${v => { location.hash = 'pool/' + v; }}
        options=${[...(idx || []).map(x => ({ v: x.id, l: x.name, sub: `${x.count} cartas · ${x.desc}` })), ...['Cuoriginal', 'Cuchori', 'Cubreas'].map(n => ({ v: 'x-' + n, l: n, sub: 'Todavía sin lista', off: true }))]} />
      ${!cube ? html`<p class="lbl">Cargando cartas…</p>` : html`
        ${building ? html`<div class="deckbox">
          <div class="dhead"><p class="dcount"><b class=${total === 40 ? 'ok' : total > 40 ? 'over' : ''}>${total}</b>/40</p><p class="mute">${picked.length} hechizos y tierras del cubo + ${nLands} básicas</p>
            <div class="curve" aria-label="Curva de maná">${cv.map((n, i) => html`<span title=${`${n} de ${i === 6 ? '6+' : i}`}><i style=${{ height: (n / cmax * 100) + '%' }}></i><small>${i === 6 ? '6+' : i}</small></span>`)}</div></div>
          <p class="lbl">Tierras básicas</p>
          <div class="lands">${L.BASICS.map(([k, , es]) => html`<div class=${'land l' + k}><span class="mana">${k}</span><small>${es}</small>
            <div class="lst"><button aria-label=${'Una ' + es + ' menos'} onClick=${() => setLand(k, -1)}>−</button><b>${deck.lands[k] || 0}</b><button aria-label=${'Una ' + es + ' más'} onClick=${() => setLand(k, 1)}>+</button></div></div>`)}</div>
          <div class="row2"><button class="btn ghost small" onClick=${() => { change({ ...deck, lands: L.suggestLands(picked) }); play('coin'); }}>Sugerir básicas</button><button class="btn ghost small" disabled=${!total} onClick=${exportTxt}>Copiar lista</button></div>
          ${picked.length ? groups.map(([g, f]) => { const xs = picked.filter(f); return xs.length > 0 && html`<p class="lbl">${g} · ${xs.length}</p>
            <div class="dlist">${xs.sort((a, b) => a.v - b.v).map(c => html`<button class="dli" onClick=${() => togglePick(c)} aria-label=${'Sacar ' + c.n}>${c.n}<${Mana} m=${c.m} v=${c.v} /><i>✕</i></button>`)}</div>`; })
            : html`<p class="hint">Tocá las cartas de abajo para sumarlas a tu mazo. Las tierras del cubo (duales, fetch) también se eligen tocándolas; las básicas, con los botones.</p>`}
          ${total > 0 && html`<${Confirm2} label="Vaciar mazo" onYes=${() => change({ cards: [], lands: {} })} />`}
        </div>` : html`<p class="mute fuente">Actualizado ${fmtDay(cube.updated)} · <a href=${cube.source} target="_blank" rel="noopener">lista en CubeCobra ↗</a> · imágenes de Scryfall</p>`}
        ${!building && p9.length > 0 && !cat && !q && html`<div class="p9"><p class="p9t">POWER ${p9.length}</p><div class="p9r">${p9.map(c => html`${card(c)}`)}</div></div>`}
        <div class="cfil">
          <div class="pips"><button aria-pressed=${!cat} onClick=${() => setCat('')}>Todas</button>${CATS.filter(([k]) => counts[k]).map(([k, l, col]) => html`<button aria-pressed=${cat === k} onClick=${() => setCat(cat === k ? '' : k)} title=${l} aria-label=${l}><i style=${'background:' + col}></i>${counts[k]}</button>`)}</div>
          <input type="search" ref=${buscar} placeholder="Carta, tipo, texto o mecánica (ej: iniciativa, monarca)" value=${q} onInput=${e => setQ(e.target.value)} aria-label="Buscar carta" />
        </div>
        ${CATS.filter(([k]) => cards.some(c => c.k === k)).map(([k, l, col]) => html`<h3 class="sec csec"><i style=${'background:' + col}></i>${l} · ${cards.filter(c => c.k === k).length}</h3>
          <div class="mgrid">${cards.filter(c => c.k === k).map(c => html`${card(c)}`)}</div>`)}
        ${cards.length === 0 && html`<p class="hint">No hay cartas con ese filtro.</p>`}`}
    </div>
    ${zoom && html`<${Ficha} id=${zoom.i} nombre=${zoom.n} ficha=${fichas?.[zoom.i]} ayudas=${ayudas} onClose=${() => setZoom(null)} />`}`;
}

// Costo de maná con circulitos de color: "{2}{U}{R/G}".
const Mana = ({ m, v }) => {
  const syms = [...String(m || '').matchAll(/\{([^}]+)\}/g)].map(x => x[1]);
  if (!syms.length) return m === '' ? null : html`<span class="mana-c"><i class="ms mC">${v ?? 0}</i></span>`;
  return html`<span class="mana-c" aria-label=${'Costo ' + m}>${syms.map(x => { const cols = x.split('/').filter(y => 'WUBRG'.includes(y));
    return html`<i class=${'ms ' + (cols.length > 1 ? 'mH' : cols.length ? 'm' + cols[0] : 'mC')} style=${cols.length > 1 ? `--h1:var(--m${cols[0]});--h2:var(--m${cols[1]})` : undefined}>${cols.length ? (x.includes('P') ? 'φ' : '') : x}</i>`; })}</span>`;
};

// ---------- CUBO ----------
// Al pasar de un boleto a otro, la pantalla entra del lado que corresponde. Y cuando algo sale o se confirma mientras se mira, un sello.
const vistos = new Map(); // el último estado que se vio de cada cubo
const SELLOS = { 'propuesto>open': c => `¡Sale el ${fmtDay(c.day)}!`, 'open>confirmed': () => '¡Confirmado!' };
function CuboTab({ S }) {
  const c = S.cubo, [sello, setSello] = useState(''), pos = S.enPie.length > 1 && c ? enOrden(S).indexOf(c) : 0, antes = useRef(pos), lado = pos > antes.current ? ' va-der' : pos < antes.current ? ' va-izq' : '';
  useEffect(() => { antes.current = pos; }, [c?.id]);
  useEffect(() => {
    if (!c) return;
    const dice = !S.viejo && SELLOS[vistos.get(c.id) + '>' + c.status]; if (!S.viejo) vistos.set(c.id, c.status);
    if (!dice || c.is_test) return;
    setSello(dice(c)); play('full'); const t = setTimeout(() => setSello(''), 2600); return () => { clearTimeout(t); setSello(''); };
  }, [c?.id, c?.status, S.viejo]);
  if (!c) return html`<${NoCubo} S=${S} />`;
  return html`<${c.status === 'propuesto' ? PropuestaView : CuboView} key=${c.id + (c.status === 'propuesto')} S=${S} c=${c} lado=${lado} />${sello && html`<div class="sello" role="status"><b>${sello}</b></div>`}`;
}

// Aviso a los activos: alguien se registró y espera que lo aprueben.
const PendNote = ({ S }) => {
  const p = S.me.status === 'active' ? S.members.filter(m => m.status === 'pending') : [];
  return p.length > 0 && html`<a class="pendnote aslink" href="#gente">👋 ${p.map(m => m.nick).join(', ')} ${p.length > 1 ? 'esperan' : 'espera'} que lo aprueben ›</a>`;
};

function NoCubo({ S }) {
  const [form, setForm] = useState(false);
  const last = S.closed[0], y = new Date().getFullYear();
  const top = L.cupRanking(cupRows(S, y)).filter(r => r.wins || r.finals).slice(0, 5);
  if (form) return html`<${NewCubo} S=${S} para=${form.para} dia=${form.dia} onDone=${() => setForm(false)} />`;
  return html`<${Bar} title=${feliz(S)} sub="No hay nada programado" S=${S} />
    <div class="body">
      <${PendNote} S=${S} /><${Instalar} home />
      <${CumpleCerca} S=${S} onArmar=${(para, dia) => { setForm({ para, dia }); play('coin'); }} />
      ${last && html`<div class="hero"><${Av} m=${S.mem.get(last.winner_id)} cls="av56" /><div><p class="t">Último cubo · ${fmtDay(last.day)}</p><p>Ganó ${S.mem.get(last.winner_id)?.nick} · ${last.players} jugadores</p></div></div>`}
      <button class="start attract" onClick=${() => { setForm(true); play('coin'); }} aria-label="Push start: proponer cubo">
        <span class="marq" aria-hidden="true"><i>★</i> CUBO ${y} <i>★</i></span>
        <span class="ready">${txt('push_start')}</span>
        <span class="cta">▶ ${txt('proponer')}</span>
        <span class="credit" aria-hidden="true"><span>${txt('credit')}</span><span>${txt('free_play')}</span></span>
      </button>
      <${Botonera} items=${[botonCampo(S), botonPasados(S)]} ancho />
      <div class="hiscore" aria-label=${'Copa ' + y}>
        <p class="hh"><span>${txt('hi_score')}</span><a href="#copa">COPA ${y} ›</a></p>
        ${top.length ? top.map((r, i) => html`<p class=${'hr' + (i === 0 ? ' top' : '')}><span>${['1ST', '2ND', '3RD', '4TH', '5TH'][i]}</span><b>${S.mem.get(r.id)?.nick || '?'}</b><span>${String(r.wins).padStart(2, '0')}W ${String(r.finals).padStart(2, '0')}F</span></p>`)
          : html`<p class="hr empty">— SIN PUNTAJES TODAVÍA —</p>`}
      </div>
      <${Pasados} S=${S} />
    </div>`;
}

// ---------- cumpleaños ----------
const cumplesDe = S => (S.cumples || []).filter(c => S.mem.has(c.member_id) && S.mem.get(c.member_id).status !== 'inactive');
const cumplenHoy = S => L.proximosCumples(cumplesDe(S), today()).filter(x => !x.falta).map(x => x.id);
// Los que cumplen en las próximas 3 semanas (o cumplieron hace una) y no tienen cucumple. Juntos, si caen en la misma semana.
const porFestejar = S => {
  const hoy = today(), l = cumplesDe(S).map(c => { const dia = L.cumpleCerca(c, hoy); return { id: c.member_id, dia, falta: L.diasEntre(hoy, dia) }; })
    .filter(x => x.falta >= -7 && x.falta <= 21 && !L.conCucumple(S.cubos, x.id, x.dia)).sort((a, b) => Math.abs(a.falta) - Math.abs(b.falta));
  return l.filter(x => Math.abs(x.falta - l[0].falta) <= 6).sort((a, b) => a.falta - b.falta);
};
// Arriba de todo: quién cumple hoy y, si no hay ningún cubo armándose, el próximo cucumple por armar.
function CumpleCerca({ S, onArmar }) {
  const hoy = cumplenHoy(S), yo = hoy.includes(S.me.id), l = onArmar ? porFestejar(S) : [], resto = l.filter(x => x.falta);
  if (!hoy.length && !l.length) return null;
  const caras = hoy.length ? hoy : l.map(x => x.id), verbo = resto.length > 1 ? ['cumplen', 'cumplieron'] : ['cumple', 'cumplió'];
  const armar = () => { const dias = l.map(x => x.dia), ult = dias[dias.length - 1]; onArmar(l.map(x => x.id), L.sabadoDesde(ult > today() ? ult : today())); };
  return html`<div class="hero cumple"><div class="cu-av">${caras.slice(0, 3).map(id => html`<${Av} m=${S.mem.get(id)} cls="av56" />`)}</div>
    <div><p class="t">🎂 ${hoy.length ? `Hoy ${hoy.length > 1 ? 'cumplen' : 'cumple'} ${nicksDe(S, hoy)}` : `${verbo[resto.every(x => x.falta < 0) ? 1 : 0]} ${nicksDe(S, caras)}`.replace(/^./, x => x.toUpperCase())}</p>
      <p>${hoy.length ? (yo ? '¡Feliz cumple de parte de todo el cubo!' : 'Mandale un saludo') : l.map(x => fmtDay(x.dia)).filter((x, i, a) => a.indexOf(x) === i).join(' y ')}</p>
      ${l.length > 0 && html`<button class="btn small" onClick=${armar}>Armar ${l.length > 1 ? 'el' : 'su'} cucumple</button>`}</div></div>`;
}
// A quién se festeja: primero los que cumplen cerca de la fecha; "todos" deja sumar a cualquiera.
function Honor({ S, value, onChange, dias, todos }) {
  const ids = [...new Set([...value, ...L.paraFestejar(cumplesDe(S), S.cubos, dias)])].filter(id => S.mem.has(id));
  const fecha = id => { const c = cumplesDe(S).find(x => x.member_id === id); return c && fmtDay(L.cumpleCerca(c, dias[0] || today())); };
  const otros = todos ? S.members.filter(m => m.status !== 'inactive' && !ids.includes(m.id)).sort((a, b) => a.nick.localeCompare(b.nick)) : [];
  if (!ids.length && !otros.length) return null;
  return html`<p class="lbl">🎂 Cucumple en honor a</p>
    ${ids.length > 0 && html`<div class="seg3 temas">${ids.map(id => html`<button type="button" aria-pressed=${value.includes(id)} onClick=${() => onChange(value.includes(id) ? value.filter(x => x !== id) : [...value, id])}><b>${S.mem.get(id).nick}</b>${fecha(id) && html`<small>${fecha(id)}</small>`}</button>`)}</div>`}
    ${otros.length > 0 && html`<${Desplegable} label="Sumar a alguien al cucumple" placeholder="Sumar a alguien…" value="" onChange=${id => onChange([...value, id])} options=${otros.map(m => ({ v: m.id, l: m.nick, av: m }))} />`}`;
}
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
// Cargar un cumpleaños: el propio en Ajustes; el Admin y los mods, el de cualquiera en Gente.
function CargarCumple({ S, id }) {
  const c = (S.cumples || []).find(x => x.member_id === id), [v, setV] = useState({ dia: c?.dia || '', mes: c?.mes || '' });
  useEffect(() => setV({ dia: c?.dia || '', mes: c?.mes || '' }), [id, c?.dia, c?.mes]);
  const poner = run(async p => { const n = { ...v, ...p }; setV(n); if (!n.dia || !n.mes || (n.dia === c?.dia && n.mes === c?.mes)) return;
    if (n.dia > new Date(2028, n.mes, 0).getDate()) throw new Error(`${MESES[n.mes - 1].replace(/^./, x => x.toUpperCase())} no tiene ${n.dia}`);
    await api.upsert('cumples', { member_id: id, dia: n.dia, mes: n.mes }, 'member_id'); toast('Cumpleaños guardado'); play('up'); });
  const quitar = run(async () => { await api.remove('cumples', { member_id: id }); toast('Cumpleaños borrado'); });
  return html`<div class="row2 cufecha"><${Desplegable} label="Día" placeholder="Día" value=${v.dia} onChange=${x => poner({ dia: +x })} options=${Array.from({ length: 31 }, (_, i) => ({ v: i + 1, l: String(i + 1) }))} />
      <${Desplegable} label="Mes" placeholder="Mes" value=${v.mes} onChange=${x => poner({ mes: +x })} options=${MESES.map((l, i) => ({ v: i + 1, l }))} /></div>
    ${c && html`<button class="link small" onClick=${quitar}>Borrarlo</button>`}`;
}
function Cumples({ S, boss }) {
  const [quien, setQuien] = useState(''), l = L.proximosCumples(cumplesDe(S), today());
  if (!S.cumples || (!l.length && !boss)) return null;
  const fila = x => html`<div class="st"><${Av} m=${S.mem.get(x.id)} /><span class="nm">${S.mem.get(x.id).nick}</span><span class="mute">${fmtDay(x.dia)}${x.falta < 31 ? ` · ${x.falta === 0 ? '🎂 hoy' : x.falta === 1 ? 'mañana' : `en ${x.falta} días`}` : ''}</span></div>`;
  return html`<h3 class="sec">Cumpleaños</h3>
    ${l.length > 0 && html`<div class="stand">${l.slice(0, 3).map(fila)}</div>`}
    ${l.length > 3 && html`<details class="more"><summary>Ver los ${l.length}</summary><div class="stand">${l.slice(3).map(fila)}</div></details>`}
    ${boss && html`<details class="more"><summary>Cargar o corregir uno</summary><div class="form"><${Desplegable} label="De quién" placeholder="¿De quién?" value=${quien} onChange=${setQuien} options=${S.members.filter(m => m.status !== 'inactive').sort((a, b) => a.nick.localeCompare(b.nick)).map(m => ({ v: m.id, l: m.nick, av: m }))} />
      ${quien && html`<${CargarCumple} S=${S} id=${quien} />`}</div></details>`}`;
}

const crearCampo = async (ds, collection, format) => {
  const [k] = await api.insert('cubos', { cucampo: true, status: 'cucampo', collection, format });
  try {
    await api.insert('cubo_dates', ds.map(d => ({ cubo_id: k.id, day: d.day, hasta: d.hasta })));
    if (ds.length === 1) await api.update('cubos', { id: k.id }, { day: ds[0].day, hasta: ds[0].hasta });
    await api.insert('signups', { cubo_id: k.id });
  } catch (e) { await api.remove('cubos', { id: k.id }).catch(() => {}); throw e; }
  play('full'); toast('Cucampo propuesto. ¡A compartirlo en el grupo!');
};
function NewCubo({ S, para, dia, campo: arranca, onDone }) {
  const [campo, setCampo] = useState(!!arranca), elige = !para && !S.cubo && !S.campo;
  const primera = (campo, day) => campo ? { day, hasta: L.masDias(day, 1) } : { day, time: '16:00' };
  const [dates, setDates] = useState([primera(campo, dia || nextSat())]);
  const tipo = v => { if (v === campo) return; setCampo(v); setDates([primera(v, dates[0]?.day || nextSat())]); play('tick'); };
  const [elegidos, setElegidos] = useState(para || null); // sin tocar nada: los que cumplen cerca de la fecha
  const dias = dates.map(d => d.day).filter(Boolean), honor = campo ? [] : elegidos || L.paraFestejar(cumplesDe(S), S.cubos, dias);
  const [col, setCol] = useState(COLLECTIONS[0]);
  const [cm, setCm] = useState('round');
  const [min, setMin] = useState(40);
  const [prize, setPrize] = useState('');
  const [test, setTest] = useState(false);
  const [fmt, setFmt] = useState('elim');
  const setRow = (i, k, v) => setDates(dates.map((x, j) => j === i ? { ...x, [k]: v, ...(campo && k === 'day' && v ? { hasta: salidaPara(v, x) } : {}) } : x));
  const save = run(async e => {
    e.preventDefault();
    const ds = dates.filter(d => d.day);
    if (!ds.length) throw new Error('Poné al menos una fecha');
    const past = ds.find(d => d.day < today()); if (past) throw new Error(`El ${fmtDay(past.day)} ya pasó`);
    const dup = ds.find((d, i) => ds.findIndex(x => x.day === d.day) !== i); if (dup) throw new Error(`Pusiste dos veces el ${fmtDay(dup.day)}: dejá una sola con su hora`);
    const mal = campo && ds.map(malCampo).find(Boolean); if (mal) throw new Error(mal);
    const one = ds.length === 1 ? ds[0] : null;
    if (campo) { await crearCampo(ds, col, fmt); onDone(); location.hash = 'cucampo'; return; }
    const [cubo] = await api.insert('cubos', { start_time: one ? one.time || null : null, collection: col, clock_mode: cm, clock_minutes: +min, prize: prize || null, is_test: test, format: fmt, ...(honor.length ? { honor } : {}) });
    try {
      await api.insert('cubo_dates', ds.map(d => ({ cubo_id: cubo.id, day: d.day, start_time: d.time || null })));
      if (one) await api.update('cubos', { id: cubo.id }, { day: one.day });
      await api.insert('signups', { cubo_id: cubo.id });
    } catch (e) { await api.remove('cubos', { id: cubo.id }).catch(() => {}); throw e; }
    play('full'); toast(`${honor.length ? 'Cucumple' : 'Cubo'} propuesto. ¡A compartirlo en el grupo!`); onDone(); location.hash = 'cubo';
  });
  return html`<${Bar} title=${campo ? 'Nuevo cucampo' : honor.length ? 'Nuevo cucumple' : 'Nuevo cubo'} sub=${campo ? 'Varios días, un cubo por día' : 'Proponé una o varias fechas con su horario'} chip=${html`<button class="crown" onClick=${onDone}>Cancelar</button>`} />
    <form class="body form" onSubmit=${save}>
      ${elige && html`<div class="seg2" role="group" aria-label="Qué se arma">${[[false, 'Cubo', 'Un día'], [true, 'Cucampo', 'Varios días']].map(([v, l, d]) => html`<button type="button" aria-pressed=${campo === v} onClick=${() => tipo(v)}><b>${l}</b><small>${d}</small></button>`)}</div>`}
      <p class="lbl">${campo ? 'Fechas posibles: llegada y salida' : 'Fechas posibles y hora de arranque'}</p>
      ${dates.map((d, i) => html`<div class=${'dtrow' + (campo ? ' campo' : '')}><${Fh} t="date" corto=${campo} min=${today()} aria-label=${(campo ? 'Llegada ' : 'Fecha ') + (i + 1)} value=${d.day} onInput=${e => setRow(i, 'day', e.target.value)} />
        ${campo ? html`<${Fh} t="date" corto min=${d.day || today()} aria-label=${'Salida ' + (i + 1)} value=${d.hasta} onInput=${e => setRow(i, 'hasta', e.target.value)} />`
          : html`<${Fh} t="time" aria-label=${'Hora ' + (i + 1)} value=${d.time} onInput=${e => setRow(i, 'time', e.target.value)} />`}
        ${dates.length > 1 ? html`<button type="button" class="btn ghost small" aria-label=${'Quitar fecha ' + (i + 1)} onClick=${() => setDates(dates.filter((_, j) => j !== i))}>✕</button>` : html`<span></span>`}</div>`)}
      <button type="button" class="btn ghost" onClick=${() => setDates([...dates, campo ? { day: '', hasta: '' } : { day: '', time: dates[dates.length - 1]?.time || '16:00' }])}>+ Otra fecha</button>
      ${!campo && html`<${Honor} S=${S} value=${honor} onChange=${setElegidos} dias=${dias} />`}
      <label class="lbl" for="co">Colección</label><${Desplegable} id="co" label="Colección" value=${col} onChange=${setCol} options=${COLLECTIONS.map(x => ({ v: x, l: x }))} />
      <details class="more opc"><summary>${[fmt === 'elim' ? 'Eliminación directa' : 'Suizo', !campo && (cm === 'round' ? `rondas de ${min} min` : `${min} min por jugador`), !campo && prize && 'con premio', !campo && test && '🧪 de prueba'].filter(Boolean).join(' · ')}</summary>
      <p class="lbl">Formato de cada draft</p>
      <div class="seg2">${[['elim', 'Eliminación directa', 'El que pierde queda afuera'], ['suizo', 'Suizo', 'Todos juegan todas las rondas, por puntos']].map(([k, l, d]) =>
        html`<button type="button" aria-pressed=${fmt === k} onClick=${() => setFmt(k)}><b>${l}</b><small>${d}</small></button>`)}</div>
      ${!campo && html`<p class="lbl">Reloj de las partidas</p>
      <div class="seg2">${[['round', 'Ronda', 'Un tiempo igual para todos'], ['chess', 'Ajedrez', 'Cada uno gasta su tiempo']].map(([k, l, d]) =>
        html`<button type="button" aria-pressed=${cm === k} onClick=${() => { setCm(k); setMin(k === 'round' ? 40 : 20); }}><b>${l}</b><small>${d}</small></button>`)}</div>
      <label class="lbl" for="mi">${cm === 'round' ? 'Minutos por ronda' : 'Minutos por jugador'}</label>
      <input id="mi" type="number" min="5" max="120" value=${min} onInput=${e => setMin(e.target.value)} />
      <label class="lbl" for="pz">Premio en juego (opcional)</label><input id="pz" maxlength="80" placeholder="Ej.: muñequito traído de Japón" value=${prize} onInput=${e => setPrize(e.target.value)} />
      <label class="chk"><input type="checkbox" checked=${test} onChange=${e => setTest(e.target.checked)} /> 🧪 Cubo de prueba <small>(para probar la app: arranca con 2, no cuenta para la Copa ni el adminato y se puede borrar)</small></label>`}</details>
      <button class="btn" type="submit">${campo ? 'Proponer cucampo' : test ? 'Crear cubo de prueba' : honor.length ? 'Proponer cucumple' : 'Proponer cubo'}</button>
    </form>`;
}

// ---------- La mesa: los 8 primeros anotados en paneles; el día del cubo, cada uno marca "READY" ----------
// Mismo criterio que la base (listo_abierto): el día del cubo, desde dos horas antes; los de prueba, siempre.
const listoAbierto = c => { if (c.is_test) return true; if (c.day !== today()) return false;
  if (!/^\d{1,2}:\d{2}/.test(c.start_time || '')) return true; const [h, m] = c.start_time.split(':').map(Number), d = new Date(); return d.getHours() * 60 + d.getMinutes() >= h * 60 + m - 120; };
const listosDe = (S, c) => S.signups.filter(s => s.cubo_id === c.id && s.ready_at).map(s => s.member_id);
const puedeListo = c => c.status === 'confirmed' || (c.is_test && c.status === 'open');

// Arranca un draft con lo elegido en el cubo (modo y rondas). Si dos celus lo intentan a la vez, la base deja uno solo (draft n único).
let arrancando = false;
// Otro celu hizo lo mismo un instante antes: no es un error, se muestra lo que ya quedó.
const siOtroGano = async f => {
  try { await f(); } catch (e) {
    if (!/ya estaba cargado|ya está sorteada|ya está armada/i.test(e.message)) throw e;
    toast('Otro celu lo hizo recién'); await reloadAll();
  }
};

async function arrancarDraft(S, c, n = 1) {
  if (arrancando) return; arrancando = true;
  try {
    const players = S.players, elim = (c.format || 'elim') === 'elim', mode = c.pairing_mode || 'random';
    if (players.length < 2) throw new Error('Faltan jugadores');
    const seats = L.shuffle(players);
    const rounds = elim ? Math.ceil(Math.log2(players.length)) : +(c.rounds || 3);
    // Primero el cubo pasa a "en juego" (la base solo acepta drafts así); el draft n es único, así que nunca salen dos.
    if (c.status !== 'playing') await api.update('cubos', { id: c.id }, { status: 'playing' });
    const [d] = await api.insert('drafts', { cubo_id: c.id, n, rounds, pairing_mode: mode, seats, current_round: 1, round_started_at: new Date().toISOString() });
    const pairs = L.firstRound(players, mode, seats), seed = L.seedCode();
    await api.insert('matches', pairs.map(([p1, p2]) => ({ cubo_id: c.id, draft_id: d.id, round: 1, p1, p2, seed, kind: p2 ? null : 'bye', live: { ...LIVE0 }, ...(p2 ? {} : { g1: 2, g2: 0, winner_id: p1 }) })));
    play('vs');
  } finally { arrancando = false; }
}

function Mesa8({ S, c, dia, onJoin, pie, onMio }) {
  const me = S.me.id, ids = S.players, tot = ids.length, inList = ids.includes(me);
  const listos = new Set(listosDe(S, c)), abierto = dia && puedeListo(c) && listoAbierto(c), boss = bossOf(S, c);
  const todos = tot >= 2 && listos.size === tot;
  const [pinFor, setPinFor] = useState(null), [pin, setPin] = useState('');
  const sinDraft = !S.drafts.some(d => d.cubo_id === c.id);
  const marcar = run(async (id, extra = {}) => {
    const r = await api.rpc('marcar_listo', { p_cubo: c.id, ...(id !== me ? { p_member: id } : {}), ...extra });
    if (r?.res === 'mal') throw new Error('PIN incorrecto');
    setPinFor(null); setPin('');
    if (extra.p_listo === false) { play('down'); return; }
    play('coin'); toast(id === me ? '¡Listo!' : S.name(id) + ' está listo');
    // El que completa la mesa arranca el torneo.
    if (r && r.total >= 2 && r.listos === r.total && sinDraft) { await siOtroGano(() => arrancarDraft(S, c)); location.hash = 'torneo'; }
  });
  // Por si el que completó la mesa se quedó sin señal: cualquiera anotado lo arranca a los pocos segundos.
  useEffect(() => {
    if (S.viejo || !dia || !todos || !sinDraft || !(inList || boss) || c.status === 'playing') return; // nunca desde una copia vieja
    const t = setTimeout(() => arrancarDraft(S, c).catch(() => {}), 4000 + Math.random() * 3000);
    return () => clearTimeout(t);
  }, [S.viejo, dia, todos, sinDraft, inList, boss, c.status]);
  const toca = id => {
    if (!abierto) return id === me ? onMio : undefined;
    if (id === me) return () => marcar(me, listos.has(me) ? { p_listo: false } : {});
    if (listos.has(id)) return undefined;
    return () => { setPinFor(pinFor === id ? null : id); setPin(''); };
  };
  const sub = (m, i) => {
    if (pie) return pie(m.id);
    if (abierto && sinDraft && m.id === me && !listos.has(me)) return txt('listo'); // los demás: con sello o sin sello
    return S.alias.has(m.id) ? m.nick : '';
  };
  const armadoToggle = !inList ? onJoin : undefined;
  return html`<div class=${'mesa8' + (todos ? ' todos' : '')}>
    <div class="plgrid">${Array.from({ length: Math.max(8, tot) }, (_, i) => { const m = S.mem.get(ids[i]);
      return m ? html`<${Panel} m=${m} i=${i} top=${S.name(m.id)} sub=${sub(m, i)} sel=${m.id === me} listo=${dia && sinDraft && listos.has(m.id)} invita=${abierto && sinDraft && m.id === me && !listos.has(me)} honor=${honorDe(S, c).includes(m.id)} stats=${S.puntaje(m.id)} onClick=${toca(m.id)} lapiz=${!abierto && onMio && m.id === me}
          label=${!abierto ? (onMio && m.id === me ? 'Cambiar mi nombre en este cubo' : undefined) : abierto ? (m.id === me ? (listos.has(me) ? 'Ya estás listo: tocá para deshacer' : 'Marcar que estoy listo') : listos.has(m.id) ? undefined : 'Marcar listo a ' + S.name(m.id) + ' con su PIN') : undefined} />`
        : html`<${Panel} i=${i} top="—" sub=${armadoToggle && i === tot ? txt('press_start') : ''} empty onClick=${i === tot ? armadoToggle : undefined} />`; })}</div>
    ${tot >= 14 && html`<p class="hint">Con ${tot} conviene jugar en 2 mesas</p>`}
    ${pinFor && html`<form class="pinrow" onSubmit=${e => { e.preventDefault(); marcar(pinFor, { p_pin: pin.trim() }); }}>
      <label class="lbl" for="pin-listo">¿${S.name(pinFor)} está en la mesa? Su PIN</label>
      <input id="pin-listo" type="password" inputmode="numeric" autocomplete="off" maxlength="4" value=${pin} onInput=${e => setPin(e.target.value)} />
      <button class="btn small" type="submit" disabled=${pin.trim().length < 4}>Listo</button>
      ${boss && html`<button type="button" class="link small" onClick=${() => marcar(pinFor)}>Marcarlo sin PIN (sos ${S.adminId === me ? 'Admin' : 'jefe del cubo'})</button>`}</form>`}
    ${abierto && sinDraft && html`<div class="listos">
      <p class=${'ready ' + (todos ? 'go' : '')}>${todos ? '¡TODOS LISTOS! Arrancando…' : `${listos.size} de ${tot} listos`}</p>
      ${!todos && boss && listos.size >= 2 && html`<${Confirm2} label=${`Arrancar con los ${listos.size} que están`} onYes=${run(async () => { await api.rpc('arrancar_con_listos', { p_cubo: c.id }); await reloadAll(); toast('Arrancando con los que están'); })} />`}
    </div>`}
  </div>`;
}

// Una fecha propuesta: quiénes pueden y tu respuesta. children = lo que se puede hacer con ella (elegirla, pasar el cubo).
function Fecha({ S, d, boss, children }) {
  const me = S.me.id, [rm, setRm] = useState(false), cuando = fmtRango(d.day, d.hasta);
  const vs = votosDe(S, d), mine = vs.find(v => v.member_id === me)?.answer, si = vs.filter(v => v.answer === 'si'), qz = vs.filter(v => v.answer === 'quizas').length, no = vs.length - si.length - qz;
  const gone = d.day < today(), canRm = gone || boss || d.proposed_by === me;
  const vote = run(async answer => { await api.upsert('date_votes', { date_id: d.id, member_id: me, answer }); play('up'); });
  const del = run(async () => { await api.remove('cubo_dates', { id: d.id }); toast(`Se quitó el ${cuando}`); });
  return html`<div id=${'f-' + d.day} class=${'card vote ' + (gone ? 'gone' : '')}><div class="vh"><b>${cuando}${d.start_time && html` <span class="hr">${d.start_time} h</span>`}</b><span class="mute">${gone ? 'ya pasó' : `${si.length} ${si.length === 1 ? 'puede' : 'pueden'}${qz ? ` · ${qz} quizás` : ''}${no ? ` · ${no} no` : ''}`}</span></div>
    ${!gone && html`<div class="avrow">${si.map(v => html`<${Av} m=${S.mem.get(v.member_id)} />`)}</div>
    <div class="seg3">${[['si', 'Puedo'], ['quizas', 'Quizás'], ['no', 'No puedo']].map(([k, l]) => html`<button aria-pressed=${mine === k} onClick=${() => vote(k)}>${l}</button>`)}</div>`}
    <div class="vfoot">${!gone && children}
      ${canRm && (rm
        ? html`<span class="rmq">¿Quitar el ${cuando}?${vs.length ? (vs.length === 1 ? ' Se borra su respuesta' : ` Se borran sus ${vs.length} respuestas`) : ''} <span class="sino"><button class="link" onClick=${del}>Sí</button> <button class="link" onClick=${() => setRm(false)}>No</button></span></span>`
        : html`<button class="link rm" aria-label=${'Quitar la fecha ' + cuando} onClick=${() => setRm(true)}>Quitar</button>`)}</div></div>`;
}
const renglon = (S, d) => { const de = a => votosDe(S, d).filter(v => v.answer === a).map(v => S.mem.get(v.member_id)?.nick || '?'), si = de('si'), q = de('quizas');
  return `${fmtDay(d.day)}${d.start_time ? ` ${d.start_time} h` : ''}: ${si.length} ${si.length === 1 ? 'puede' : 'pueden'}${si.length ? ` (${si.join(', ')})` : ''}${q.length ? ` · quizás ${q.join(', ')}` : ''}`; };
const votosDe = (S, d) => S.date_votes.filter(v => v.date_id === d.id && S.mem.has(v.member_id) && S.mem.get(v.member_id).status !== 'inactive');

// La salida sigue a la llegada: si quedó antes, pasa al día siguiente.
const salidaPara = (day, x) => x.hasta > day ? x.hasta : L.masDias(day, 1);
const malCampo = d => !(d.hasta > d.day) ? 'La salida tiene que ser después de la llegada' : L.diasEntre(d.day, d.hasta) > 13 ? 'Un cucampo dura como mucho dos semanas' : '';

// Una fecha más para votar, en un cubo sin día o en un cucampo.
function VentanaFecha({ c, dates, onClose }) {
  const campo = c.cucampo, [nd, setNd] = useState({ day: '', time: c.start_time || '16:00', hasta: '' });
  const add = run(async e => { e.preventDefault(); if (!nd.day) throw new Error(campo ? 'Elegí la llegada' : 'Elegí el día');
    if (nd.day < today()) throw new Error('Esa fecha ya pasó');
    if (campo && malCampo(nd)) throw new Error(malCampo(nd));
    if (nd.day === c.day || dates.some(d => d.day === nd.day)) throw new Error(campo ? `Ya hay una fecha propuesta que empieza el ${fmtDay(nd.day)}` : `El ${fmtDay(nd.day)} ya está propuesto`);
    await api.insert('cubo_dates', { cubo_id: c.id, day: nd.day, ...(campo ? { hasta: nd.hasta } : { start_time: nd.time || null }) }); play('up'); onClose(); aLaVista('f-' + nd.day); }); // para marcar si puede
  return html`<${Ventana} titulo="Otra fecha" onClose=${onClose}>
    <form class="form" onSubmit=${add}><div class="dos">
      <label><span class="lbl">${campo ? 'Llegada' : 'Día'}</span><${Fh} t="date" corto=${campo} min=${today()} aria-label=${campo ? 'Llegada' : 'Nueva fecha'} value=${nd.day} onInput=${e => { const day = e.target.value; setNd({ ...nd, day, ...(campo && day ? { hasta: salidaPara(day, nd) } : {}) }); }} /></label>
      <label><span class="lbl">${campo ? 'Salida' : 'Hora'}</span>${campo ? html`<${Fh} t="date" corto min=${nd.day || today()} aria-label="Salida" value=${nd.hasta} onInput=${e => setNd({ ...nd, hasta: e.target.value })} />`
        : html`<${Fh} t="time" aria-label="Hora de la nueva fecha" value=${nd.time} onInput=${e => setNd({ ...nd, time: e.target.value })} />`}</label></div>
      <button class="btn" type="submit">Proponer</button></form><//>`;
}
function ProponerFecha({ c, dates }) {
  const [ver, setVer] = useState(false);
  return html`<button class="btn ghost" onClick=${() => setVer(true)}>+ Proponer fecha</button>${ver && html`<${VentanaFecha} c=${c} dates=${dates} onClose=${() => setVer(false)} />`}`;
}

// Antes de soltar o cambiar el día elegido, los anotados quedan como votos de ese día, por si hay que volver.
async function guardarDia(c, dates, ids) {
  let d = dates.find(x => x.day === c.day);
  if (!d && c.day >= today()) [d] = await api.insert('cubo_dates', { cubo_id: c.id, day: c.day, start_time: c.start_time || null });
  if (d && ids.length) await api.upsert('date_votes', ids.map(member_id => ({ date_id: d.id, member_id, answer: 'si' })));
}

// Otro día del mismo finde para un cubo que ya tiene uno: cada uno marca si puede y, si juntan 5, se pasa. (Los de otra semana son un cubo aparte.)
const otroDiaDe = (c, dates) => c.day ? dates.filter(d => d.day !== c.day && d.day >= today() && Math.abs(L.diasEntre(c.day, d.day)) <= 3) : [];
function QueDia({ S, c, dates, boss }) {
  const nick = id => S.mem.get(id)?.nick || '?';
  const [ask, setAsk] = useState(null), [busy, setBusy] = useState(false);
  const ids = S.players, con = (d, a) => votosDe(S, d).filter(v => v.answer === a).map(v => v.member_id), sede = S.venues.find(v => v.id === c.venue_id);
  const otras = otroDiaDe(c, dates).sort((a, b) => con(b, 'si').length - con(a, 'si').length || a.day.localeCompare(b.day)); // el que más junta, arriba
  if (!otras.length) return null; // se propone desde "Proponer"
  const contestaron = new Set(otras.flatMap(d => votosDe(S, d).map(v => v.member_id)));
  const faltan = S.members.filter(m => m.status === 'active' && !contestaron.has(m.id)).map(m => m.nick);
  // Los que pueden quedan anotados. La lista de antes se guarda como votos de su día, por si hay que volver.
  const pasar = run(async d => {
    setBusy(true);
    try {
      const van = con(d, 'si'), salen = ids.filter(id => !van.includes(id));
      await guardarDia(c, dates, ids);
      await api.update('cubos', { id: c.id }, { status: 'open', day: d.day, start_time: d.start_time || c.start_time });
      try {
        const nuevos = van.filter(id => !ids.includes(id));
        if (nuevos.length) await api.upsert('signups', nuevos.map(member_id => ({ cubo_id: c.id, member_id })), 'cubo_id,member_id');
        for (const member_id of salen) await api.remove('signups', { cubo_id: c.id, member_id });
      } catch (e) { reloadAll().catch(() => {}); throw new Error('El cubo pasó de día, pero los anotados quedaron a medias: revisalos. ' + e.message); }
      play('full'); toast(`El cubo pasó al ${fmtDay(d.day)}`);
    } finally { setBusy(false); setAsk(null); }
  });
  const porque = (d, id) => con(d, 'no').includes(id) ? 'no puede' : con(d, 'quizas').includes(id) ? 'quizás' : 'no contestó';
  return html`<section class="dsec quedia" aria-labelledby="quedia-h">
    <h3 class="sec" id="quedia-h">¿Mejor otro día?</h3>
    ${otras.map(d => { const van = con(d, 'si'), salen = ids.filter(id => !van.includes(id));
      return html`<${Fecha} key=${d.id} S=${S} d=${d} boss=${boss}>${boss && van.length >= 5 && ask !== d.id && html`<button class="btn ghost small" onClick=${() => setAsk(d.id)}>Pasar el cubo a este día</button>`}<//>
        ${ask === d.id && van.length >= 5 && html`<div class="card pasar"><p>El cubo pasa al <b>${fmtDay(d.day)}</b> con los ${van.length} que pueden.</p>
          ${sede && html`<p>La sede sigue siendo <b>${sede.name}</b>.</p>`}
          ${salen.length > 0 && html`<p>De los anotados del ${fmtDay(c.day)} quedan afuera: <b>${salen.map(id => `${nick(id)} (${porque(d, id)})`).join(', ')}</b>.</p>`}
          <div class="row2"><button class="btn" disabled=${busy} onClick=${() => pasar(d)}>Sí, pasarlo</button><button class="btn ghost" onClick=${() => setAsk(null)}>No</button></div></div>`}`; })}
    ${faltan.length > 0 && html`<p class="hint">Faltan contestar: ${faltan.join(', ')}</p>`}
  </section>`;
}

// El estado del cubo, en el encabezado: al tocarlo se abren sus ajustes.
const estadoDe = c => ({ propuesto: 'Propuesto', open: 'En armado', confirmed: 'Confirmado', playing: 'En juego' })[c.status];
const EstadoCubo = ({ c }) => html`<a class="crown estado" href=${'#ajustes/cubo/' + c.id} aria-label=${estadoDe(c) + ': ajustes del cubo'}>${estadoDe(c)}<${Icon} k="gear" /></a>`;

// El mapa se abre buscando la dirección de la sede; sin dirección cargada no hay link.
const Mapa = ({ v, children }) => v.address ? html`<a class="mapa" href=${'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(v.address)} target="_blank" rel="noopener" aria-label=${`${v.name}, ${v.address}: abrir el mapa`}>${children}</a>` : children;

// ---------- boletos ----------
// Lo que viene, por fecha: cada cubo y cada propuesta es un boleto. Se toca y la pantalla pasa a ese. Con uno solo no hace falta.
const enOrden = S => [...S.enPie].sort((a, b) => (a.day || '9').localeCompare(b.day || '9') || (a.created_at || '').localeCompare(b.created_at || ''));
const rutaCubo = (S, id) => '#cubo' + (id && id !== S.principal?.id ? '/' + id : '');
const irA = ruta => location.replace(ruta); // sin sumar pasos al "atrás" del celu
const linkDe = c => location.origin + location.pathname + '#cubo/' + c.id;
function Boletos({ S, c }) {
  const tira = useRef(null), l = enOrden(S);
  useLayoutEffect(() => { const t = tira.current, b = t?.querySelector('[aria-pressed=true]'); if (b) t.scrollLeft = b.offsetLeft - (t.clientWidth - b.offsetWidth) / 2; }, [c.id, l.length]);
  if (l.length < 2) return null;
  return html`<div class=${'seg2 org tira' + (l.length > 2 ? ' varias' : '')} role="group" aria-label="Lo que viene" ref=${tira}>${l.map(x => {
    const n = S.anotadosDe(x.id).length, prop = x.status === 'propuesto', debe = prop && respuestas(S, x).faltan.includes(S.me.id), h = honorDe(S, x), [dia, num] = x.day ? fmtDay(x.day).split(' ') : ['día', '¿?'];
    return html`<button key=${x.id} class=${'boleto' + (prop ? ' prop' : '') + (debe ? ' debe' : '')} aria-pressed=${x.id === c.id} onClick=${() => { if (x.id === c.id) return; play('tick'); irA(rutaCubo(S, x.id)); }}>
      <span class="bdia"><small>${dia}</small><b>${num}</b></span>
      <span class="bque"><b>${x.is_test ? '🧪 Prueba' : h.length ? '🎂 ' + nicksDe(S, h) : x.cucampo_id ? '⛺ Cucampo' : debe ? '¿Podés?' : prop ? '¿Sale?' : 'Cubo'}</b>
        ${prop ? html`<${Fichas} n=${n} />` : html`<small>${x.status === 'playing' ? 'En juego' : x.day && x.day < today() ? 'Ya pasó' : (x.status === 'confirmed' ? '✓ ' : '') + `${n} ${n === 1 ? 'va' : 'van'}`}</small>`}</span></button>`; })}</div>`;
}
// Las fichas que faltan para que salga: 5.
const Fichas = ({ n }) => html`<span class="fichas" role="img" aria-label=${`${Math.min(n, L.ALCANZA)} de ${L.ALCANZA}`}>${Array.from({ length: L.ALCANZA }, (_, i) => html`<i class=${i < n ? 'on' : ''}></i>`)}</span>`;

// ---------- organizar ----------
// Todo lo del cubo en un panel: cada cosa es un botón. Lo que pide datos se abre en una ventana; asado, gastos y fotos se abren ahí abajo.
function Botonera({ items, ancho }) {
  const l = items.filter(Boolean);
  return html`<div class=${'seg2 org' + (ancho ? ' par' : ' panel')} role="group" aria-label="Organizar">${l.map(x => html`<button key=${x.i} class=${x.vivo ? 'vivo' : ''} aria-pressed=${x.abre ? x.abierto : undefined} onClick=${x.f}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d=${icons[x.i]} fill-rule="evenodd" /></svg><b>${x.l}</b>${x.s && html`<small class=${x.c || ''}>${x.s}</small>`}</button>`)}</div>`;
}
const botonCampo = S => {
  const k = S.campo, f = () => { location.hash = 'cucampo'; }; if (!k) return { i: 'carpa', l: 'Cucampo', f };
  const fechas = new Set(S.cubo_dates.filter(d => d.cubo_id === k.id).map(d => d.id)), vote = S.date_votes.some(v => v.member_id === S.me.id && fechas.has(v.date_id));
  return { i: 'carpa', l: 'Cucampo', s: k.day ? fmtDay(k.day) : vote || !fechas.size ? 'votando' : '¡votá!', vivo: true, f };
};
const botonPasados = S => (S.pasados.length > 0 || S.cancelled.length > 0) && { i: 'registro', l: 'Registro', s: S.owed.size > 0 && 'hay deudas', f: () => { location.hash = 'historial'; } };

// Ventana chica sobre la pantalla. Se cierra con la ✕, tocando afuera, con Escape o con el "atrás" del celu.
function Ventana({ titulo, onClose, children }) {
  const caja = useRef(null), conLista = useRef(false);
  useLayoutEffect(() => {
    const antes = document.activeElement, tecla = e => { if (e.key === 'Escape' && !document.querySelector('.desp-l')) onClose(); }, atras = e => { if (!e.state?.ventana) onClose(); }; // con una lista abierta, el "atrás" cierra solo la lista
    history.pushState({ ventana: 1 }, ''); addEventListener('popstate', atras); document.addEventListener('keydown', tecla); setTimeout(() => caja.current?.focus({ preventScroll: true }));
    return () => { removeEventListener('popstate', atras); document.removeEventListener('keydown', tecla); deshacerPaso('ventana'); antes?.focus?.({ preventScroll: true }); };
  }, []);
  return html`<${Capa}><div class="tour vent" role="dialog" aria-modal="true" aria-label=${titulo} onPointerDown=${() => { conLista.current = !!document.querySelector('.desp-l'); }} onClick=${e => { if (e.target === e.currentTarget && !conLista.current) onClose(); }}>
    <div class="tour-c card" ref=${caja} tabindex="-1"><div class="vent-h"><h3>${titulo}</h3><button class="cerrar" onClick=${onClose} aria-label="Cerrar">${CRUZ}</button></div>${children}</div></div><//>`;
}

// Anotar a uno o a varios de una: para los que no entran a la app.
function VentanaSumar({ S, c, compartir, onClose }) {
  const [van, setVan] = useState([]), faltan = S.members.filter(m => m.status !== 'inactive' && !S.players.includes(m.id)).sort((a, b) => a.nick.localeCompare(b.nick)), l = van.filter(id => faltan.some(m => m.id === id));
  const anotar = run(async () => { await api.upsert('signups', l.map(member_id => ({ cubo_id: c.id, member_id })), 'cubo_id,member_id'); play('coin'); toast(`${L.enLista(l.map(id => S.mem.get(id).nick))} ${l.length > 1 ? 'quedaron anotados' : 'quedó anotado'}`); onClose(); });
  return html`<${Ventana} titulo="Sumar gente" onClose=${onClose}>
    <div class="chips">${faltan.map(m => html`<button key=${m.id} aria-pressed=${van.includes(m.id)} onClick=${() => { setVan(van.includes(m.id) ? van.filter(x => x !== m.id) : [...van, m.id]); play('tick'); }}>${m.nick}</button>`)}</div>
    <button class="btn" disabled=${!l.length} onClick=${anotar}>${l.length > 1 ? `Anotar a ${l.length}` : 'Anotar'}</button>
    ${compartir && html`<button class="btn ghost" onClick=${compartir}>Mandarles el link</button>`}<//>`;
}

// El nombre de fantasía de este cubo y, el día del cubo, también bajarse (lejos del READY).
function VentanaNombre({ S, c, bajar, onClose }) {
  const mio = S.alias.get(S.me.id) || '', [fan, setFan] = useState(mio), f = fan.trim();
  const usar = run(async e => { e.preventDefault(); const sim = f && L.nickClash(f, S.members.map(m => m.nick), S.me.nick); if (sim) throw new Error(`"${f}" es el apodo de ${sim}: inventá otro nombre.`);
    await api.update('signups', { cubo_id: c.id, member_id: S.me.id }, { alias: f || null }); toast(f ? 'Hoy jugás como ' + f : 'Volviste a tu apodo'); play('up'); onClose(); });
  return html`<${Ventana} titulo=${bajar ? 'Mi lugar' : 'Mi nombre'} onClose=${onClose}>
    <form class="form" onSubmit=${usar}><label class="lbl" for="fan">Nombre de fantasía, solo para este cubo</label><input id="fan" maxlength="24" placeholder="ej: voysinbilletera" value=${fan} onInput=${e => setFan(e.target.value)} />
      <button class="btn" type="submit" disabled=${mio === f}>${mio && !f ? 'Volver a mi apodo' : 'Usar'}</button></form>
    ${bajar && html`<${Confirm2} label="Bajarme del cubo" onYes=${() => { onClose(); bajar(); }} />`}<//>`;
}

// Proponer otro día, desde cualquier cubo. A dónde va esa fecha lo dice el calendario (L.aDondeVa), y se avisa antes de mandarla.
function VentanaProponer({ S, onClose }) {
  const libres = L.sabadosLibres(S.enPie, today()), base = S.principal || {};
  const [campo, setCampo] = useState(false), [d, setD] = useState({ day: libres[0], time: base.start_time || '13:00', hasta: L.masDias(libres[0], 1) }), [elegidos, setElegidos] = useState(null);
  const va = !campo && d.day >= today() ? L.aDondeVa(S.enPie, d.day, today()) : {}, honor = va.que === 'nuevo' ? elegidos || L.paraFestejar(cumplesDe(S), S.cubos, [d.day]) : [];
  const ver = id => { onClose(); irA(rutaCubo(S, id)); }, dia = day => setD({ ...d, day, ...(day ? { hasta: salidaPara(day, d) } : {}) });
  const save = run(async e => {
    e.preventDefault();
    if (!d.day) throw new Error(campo ? 'Elegí la llegada' : 'Elegí el día'); if (d.day < today()) throw new Error('Esa fecha ya pasó');
    if (campo) { if (malCampo(d)) throw new Error(malCampo(d)); await crearCampo([d], base.collection || COLLECTIONS[0], base.format || 'elim'); onClose(); irA('#cucampo'); return; }
    if (va.que === 'ya') return ver(va.c.id);
    if (va.que !== 'nuevo') {
      if (S.cubo_dates.some(f => f.cubo_id === va.c.id && f.day === d.day)) throw new Error(`El ${fmtDay(d.day)} ya está propuesto`);
      await api.insert('cubo_dates', { cubo_id: va.c.id, day: d.day, start_time: d.time || null }); play('up'); ver(va.c.id); return aLaVista('f-' + d.day);
    }
    const [n] = await api.insert('cubos', { status: 'propuesto', day: d.day, start_time: d.time || null, collection: base.collection || COLLECTIONS[0], format: base.format || 'elim', clock_mode: base.clock_mode || 'round', clock_minutes: base.clock_minutes || 40, ...(honor.length ? { honor } : {}) });
    await reloadAll(); play('coin'); toast(`Propuesto el ${fmtDay(d.day)}, con vos adentro`); ver(n.id); // la fecha y tu lugar los pone la base
  });
  const dice = campo ? 'Varios días, un cubo por día.' : { ya: `Ya hay un cubo ${va.c?.status === 'propuesto' ? 'propuesto ' : ''}el ${fmtDay(d.day)}.`, finde: `Es el mismo finde que el cubo del ${fmtDay(va.c?.day)}: queda como otra opción para ese.`, voto: 'Se suma a la votación que está abierta.', nuevo: `Con ${L.ALCANZA} que puedan, sale.${base.day >= today() && base.status !== 'propuesto' ? ` El del ${fmtDay(base.day)} sigue igual.` : ''}` }[va.que];
  return html`<${Ventana} titulo="Proponer" onClose=${onClose}><form class="form" onSubmit=${save}>
    ${!S.campo && html`<div class="seg2" role="group" aria-label="Qué se arma">${[[false, 'Cubo', 'Un día'], [true, 'Cucampo', 'Varios días']].map(([v, l, x]) => html`<button type="button" aria-pressed=${campo === v} onClick=${() => { setCampo(v); play('tick'); }}><b>${l}</b><small>${x}</small></button>`)}</div>`}
    ${!campo && html`<div class="seg2 rapidas" role="group" aria-label="Próximos sábados libres">${libres.map(x => html`<button key=${x} type="button" aria-pressed=${d.day === x} onClick=${() => { dia(x); play('tick'); }}><small>${fmtDay(x).split(' ')[0]}</small><b>${fmtDay(x).split(' ')[1]}</b></button>`)}</div>`}
    <div class="dos"><label><span class="lbl">${campo ? 'Llegada' : 'Otro día'}</span><${Fh} t="date" corto min=${today()} aria-label=${campo ? 'Llegada' : 'Nueva fecha'} value=${d.day} onInput=${e => dia(e.target.value)} /></label>
      <label><span class="lbl">${campo ? 'Salida' : 'Hora'}</span>${campo ? html`<${Fh} t="date" corto min=${d.day || today()} aria-label="Salida" value=${d.hasta} onInput=${e => setD({ ...d, hasta: e.target.value })} />`
        : html`<${Fh} t="time" aria-label="Hora de la nueva fecha" value=${d.time} onInput=${e => setD({ ...d, time: e.target.value })} />`}</label></div>
    ${va.que === 'nuevo' && html`<${Honor} S=${S} value=${honor} onChange=${setElegidos} dias=${[d.day]} />`}
    ${dice && html`<p class="hint">${dice}</p>`}
    <button class="btn" type="submit">${va.que === 'ya' ? 'Verlo' : campo ? 'Proponer cucampo' : 'Proponer'}</button></form><//>`;
}
const aLaVista = id => setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 350);

// El día y la hora de un cubo en armado.
function VentanaCuando({ c, setCubo, soltarDia, onClose }) {
  return html`<${Ventana} titulo=${fmtDay(c.day)} onClose=${onClose}>
    <label class="tinline"><span class="lbl">Arranca</span><${Fh} t="time" aria-label="Hora de inicio" value=${c.start_time || ''} onChange=${e => setCubo({ start_time: e.target.value || null })} /></label>
    <button class="btn ghost" onClick=${() => { onClose(); soltarDia(); }}>Volver a votar el día</button>
    <p class="hint">Los anotados quedan. Para jugar además otro día, tocá Proponer.</p><//>`;
}

// Lo que hace falta para que salga: día, sede y 5. Cada casilla se prende cuando está y, al tocarla, se resuelve ahí. Con las tres se confirma solo.
function Casillas({ S, c, cv, venue, onVer }) {
  const n = S.players.length, paso = c.day && c.day < today(), mia = cv.some(x => x.state === 'proposed' && S.venues.find(v => v.id === x.venue_id)?.owner_id === S.me.id);
  const l = [['cuando', 'cal', c.day && !paso, c.day ? fmtDay(c.day) : 'Día', paso ? 'Ya pasó' : c.day ? (c.start_time ? c.start_time + ' h' : 'Sin hora') : 'Votando'],
    ['sede', 'pin', venue, venue ? venue.name : 'Sede', venue ? 'Lista' : mia ? '¿Tu casa?' : cv.length ? `${cv.length} ${cv.length > 1 ? 'propuestas' : 'propuesta'}` : 'Falta'],
    ['sumar', 'people', n >= L.ALCANZA, n >= L.ALCANZA ? `${n} van` : 'Gente', n >= L.ALCANZA ? 'Alcanza' : `${n === 4 ? 'Falta' : 'Faltan'} ${L.ALCANZA - n}`]];
  return html`<div class="seg2 org casillas" role="group" aria-label="Para que salga">${l.map(([k, i, ok, b, x]) => html`<button key=${k} class=${ok ? 'ok' : 'falta'} onClick=${() => onVer(k)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d=${icons[ok ? 'listo' : i]} fill-rule="evenodd" /></svg><span><b>${b}</b><small>${x}</small></span></button>`)}</div>`;
}

// Lo que me toca de los gastos de este cubo: a favor, en contra o cero. null = no hay gastos.
const miSaldo = (S, c) => {
  const de = t => (S[t] || []).filter(x => x.cubo_id === c.id), ex = de('expenses'); if (!ex.length) return null;
  const gente = [...new Set([...S.players, ...S.drafts.filter(d => d.cubo_id === c.id).flatMap(d => d.seats || [])])];
  return L.settle(ex, de('settlements'), L.quienesPagan(gente.length ? gente : [S.me.id], c.honor), 10, S.cuentaDe(c)).balance.get(S.me.id) || 0;
};

function CuboView({ S, c, lado = '' }) {
  const me = S.me.id;
  const venue = S.venues.find(v => v.id === c.venue_id);
  const ids = S.players, tot = ids.length, inList = ids.includes(me);
  const dates = S.cubo_dates.filter(d => d.cubo_id === c.id).sort((a, b) => a.day.localeCompare(b.day) || (a.start_time || '').localeCompare(b.start_time || ''));
  const cv = S.cubo_venues.filter(x => x.cubo_id === c.id);
  const lastNew = useRef(tot);
  const [banner, setBanner] = useState(''), [ver, setVer] = useState(''), cerrar = () => setVer('');
  const [abierto, setAbierto] = useState(''), caja = useRef(null);
  useEffect(() => { if (abierto) caja.current?.previousElementSibling.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, [abierto]); // con el panel a la vista, para cerrarlo o pasar a otra cosa
  useEffect(() => { if (tot > lastNew.current) { const n = S.name(ids[tot - 1]); setBanner(tot === 8 ? `¡${n} se suma! ${txt('lleno')}` : `¡${n} se suma!`); play(tot === 8 ? 'full' : 'coin'); } lastNew.current = tot; }, [tot]);
  const toggle = run(async () => { if (inList) return void await api.remove('signups', { cubo_id: c.id, member_id: me });
    await api.insert('signups', { cubo_id: c.id });
    if (c.status === 'playing') location.hash = 'torneo'; }); // llegó tarde: en Partida elige si entra ya o espera el próximo draft
  const setCubo = run(async patch => { await api.update('cubos', { id: c.id }, patch); });
  // Con fecha, sede y 5 anotados se confirma solo: avisa al grupo y habilita el READY. No cierra la inscripción.
  const sale = c.status === 'open' && !c.is_test && c.day >= today() && !!c.venue_id && tot >= L.ALCANZA;
  useEffect(() => {
    if (S.viejo || !sale) return; // nunca desde una copia vieja
    const t = setTimeout(() => api.update('cubos', { id: c.id, status: 'open' }, { status: 'confirmed' }).catch(() => {}), 500 + Math.random() * 1500);
    return () => clearTimeout(t);
  }, [S.viejo, sale, c.id]);
  const soltarDia = run(async () => { await guardarDia(c, dates, ids); await setDia({ day: null }); });
  const elegirDia = run(async d => {
    await setDia({ day: d.day, start_time: d.start_time || c.start_time }); play('ding');
    const van = votosDe(S, d).filter(v => v.answer === 'si' && !ids.includes(v.member_id)); // dijo que podía ese día: queda anotado
    if (van.length) await api.upsert('signups', van.map(v => ({ cubo_id: c.id, member_id: v.member_id })), 'cubo_id,member_id');
  });
  const setDia = patch => api.update('cubos', { id: c.id }, { status: 'open', ...patch });
  const dias = c.day ? otroDiaDe(c, dates) : dates.filter(d => d.day >= today()); // van en el mensaje, para que contesten
  const share = () => compartir(`${honorDe(S, c).length ? `🎂 ${nombreCubo(S, c)}: ` : '🃏 Cubo '}${c.day ? fmtDay(c.day) : '(votando fecha)'}${c.start_time ? ' · ' + c.start_time + ' h' : ''}${venue ? ' · ' + venue.name + (venue.address ? ` (${venue.address})` : '') : ''}\n${tot} anotados: ${ids.map(i => S.name(i)).join(', ')}\n${tot < 5 ? `Faltan ${5 - tot} para el mínimo` : tot < 8 ? `Faltan ${8 - tot} para 8` : '¡Estamos!'}\n${dias.length ? `${c.day ? '¿Mejor otro día?' : '¿Qué día podés?'}\n${dias.map(d => renglon(S, d)).join('\n')}\n` : ''}${linkDe(c)}`);
  const votan = d => votosDe(S, d).filter(v => v.answer === 'si').length, boss = bossOf(S, c);
  // El día del cubo, al que ya está le queda "Mi lugar" (el nombre y bajarse, con confirmación), lejos del READY.
  const day = c.status !== 'open', hoy = c.status === 'playing' || (day && c.day === today()), delCampo = !!c.cucampo_id;
  const cuando = [c.is_test && '🧪 Prueba', delCampo && '⛺ Cucampo', diaCucumple(S, c), c.start_time && c.start_time + ' h'].filter(Boolean).join(' · ');
  const de = t => (S[t] || []).filter(x => x.cubo_id === c.id), asado = de('shop_items'), fotos = de('cubo_photos').length, saldo = miSaldo(S, c);
  const otroDia = !delCampo && c.status !== 'playing' && html`<${QueDia} S=${S} c=${c} dates=${dates} boss=${boss} />`;
  const alCampo = id => { location.hash = 'cucampo'; aLaVista(id); }; // en un cucampo la cuenta y las compras son una sola
  const abre = k => ({ abre: true, abierto: abierto === k, f: () => { setAbierto(abierto === k ? '' : k); play('tick'); } });
  return html`${day ? html`<${Bar} title=${nombreCubo(S, c)} sub=${venue ? html`${cuando && html`<span class="cuando">${cuando + ' · '}</span>`}<${Mapa} v=${venue}><span>${venue.name}</span><//>` : cuando} chip=${html`<${EstadoCubo} c=${c} />`} />`
      : html`<${Bar} title=${nombreCubo(S, c)} sub=${[c.is_test && '🧪 Prueba', c.collection].filter(Boolean).join(' · ')} chip=${html`<${EstadoCubo} c=${c} />`} />`}
    <div class=${'body' + lado}><${PendNote} S=${S} />${day && html`<${Instalar} home />`}<${CumpleCerca} S=${S} />
      <${Boletos} S=${S} c=${c} />
      ${!day && c.prize && html`<div class="prize"><${Raw} h=${trophySvg} /><div><p class="lbl">Premio en juego</p>${c.prize}</div></div>`}
      <${Mesa8} S=${S} c=${c} dia=${day} onJoin=${toggle} onMio=${() => setVer('nombre')} />
      ${!day && banner && html`<p class="ready go" key=${banner}>${banner}</p>`}
      <div class="row2">${hoy && inList ? html`<button class="btn" onClick=${() => setVer('nombre')}>Mi lugar</button>` : html`<button class="btn" onClick=${toggle}>${inList ? 'Me bajo' : day ? 'Me sumo' : 'Insert coin'}</button>`}<button class="btn ghost" onClick=${share}>Compartir</button></div>
      ${!day && html`<${Casillas} S=${S} c=${c} cv=${cv} venue=${venue} onVer=${k => k === 'cuando' && !c.day ? aLaVista('votos') : setVer(k)} />
        ${c.day && c.day < today() && html`<p class="warn">El ${fmtDay(c.day)} ya pasó. Votá otro día, o cancelá el cubo en <a href=${'#ajustes/cubo/' + c.id}>Ajustes</a>.</p>`}
        ${c.is_test && html`<p class="hint">🧪 Cubo de prueba: con 2 anotados ya se arranca desde Partida.</p>`}
        ${!c.day && html`<h3 class="sec" id="votos">¿Qué día podés?</h3>${[...dates].sort((a, b) => votan(b) - votan(a)).map(d => html`<${Fecha} key=${d.id} S=${S} d=${d} boss=${boss}><button class="btn ghost small" onClick=${() => elegirDia(d)}>Elegir esta fecha</button><//>`)}
          <${ProponerFecha} c=${c} dates=${dates} />`}`}
      ${!hoy && otroDia}
      <${Botonera} items=${[
        delCampo ? { i: 'grill', l: 'Compras', f: () => alCampo('asado-h') } : { i: 'grill', l: 'Asado', s: asado.length > 0 && `${asado.filter(x => x.done).length} de ${asado.length}`, ...abre('asado') },
        delCampo ? { i: 'money', l: 'Gastos', f: () => alCampo('gastos-h') } : { i: 'money', l: 'Gastos', s: saldo != null && (Math.abs(saldo) > 4 ? (saldo > 0 ? '+' : '−') + money(Math.abs(saldo)) : 'al día'), c: saldo > 4 ? 'pos' : saldo < -4 ? 'neg' : '', ...abre('gastos') },
        S.cubo_photos != null && { i: 'foto', l: 'Fotos', s: fotos > 0 && String(fotos), ...abre('fotos') },
        { i: 'sumar', l: 'Sumar', f: () => setVer('sumar') },
        { i: 'fecha', l: 'Proponer', f: () => setVer('proponer') },
        delCampo ? { i: 'carpa', l: 'Cucampo', vivo: true, f: () => { location.hash = 'cucampo'; } } : botonCampo(S),
        { i: 'gear', l: 'Ajustes', f: () => { location.hash = 'ajustes/cubo/' + c.id; } }, botonPasados(S)]} />
      ${abierto && html`<div class="abierto" key=${abierto} ref=${caja}>${abierto === 'asado' ? html`<${Asado} S=${S} c=${c} />` : abierto === 'gastos' ? html`<${Gastos} S=${S} c=${c} />` : html`<${Fotos} S=${S} c=${c} />`}</div>`}
      ${hoy && otroDia}
      <${Pasados} S=${S} />
    </div>
    ${ver === 'proponer' && html`<${VentanaProponer} S=${S} onClose=${cerrar} />`}
    ${ver === 'sumar' && html`<${VentanaSumar} S=${S} c=${c} compartir=${hoy && inList && share} onClose=${cerrar} />`}
    ${ver === 'nombre' && inList && html`<${VentanaNombre} S=${S} c=${c} bajar=${hoy && toggle} onClose=${cerrar} />`}
    ${ver === 'cuando' && c.day && html`<${VentanaCuando} c=${c} setCubo=${setCubo} soltarDia=${soltarDia} onClose=${cerrar} />`}
    ${ver === 'sede' && html`<${Ventana} titulo="Sede" onClose=${cerrar}><${Venues} S=${S} c=${c} cv=${cv} venue=${venue} setCubo=${p => { setCubo(p); if (p.venue_id) cerrar(); }} boss=${boss} adentro /><//>`}`;
}
const compartir = text => { if (navigator.share) navigator.share({ text }).catch(() => {}); else window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank'); };

// ---------- una propuesta ----------
// Otro día, tirado con un cubo ya armado. El que puede ocupa un lugar; con los 5 llenos la base la pasa a cubo y sigue como cualquiera.
const respuestas = (S, c) => {
  const si = S.anotadosDe(c.id).map(s => s.member_id), d = S.cubo_dates.find(x => x.cubo_id === c.id && x.day === c.day), v = d ? votosDe(S, d).filter(x => !si.includes(x.member_id)) : [];
  const de = a => v.filter(x => x.answer === a).map(x => x.member_id), quizas = de('quizas'), no = de('no'), ya = [...si, ...quizas, ...no];
  return { d, si, quizas, no, faltan: S.members.filter(m => m.status === 'active' && !ya.includes(m.id)).map(m => m.id) };
};
function PropuestaView({ S, c, lado = '' }) {
  const me = S.me.id, r = respuestas(S, c), n = r.si.length, faltan = Math.max(0, L.ALCANZA - n), mia = ['si', 'quizas', 'no'].find(k => r[k].includes(me)), [ver, setVer] = useState(''), cerrar = () => setVer('');
  const antes = useRef(n); useEffect(() => { if (n > antes.current) play('coin'); antes.current = n; }, [n]);
  const contestar = run(async a => {
    if (a === mia) return;
    if (a === 'si') return void await api.insert('signups', { cubo_id: c.id });
    if (mia === 'si') await api.remove('signups', { cubo_id: c.id, member_id: me });
    if (r.d) await api.upsert('date_votes', { date_id: r.d.id, member_id: me, answer: a }); play('up');
  });
  const nicks = l => l.map(id => S.mem.get(id)?.nick || '?').join(', '), hora = c.start_time ? c.start_time + ' h' : '';
  const share = () => compartir([`${honorDe(S, c).length ? '🎂 ' + nombreCubo(S, c) + ': ¿' : '📅 ¿'}podés el ${fmtDay(c.day)}${hora && ', ' + hora}?`, `Pueden ${n} de ${L.ALCANZA}${n ? `: ${nicks(r.si)}` : ''}`, r.quizas.length && `Quizás: ${nicks(r.quizas)}`, r.faltan.length && `Faltan contestar: ${nicks(r.faltan)}`, linkDe(c)].filter(Boolean).join('\n'));
  return html`<${Bar} title=${nombreCubo(S, c)} sub=${[diaCucumple(S, c), hora, 'de ' + (S.mem.get(c.created_by)?.nick || '?')].filter(Boolean).join(' · ')} chip=${html`<${EstadoCubo} c=${c} />`} />
    <div class=${'body' + lado}><${PendNote} S=${S} /><${CumpleCerca} S=${S} />
      <${Boletos} S=${S} c=${c} />
      <div class="mesa8"><div class="plgrid cinco">${Array.from({ length: Math.max(L.ALCANZA, n) }, (_, i) => { const m = S.mem.get(r.si[i]);
        return m ? html`<${Panel} key=${m.id} m=${m} i=${i} top=${m.nick} sel=${m.id === me} honor=${honorDe(S, c).includes(m.id)} />` : html`<${Panel} key=${'v' + i} i=${i} top="—" empty onClick=${mia !== 'si' && i === n ? () => contestar('si') : undefined} />`; })}</div></div>
      <p class="ready go faltan">${faltan ? `${faltan === 1 ? '¡' : ''}Con ${faltan} más, sale${faltan === 1 ? '!' : ''}` : '¡Sale!'}</p>
      <div class="seg3 puedo" role="group" aria-label=${'¿Podés el ' + fmtDay(c.day) + '?'}>${[['si', 'Puedo'], ['quizas', 'Quizás'], ['no', 'No puedo']].map(([k, l]) => html`<button aria-pressed=${mia === k} onClick=${() => contestar(k)}>${l}</button>`)}</div>
      <button class="btn ghost" onClick=${share}>Compartir</button>
      ${[['Quizás', r.quizas], ['No pueden', r.no], ['Faltan contestar', r.faltan]].some(x => x[1].length) && html`<div class="card resp">${[['Quizás', r.quizas], ['No pueden', r.no], ['Faltan contestar', r.faltan]].map(([t, l]) => l.length > 0 && html`<p><b>${t}</b><span class="avrow">${l.map(id => html`<${Av} m=${S.mem.get(id)} />`)}</span><small>${nicks(l)}</small></p>`)}</div>`}
      <${Botonera} items=${[{ i: 'sumar', l: 'Sumar', f: () => setVer('sumar') }, { i: 'fecha', l: 'Proponer', f: () => setVer('proponer') }, botonCampo(S), { i: 'gear', l: 'Ajustes', f: () => { location.hash = 'ajustes/cubo/' + c.id; } }]} />
    </div>
    ${ver === 'proponer' && html`<${VentanaProponer} S=${S} onClose=${cerrar} />`}
    ${ver === 'sumar' && html`<${VentanaSumar} S=${S} c=${c} onClose=${cerrar} />`}`;
}

// ---------- CUCAMPO ----------
// Un campamento de varios días. Es una fila de "cubos" con su propio estado, así que comparte con un cubo los anotados, las fechas,
// la sede, las compras y los gastos. El cubo de cada día se abre solo (campoAlDia) y es un cubo como cualquiera.
const conCubo = (S, c) => { const signups = S.anotadosDe(c.id); return { ...S, cubo: c, signups, players: signups.map(s => s.member_id), alias: new Map(), name: id => S.mem.get(id)?.nick }; };
const CampoTab = ({ S }) => S.campo ? html`<${CampoView} S=${S} c=${S.campo} />` : html`<${NewCubo} S=${S} campo onDone=${cancelo => { if (cancelo) location.hash = 'cubo'; }} />`; // al proponerlo, esta misma pantalla pasa a mostrarlo
function CampoView({ S: todo, c }) {
  const [sumar, setSumar] = useState(false), S = conCubo(todo, c), me = S.me.id, ids = S.players, inList = ids.includes(me), boss = bossOf(S, c), venue = S.venues.find(v => v.id === c.venue_id);
  const dates = S.cubo_dates.filter(d => d.cubo_id === c.id).sort((a, b) => a.day.localeCompare(b.day)), si = d => votosDe(S, d).filter(v => v.answer === 'si').map(v => v.member_id);
  const dias = L.diasCampo(c), va = id => L.diasQueVa(S.signups.find(s => s.member_id === id), c), van = d => ids.filter(id => va(id).includes(d)), paso = !!c.hasta && c.hasta < today();
  const cubos = S.cubos.filter(x => x.cucampo_id === c.id && x.status !== 'cancelled'), cerrados = cubos.filter(x => x.status === 'closed' && x.winner_id), arranco = cubos.length > 0;
  const pie = id => { const v = va(id); return v.length === dias.length ? '' : v.length > 3 ? `${v.length} días` : L.enLista(v.map(d => DAYS[parseDay(d).getDay()])); };
  const toggle = run(async () => { if (inList) return void await api.remove('signups', { cubo_id: c.id, member_id: me }); await api.insert('signups', { cubo_id: c.id }); play(ids.length === 7 ? 'full' : 'coin'); });
  const tocarDia = run(async d => { const v = va(me), n = v.includes(d) ? v.filter(x => x !== d) : [...v, d].sort();
    if (!n.length) throw new Error('Si no vas ningún día, tocá "Me bajo"');
    await api.update('signups', { cubo_id: c.id, member_id: me }, { dias: n.length === dias.length ? null : n }); play('up'); });
  const elegir = run(async d => { await api.update('cubos', { id: c.id }, { day: d.day, hasta: d.hasta }); play('ding');
    const nuevos = si(d).filter(id => !ids.includes(id)); // dijo que podía: queda anotado
    if (nuevos.length) await api.upsert('signups', nuevos.map(member_id => ({ cubo_id: c.id, member_id })), 'cubo_id,member_id'); });
  const soltar = run(async () => { await guardarDia(c, dates, ids); await api.update('cubos', { id: c.id }, { day: null, hasta: null }); });
  const setCubo = run(async patch => { await api.update('cubos', { id: c.id }, patch); });
  const share = () => {
    const lista = l => l.map(id => S.name(id)).join(', '), link = location.origin + location.pathname + '#cucampo', lugar = venue && venue.name + (venue.address ? ` (${venue.address})` : '');
    const t = c.day ? [`⛺ Cucampo: ${fmtRango(c.day, c.hasta)}${lugar ? ' · ' + lugar : ''}`, `${ids.length} anotados: ${ids.map(id => S.name(id) + (pie(id) ? ` (${pie(id)})` : '')).join(', ')}`, link]
      : ['⛺ ¿Cuándo podés para el cucampo?', ...dates.map(d => `${fmtRango(d.day, d.hasta)}: ${si(d).length} ${si(d).length === 1 ? 'puede' : 'pueden'}${si(d).length ? ` (${lista(si(d))})` : ''}`), lugar && 'En ' + lugar, link].filter(Boolean);
    if (navigator.share) navigator.share({ text: t.join('\n') }).catch(() => {}); else window.open('https://wa.me/?text=' + encodeURIComponent(t.join('\n')), '_blank');
  };
  // Cada día: el que ganó, el cubo en juego o cuántos van; el que está anotado marca ahí mismo si va.
  const filaDia = d => { const x = cubos.find(y => y.day === d), n = van(d).length, gano = x?.status === 'closed' && S.mem.get(x.winner_id);
    return html`<li key=${d}><span>${fmtDay(d)}</span>${gano ? html`<a class="link" href=${'#historial/' + x.id}>♛ ${gano.nick}</a>`
      : x && todo.enPie.some(y => y.id === x.id) ? html`<a class="link" href=${rutaCubo(todo, x.id)}>${x.status === 'playing' ? 'En juego' : 'Ver el cubo'} ›</a>` : d < today() ? html`<small class="mute">sin cubo</small>` : html`<small class="mute">${n} ${n === 1 ? 'va' : 'van'}</small>`}
      ${inList && !gano && d >= today() && html`<div class="seg3"><button aria-pressed=${va(me).includes(d)} aria-label=${'Voy el ' + fmtDay(d)} onClick=${() => tocarDia(d)}>${va(me).includes(d) ? '✓ Voy' : 'No voy'}</button></div>`}</li>`; };
  // Una final entre los que ganaron cada día es opcional: se anota acá y no suma a la Copa.
  const ganaron = [...new Set(cerrados.map(x => x.winner_id))], fin = cerrados.length > 1 && (paso || dias.every(d => d < today() || cerrados.some(x => x.day === d)));
  const campeon = fin && S.mem.get(c.winner_id || (ganaron.length === 1 ? ganaron[0] : null));
  // Mientras se vota, lo primero es la fecha; después, la gente.
  const gente = html`${paso ? html`<div class="dplayers">${ids.map(i => html`<span class=${i === me ? 'me' : ''}><${Av} m=${S.mem.get(i)} /><b>${S.name(i)}</b>${pie(i) && html`<small class="sld">${pie(i)}</small>`}</span>`)}</div>`
        : html`<${Mesa8} S=${S} c=${c} onJoin=${toggle} pie=${pie} />
          <div class="row2"><button class="btn" onClick=${toggle}>${inList ? 'Me bajo' : 'Me sumo'}</button><button class="btn ghost" onClick=${share}>Compartir</button></div>
          <${Botonera} items=${[c.day && !arranco && { i: 'fecha', l: 'Cambiar la fecha', f: soltar }, { i: 'sumar', l: 'Sumar gente', f: () => setSumar(true) }]} ancho />
          ${sumar && html`<${VentanaSumar} S=${S} c=${c} onClose=${() => setSumar(false)} />`}`}`;
  const fecha = html`<h3 class="sec">${c.day ? 'Días' : 'Fecha'}</h3>
      ${c.day ? html`<ul class="dlines dias">${dias.map(filaDia)}</ul>`
        : html`${[...dates].sort((a, b) => si(b).length - si(a).length).map(d => html`<${Fecha} key=${d.id} S=${S} d=${d} boss=${boss}><button class="btn ghost small" onClick=${() => elegir(d)}>Elegir esta fecha</button><//>`)}
          <${ProponerFecha} c=${c} dates=${dates} />`}`;
  return html`<${Bar} title="Cucampo" sub=${html`<span class="cuando">${c.day ? fmtRango(c.day, c.hasta) : 'Votando la fecha'}${venue ? ' · ' : ''}</span>${venue && html`<${Mapa} v=${venue}><span>${venue.name}</span><//>`}`} chip=${html`<a class="crown" href="#cubo">◀ Volver</a>`} />
    <div class="body">
      ${campeon && html`<div class="hero champ"><${Av} m=${campeon} cls="av56" /><div><p class="lbl">Campeón del cucampo</p><p class="t">🏆 ${campeon.nick}</p></div>${c.winner_id && html`<button class="link" onClick=${() => setCubo({ winner_id: null })}>Cambiar</button>`}</div>`}
      ${fin && !campeon && html`<div class="card form"><p class="lbl">¿Jugaron una final entre los ganadores? Ganó…</p><div class="chips">${ganaron.map(id => html`<button onClick=${() => { setCubo({ winner_id: id }); play('full'); }}>${S.name(id)}</button>`)}</div></div>`}
      ${c.day ? html`${gente}${fecha}` : html`${fecha}${gente}`}
      ${!paso && html`<h3 class="sec">Sede</h3>
        <${Venues} S=${S} c=${c} cv=${S.cubo_venues.filter(x => x.cubo_id === c.id)} venue=${venue} setCubo=${setCubo} boss=${boss} />
        <${Asado} S=${S} c=${c} />`}
      <${Gastos} S=${S} c=${c} players=${S.playersOf(c.id)} grupos=${ids.some(pie) ? dias.map(d => ({ l: 'Los del ' + fmtDay(d), ids: van(d) })).filter(g => g.ids.length) : []} />
      ${boss && !cubos.some(x => x.status !== 'confirmed') && !paso && html`<${Confirm2} label="Cancelar cucampo" onYes=${run(async () => { await api.update('cubos', { id: c.id }, { status: 'cancelled' }); location.hash = 'cubo'; })} />`}
    </div>`;
}

const money = n => '$' + Number(n || 0).toLocaleString('es-AR', { maximumFractionDigits: 2 });
// "12.000", "12000", "1.234,50", "$ 3500" → número.
const parseMoney = t => {
  let x = String(t || '').replace(/[^\d.,]/g, '');
  if (x.includes(',')) x = x.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(x)) x = x.replace(/\./g, '');
  return Number(x);
};

function Asado({ S, c }) {
  const me = S.me.id;
  const items = (S.shop_items || []).filter(x => x.cubo_id === c.id).sort((a, b) => (a.created_at || '').localeCompare(b.created_at || ''));
  const [it, setIt] = useState(''), [q, setQ] = useState('');
  const add = run(async e => { e.preventDefault(); if (!it.trim()) throw new Error('¿Qué hay que llevar?'); await api.insert('shop_items', { cubo_id: c.id, item: it.trim().slice(0, 60), qty: q.trim().slice(0, 20) || null }); setIt(''); setQ(''); play('up'); });
  const typical = run(async () => { await api.insert('shop_items', L.asadoList(Math.max(S.players.length, 5)).map(([item, qty]) => ({ cubo_id: c.id, item, qty: qty || null }))); play('coin'); });
  const upd = (x, patch) => run(() => api.update('shop_items', { id: x.id }, patch))();
  const done = items.filter(x => x.done).length;
  const exOf = x => x.expense_id && (S.expenses || []).find(e => e.id === x.expense_id);
  const [priceFor, setPriceFor] = useState(null), [price, setPrice] = useState('');
  const savePrice = run(async (e, x) => {
    e.preventDefault();
    const n = parseMoney(price); if (!(n > 0)) throw new Error('Poné cuánto salió (ej: 12000)');
    const payer = x.who || me, ex = exOf(x);
    if (ex) await api.update('expenses', { id: ex.id }, { amount: n, payer_id: payer, concept: x.item.slice(0, 60) });
    else { const [ne] = await api.insert('expenses', { cubo_id: c.id, concept: x.item.slice(0, 60), amount: n, payer_id: payer }); await api.update('shop_items', { id: x.id }, { expense_id: ne.id, who: payer, done: true }); }
    setPriceFor(null); setPrice(''); play('coin'); toast(`${x.item}: ${money(n)}, pagó ${payer === me ? 'vos' : S.name(payer)}. Ya está en Gastos.`);
  });
  return html`<section class="dsec" aria-labelledby="asado-h">
    <h3 class="sec" id="asado-h"><${Icon} k="grill" /> Asado ${items.length > 0 && html`<span class="mute">· ${done}/${items.length} listos</span>`}</h3>
    ${items.length === 0 && html`<button class="btn ghost" onClick=${typical}>Cargar lista típica para ${Math.max(S.players.length, 5)}</button>`}
    <ul class="shop">${items.map(x => html`<li key=${x.id} class=${x.done ? 'done' : ''}>
      <button class="chk" aria-pressed=${!!x.done} aria-label=${(x.done ? 'Desmarcar ' : 'Marcar listo ') + x.item} onClick=${() => upd(x, { done: !x.done })}>✓</button>
      <span class="it"><b>${x.item}</b><small>${[x.qty, exOf(x) && `${money(exOf(x).amount)} · pagó ${exOf(x).payer_id === me ? 'yo' : S.name(exOf(x).payer_id)}`].filter(Boolean).join(' · ')}</small>
        ${priceFor === x.id ? html`<form class="prow" onSubmit=${e => savePrice(e, x)}><input aria-label=${'Cuánto salió ' + x.item} inputmode="decimal" placeholder="$ cuánto salió" value=${price} onInput=${e => setPrice(e.target.value)} /><button class="btn small" type="submit">OK</button><button class="link" type="button" onClick=${() => setPriceFor(null)}>✕</button></form>`
          : html`<button class="link pr" onClick=${() => { setPriceFor(x.id); setPrice(exOf(x) ? String(exOf(x).amount) : ''); }}>${exOf(x) ? 'Cambiar precio' : '$ Poner precio'}</button>`}</span>
      ${x.who ? html`<button class="whob" title=${x.who === me ? 'Tocá para soltarlo' : ''} onClick=${() => x.who === me && upd(x, { who: null })}><${Av} m=${S.mem.get(x.who)} />${x.who === me ? 'Yo' : S.name(x.who)}</button>`
        : html`<button class="btn ghost small" onClick=${() => { upd(x, { who: me }); play('coin'); }}>Lo llevo</button>`}
      <button class="del" aria-label=${'Borrar ' + x.item} onClick=${run(() => api.remove('shop_items', { id: x.id }))}>✕</button></li>`)}</ul>
    <form class="addrow" onSubmit=${add}><input placeholder="Agregar (ej: Fernet)" aria-label="Qué hace falta" maxlength="60" value=${it} onInput=${e => setIt(e.target.value)} /><input class="qty" placeholder="Cant." aria-label="Cantidad" maxlength="20" value=${q} onInput=${e => setQ(e.target.value)} /><button class="btn ghost small" type="submit" aria-label="Agregar a la lista">+</button></form>
  </section>`;
}

// Las formas de dividir. Días y noches, solo en un cucampo; montos, solo en un gasto (la cuenta entera no tiene monto).
const REPARTOS = [['iguales', 'Partes iguales', 'en partes iguales'], ['dias', 'Por día', 'por día', 'Según los días que va cada uno'], ['noches', 'Por noche', 'por noche', 'Para la casa: el que no duerme no paga'],
  ['partes', 'Por partes', 'por partes', 'El que cuenta doble, la mitad o nada'], ['porcentaje', 'Por porcentaje', 'por porcentaje'], ['montos', 'Montos a mano', 'con montos a mano', 'Lo que consumió cada uno']];
const comoDivide = r => REPARTOS.find(([m]) => m === (r?.m || 'iguales'))[2];
// Mientras se edita, los valores son lo que se escribió.
const borrador = r => ({ m: r?.m || 'iguales', v: Object.fromEntries(Object.entries(r?.v || {}).map(([id, x]) => [id, r.m === 'partes' ? x : num(x)])) });
const reglaDe = (d, ids) => { const v = Object.fromEntries(Object.entries(d.v).filter(([id, x]) => ids.includes(id) && (d.m === 'partes' ? x !== 1 : /\d/.test(x))).map(([id, x]) => [id, d.m === 'partes' ? x : parseMoney(x) || 0])); return Object.keys(v).length ? { m: d.m, v } : { m: d.m }; };
const faltaDe = (r, ids, monto) => { if (r.m === 'partes' && ids.length && ids.every(id => r.v?.[id] === 0)) return 'Alguien tiene que pagar';
  if (r.m !== 'porcentaje' && (r.m !== 'montos' || !(monto > 0))) return ''; const { falta } = L.cierre(r, ids, monto), n = Math.round(Math.abs(falta) * 100) / 100; return n ? `${falta > 0 ? 'Falta repartir' : 'Te pasaste por'} ${r.m === 'montos' ? money(n) : num(n) + '%'}` : ''; };
const num = x => Number(x).toLocaleString('es-AR', { maximumFractionDigits: 2 });
function Reparto({ S, c, d, onD, ids, cuenta, monto, titulo }) {
  const r = reglaDe(d, ids), toca = monto > 0 && L.repartir({ amount: monto, split: ids, reparto: r }, ids, cuenta), falta = faltaDe(r, ids, monto), poner = (id, x) => onD({ ...d, v: { ...d.v, [id]: x } });
  const cada = (d.m === 'porcentaje' || (d.m === 'montos' && monto > 0)) && L.cierre(r, ids, monto || 0).cada;
  const valor = id => { const quien = S.name(id);
    if (d.m === 'partes') { const x = d.v[id] ?? 1; return html`<span class="pasos"><button type="button" aria-label=${'Menos para ' + quien} disabled=${x <= 0} onClick=${() => poner(id, x - .5)}>−</button><b>${num(x)}</b><button type="button" aria-label=${'Más para ' + quien} disabled=${x >= 20} onClick=${() => poner(id, x + .5)}>+</button></span>`; }
    if (d.m === 'porcentaje' || d.m === 'montos') return html`<label class="mto">${d.m === 'montos' && '$'}<input inputmode="decimal" aria-label=${(d.m === 'montos' ? 'Monto de ' : 'Porcentaje de ') + quien} placeholder=${cada === false ? '' : num(cada)} value=${d.v[id] ?? ''} onInput=${e => poner(id, e.target.value)} />${d.m === 'porcentaje' && '%'}</label>`;
    if (!cuenta[d.m]) return null; const n = cuenta[d.m](id), u = d.m === 'dias' ? 'día' : 'noche'; return html`<small class="mute">${n} ${n === 1 ? u : u + 's'}</small>`; };
  return html`<p class="lbl">${titulo}</p>
    <${Desplegable} label=${titulo} value=${d.m} onChange=${m => onD(m === cuenta.reparto?.m ? borrador(cuenta.reparto) : { m, v: {} })} options=${REPARTOS.filter(([m]) => (c.cucampo || !['dias', 'noches'].includes(m)) && (monto !== undefined || m !== 'montos')).map(([v, l, , sub]) => ({ v, l, sub }))} />
    ${d.m !== 'iguales' && (d.m !== 'dias' && d.m !== 'noches' || cuenta[d.m]) && html`<ul class="reps">${ids.map(id => html`<li key=${id}><span>${S.name(id)}</span>${valor(id)}${toca && d.m !== 'montos' && html`<span class="xa">${money(Math.round(toca.get(id) / 100))}</span>`}</li>`)}</ul>`}
    ${falta && html`<p class="warn">${falta}</p>`}`;
}
// La forma de toda la cuenta: vale para los gastos que no tengan una propia.
function RepartoCuenta({ S, c, ids, cuenta }) {
  const [d, setD] = useState(null), r = d && reglaDe(d, ids);
  const guardar = run(async () => { const f = faltaDe(r, ids); if (f) throw new Error(f); await api.update('cubos', { id: c.id }, { reparto: L.mismaRegla(r, null) ? null : r }); setD(null); play('ding'); toast('Listo: la cuenta se divide ' + comoDivide(r)); });
  return html`<div class="form"><${Reparto} S=${S} c=${c} d=${d || borrador(c.reparto)} onD=${setD} ids=${ids} cuenta=${cuenta} titulo="La cuenta se divide" />
    ${d && !L.mismaRegla(r, c.reparto) && html`<div class="row2"><button class="btn" onClick=${guardar}>Guardar</button><button class="btn ghost" onClick=${() => setD(null)}>Cancelar</button></div>`}</div>`;
}

function Gastos({ S, c, players: pl, grupos = [] }) {
  const me = S.me.id;
  const ex = (S.expenses || []).filter(x => x.cubo_id === c.id).sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
  const st = (S.settlements || []).filter(x => x.cubo_id === c.id).sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
  // Entran en "entre todos" los anotados y también quien jugó algún draft aunque después se haya bajado.
  const base = [...new Set([...(pl || S.players), ...S.drafts.filter(d => d.cubo_id === c.id).flatMap(d => d.seats || [])])];
  const players = base.length ? base : [me];
  const pagan = L.quienesPagan(players, c.honor), gratis = players.filter(id => !pagan.includes(id)); // en un cucumple, quien cumple no paga
  const cuenta = S.cuentaDe(c), { balance, transfers } = L.settle(ex, st, pagan, 10, cuenta);
  const total = ex.reduce((t, e) => t + Number(e.amount), 0);
  const [concept, setConcept] = useState(''), [amount, setAmount] = useState(''), [payer, setPayer] = useState(me);
  const [pick, setPick] = useState(null); // null = todos
  const [rep, setRep] = useState(null); // null = como la cuenta
  const [open, setOpen] = useState(false), [ver, setVer] = useState(null); // open: true o el gasto que se cambia
  const people = [...new Set([...players, ...S.members.filter(m => m.status === 'active').map(m => m.id)])];
  const d = rep || borrador(c.reparto), entre = pick || pagan;
  const abrir = e => { setConcept(e ? e.concept : ''); setAmount(e ? num(e.amount) : ''); setPayer(e ? e.payer_id : me); setPick(e?.split?.length ? e.split : null); setRep(e?.reparto ? borrador(e.reparto) : null); setOpen(e || true); setVer(null); };
  const add = run(async e => {
    e.preventDefault();
    const n = parseMoney(amount), regla = reglaDe(d, entre), falta = faltaDe(regla, entre, n), ya = open !== true && open;
    if (!concept.trim()) throw new Error('¿En qué se gastó?');
    if (!(n > 0)) throw new Error('Poné un monto válido (ej: 12000)');
    if (pick && !pick.length) throw new Error('Elegí entre quiénes se divide');
    if (falta) throw new Error(falta);
    const x = { concept: concept.trim().slice(0, 60), amount: n, payer_id: payer, split: pick, reparto: L.mismaRegla(regla, c.reparto) ? null : regla };
    if (ya) await api.update('expenses', { id: ya.id }, x); else await api.insert('expenses', { cubo_id: c.id, ...x });
    abrir(); setOpen(false); play('coin'); toast(ya ? `${x.concept}: guardado` : `${money(n)} cargados`);
  });
  const [payQ, setPayQ] = useState(null);
  const pay = run(async t => { await api.insert('settlements', { cubo_id: c.id, from_id: t.from, to_id: t.to, amount: t.amount }); setPayQ(null); play('ding'); toast(`Anotado: ${S.name(t.from)} le pasó ${money(t.amount)} a ${S.name(t.to)}`); });
  const bd = L.breakdown(ex, st, pagan, cuenta), afuera = bd.outsiders.filter(id => !gratis.includes(id));
  const allAll = ex.every(e => !e.split?.length && L.mismaRegla(e.reparto || c.reparto, null));
  const copy = t => navigator.clipboard?.writeText(t).then(() => toast('Alias copiado: ' + t), () => toast(t));
  const mine = balance.get(me) || 0, boss = bossOf(S, c);
  return html`<section class="dsec" aria-labelledby="gastos-h">
    <h3 class="sec" id="gastos-h"><${Icon} k="money" /> Gastos ${ex.length > 0 && html`<span class="mute">· ${money(total)} en total</span>`}</h3>
    ${ex.length > 0 && html`<div class=${'mybal ' + (mine > 4 ? 'pos' : mine < -4 ? 'neg' : '')}>${mine > 4 ? `Te deben ${money(mine)}` : mine < -4 ? `Debés ${money(-mine)}` : gratis.includes(me) ? '🎂 Es tu cucumple: no pagás' : 'Estás al día'}</div>`}
    ${transfers.length > 0 && html`<div class="xfers">${transfers.map(t => { const to = S.mem.get(t.to);
      return html`<div class=${'xf ' + (t.from === me ? 'me' : '')}><span class="xw"><${Av} m=${S.mem.get(t.from)} /><b>${S.name(t.from)}</b><i>→</i><${Av} m=${to} /><b>${S.name(t.to)}</b></span><span class="xa">${money(t.amount)}</span>
        <button class="xpay" onClick=${() => setPayQ(payQ === t.from + t.to ? null : t.from + t.to)} aria-label=${`Marcar pagado: ${S.name(t.from)} a ${S.name(t.to)}`}>✓</button>
        ${payQ === t.from + t.to && html`<span class="rmq payq">¿${t.from === me ? 'Ya le pasaste' : `${S.name(t.from)} ya le pasó`} ${money(t.amount)}? <button class="link" onClick=${() => pay(t)}>Sí, pagado</button> <button class="link" onClick=${() => setPayQ(null)}>No</button></span>`}
        ${to?.pay_alias && html`<button class="link xal" onClick=${() => copy(to.pay_alias)}>Copiar alias de ${S.name(t.to)}: ${to.pay_alias}</button>`}</div>`; })}</div>`}
    ${(ex.length > 0 || (boss && c.cucampo)) && html`<details class="more how"><summary>¿Cómo se divide?</summary>
      ${boss && html`<${RepartoCuenta} S=${S} c=${c} ids=${pagan} cuenta=${cuenta} />`}
      ${ex.length > 0 && html`<p>${allAll ? html`Total ${money(total)} entre ${gratis.length ? `los ${pagan.length} que pagan` : `los ${players.length} anotados`}: <b>${money(Math.round(total / pagan.length))} cada uno</b>.` : html`Total ${money(total)}. Tocá un gasto para ver cuánto le toca a cada uno.`}${' '}Lo que pagaste se te descuenta, y los pagos ya marcados con ✓ también. Los montos se redondean a $10.</p>
      ${afuera.length > 0 && html`<p class="warn">${afuera.map(id => S.name(id)).join(', ')} pagó pero no está anotado: no entra en la división y se le devuelve todo. Si viene, anotalo.</p>`}
      <ul class="bd">${bd.rows.map(r => html`<li class=${r.id === me ? 'me' : ''}><span class="bdn"><b>${S.name(r.id)}</b><span class=${r.net > 4 ? 'pos' : r.net < -4 ? 'neg' : ''}>${Math.abs(r.net) <= 4 ? 'al día' : (r.net > 0 ? 'le deben ' : 'debe ') + money(Math.round(Math.abs(r.net)))}</span></span>
        <small>pagó ${money(Math.round(r.paid))} · le toca ${money(Math.round(r.share))}${r.sent ? ' · ya pasó ' + money(Math.round(r.sent)) : ''}${r.received ? ' · ya recibió ' + money(Math.round(r.received)) : ''}</small></li>`)}</ul>
      <p class="hint">"Entre todos" es entre los anotados de ahora${gratis.length > 0 && `, menos ${nicksDe(S, gratis)}`}: si alguien se anota o se baja, se recalcula. Para un gasto de algunos, elegí "Algunos" al cargarlo.</p>`}
    </details>`}
    ${ex.length > 0 && !transfers.length && html`<p class="hint">Todo saldado ✓</p>`}
    ${(() => { const who = players.filter(id => (S.carry.get(id) || 0) > 4 && c.status !== 'closed' && c.status !== 'cancelled');
      return who.length > 0 && html`<p class="warn">Ojo al cobrar: ${who.map(id => `${S.name(id)} arrastra ${money(S.carry.get(id))}`).join(', ')} de cubos anteriores (abajo, en Cubos pasados).</p>`; })()}
    ${open || !ex.length ? html`<form class="card form gform" onSubmit=${add}>
        <div class="row2"><input aria-label="Concepto" placeholder="Concepto (ej: carne)" maxlength="60" value=${concept} onInput=${e => setConcept(e.target.value)} /><input aria-label="Monto" inputmode="decimal" placeholder="$ monto" value=${amount} onInput=${e => setAmount(e.target.value)} /></div>
        <label class="lbl" for="gp">Pagó</label><${Desplegable} id="gp" label="Pagó" value=${payer} onChange=${setPayer} options=${people.map(id => ({ v: id, l: id === me ? 'Yo (' + S.name(id) + ')' : S.name(id), av: S.mem.get(id) }))} />
        <p class="lbl">Se divide entre</p>
        ${gratis.length > 0 && html`<p class="hint">🎂 ${nicksDe(S, gratis)} no ${gratis.length > 1 ? 'pagan' : 'paga'}: es su cucumple.</p>`}
        <div class="seg2"><button type="button" aria-pressed=${!pick} onClick=${() => setPick(null)}><b>Todos (${pagan.length})</b></button><button type="button" aria-pressed=${!!pick} onClick=${() => setPick(pick || [...pagan])}><b>Algunos</b></button></div>
        ${pick && grupos.length > 0 && html`<div class="chips">${grupos.map(g => html`<button type="button" aria-pressed=${g.ids.length === pick.length && g.ids.every(id => pick.includes(id))} onClick=${() => setPick(g.ids)}>${g.l}</button>`)}</div>`}
        ${pick && html`<div class="chips">${players.map(id => html`<button type="button" aria-pressed=${pick.includes(id)} onClick=${() => setPick(pick.includes(id) ? pick.filter(x => x !== id) : [...pick, id])}>${S.name(id)}</button>`)}</div>`}
        <${Reparto} S=${S} c=${c} d=${d} onD=${setRep} ids=${entre} cuenta=${cuenta} monto=${parseMoney(amount) || 0} titulo="Cómo se divide" />
        <div class="row2"><button class="btn" type="submit">${open && open !== true ? 'Guardar' : 'Cargar gasto'}</button>${ex.length > 0 && html`<button type="button" class="btn ghost" onClick=${() => { abrir(); setOpen(false); }}>Cancelar</button>`}</div>
      </form>` : html`<button class="btn ghost" onClick=${() => abrir()}>+ Cargar gasto</button>`}
    ${ex.length > 0 && html`<ul class="exl">${ex.map(e => { const mio = boss || e.created_by === me || e.payer_id === me, regla = e.reparto || c.reparto;
      return html`<li key=${e.id}><button class="exq" aria-expanded=${ver === e.id} onClick=${() => setVer(ver === e.id ? null : e.id)}><b>${e.concept}</b><small>pagó ${S.name(e.payer_id)} · ${e.split?.length ? 'entre ' + e.split.length : 'entre todos'}${L.mismaRegla(regla, null) ? '' : ', ' + comoDivide(regla)}</small></button><span class="xa">${money(e.amount)}</span>
      ${mio && html`<button class="del" aria-label=${'Borrar gasto ' + e.concept} onClick=${run(() => api.remove('expenses', { id: e.id }))}>✕</button>`}
      ${ver === e.id && html`<p class="exd">${[...L.repartir(e, pagan, cuenta)].map(([id, n]) => html`<span><b>${S.name(id)}</b> ${money(Math.round(n / 100))}</span>`)}${mio && html`<button class="link" onClick=${() => abrir(e)}>Cambiar</button>`}</p>`}</li>`; })}</ul>`}
    ${st.length > 0 && html`<details class="more"><summary>Pagos hechos (${st.length})</summary><ul class="exl">${st.map(x => html`<li key=${x.id}><span>${S.name(x.from_id)} le pasó a ${S.name(x.to_id)}</span><span class="xa">${money(x.amount)}</span>${(boss || [x.from_id, x.to_id, x.created_by].includes(me)) && html`<button class="del" aria-label="Deshacer pago" onClick=${run(() => api.remove('settlements', { id: x.id }))}>✕</button>`}</li>`)}</ul></details>`}
  </section>`;
}

// Lo que me deben o debo de cubos cerrados, y el acceso al registro.
// Chiste interno: "Feliz viernes, Lucas. No hay nada programado".
const feliz = S => cumplenHoy(S).includes(S.me.id) ? 'Feliz cumple ' + S.me.nick : 'Feliz ' + new Date().toLocaleDateString('es-AR', { weekday: 'long', timeZone: 'America/Argentina/Buenos_Aires' }) + ' ' + S.me.nick;

function Pasados({ S }) {
  const me = S.me.id;
  let mine = 0; for (const r of S.owed.values()) mine += r.balance.get(me) || 0;
  const yo = Math.abs(mine) > 4; if (!yo && !S.oldDebts.length) return null;
  return html`<section class="dsec">
    <h3 class="sec">Cubos pasados</h3>
    ${yo && html`<a class=${'mybal aslink ' + (mine > 0 ? 'pos' : 'neg')} href="#historial">${mine > 0 ? `De cubos pasados te deben ${money(mine)}` : `De cubos pasados debés ${money(-mine)}`}</a>`}
    <${OldDebts} S=${S} />
  </section>`;
}
function OldDebts({ S }) {
  const me = S.me.id, list = S.oldDebts;
  const [q, setQ] = useState(null);
  if (!list.length) return null;
  const k = t => t.cubo.id + t.from + t.to;
  const pay = run(async t => { await api.insert('settlements', { cubo_id: t.cubo.id, from_id: t.from, to_id: t.to, amount: t.amount }); setQ(null); play('ding'); toast(`Anotado: ${S.name(t.from)} le pasó ${money(t.amount)} a ${S.name(t.to)}`); });
  const total = list.reduce((a, t) => a + t.amount, 0), minePart = list.some(t => t.from === me || t.to === me);
  return html`<details class="more olddebts" open=${minePart}><summary>Deudas de cubos anteriores (${list.length}) · ${money(total)}</summary>
    <div class="xfers">${list.map(t => { const to = S.mem.get(t.to);
      return html`<div class=${'xf ' + (t.from === me ? 'me' : '')}><span class="xw"><${Av} m=${S.mem.get(t.from)} /><b>${S.name(t.from)}</b><i>→</i><${Av} m=${to} /><b>${S.name(t.to)}</b></span><span class="xa">${money(t.amount)}</span>
        <button class="xpay" onClick=${() => setQ(q === k(t) ? null : k(t))} aria-label=${`Marcar pagado: ${S.name(t.from)} a ${S.name(t.to)}`}>✓</button>
        <a class="link xal" href=${'#historial/' + t.cubo.id}>${t.cubo.cucampo ? nombreCubo(S, t.cubo) : `Cubo ${t.cubo.day ? fmtDay(t.cubo.day) : ''}`}${t.cubo.status === 'cancelled' ? ' (cancelado)' : ''}</a>
        ${q === k(t) && html`<span class="rmq payq">¿${t.from === me ? 'Ya le pasaste' : `${S.name(t.from)} ya le pasó`} ${money(t.amount)}? <button class="link" onClick=${() => pay(t)}>Sí, pagado</button> <button class="link" onClick=${() => setQ(null)}>No</button></span>`}</div>`; })}</div>
    <p class="hint">Cada deuda queda en su cubo hasta que se marque pagada: no se suma al cubo nuevo.</p>
  </details>`;
}

// Registro: cada cubo cerrado con su foto de admin, resultado, fotos del día y gastos por saldar.
function HistTab({ S, arg }) {
  const c = arg && S.cubos.find(x => x.id === arg);
  if (c?.status === 'cucampo') return html`<${CampoView} S=${S} c=${c} />`;
  if (c) {
    const players = S.playersOf(c.id), adminPh = (S.cubo_photos || []).find(p => p.cubo_id === c.id && p.kind === 'admin');
    const venue = S.venues.find(v => v.id === c.venue_id);
    const drafts = S.drafts.filter(d => d.cubo_id === c.id).sort((a, b) => a.n - b.n);
    // A quien jugó solo una parte se le marca cuál.
    const parte = i => { const en = drafts.filter(d => (d.seats || []).includes(i)), con = d => L.conSealed(d, S.matches).has(i);
      return en.length && (en.length < drafts.length || en.some(con)) ? en.map(d => `draft ${d.n}${con(d) ? ' con sealed' : ''}`).join(' y ') : ''; };
    const revive = run(async () => { await api.update('cubos', { id: c.id }, { status: c.cucampo ? 'cucampo' : 'open' }); toast(c.cucampo ? 'Cucampo reactivado' : 'Cubo reactivado'); location.hash = c.cucampo ? 'cucampo' : 'cubo/' + c.id; }), otro = c.cucampo ? S.campo : S.enPie.find(x => !x.is_test && !x.cucampo_id && (c.day ? x.day === c.day : !x.day));
    if (c.status !== 'closed') return html`<${Bar} title=${nombreCubo(S, c)} sub=${c.status === 'cancelled' ? 'Cancelado' : 'En curso'} chip=${html`<a class="crown" href="#historial">◀ Registro</a>`} />
      <div class="body">
        ${c.status === 'cancelled' && html`<p class="hint">Este ${c.cucampo ? 'cucampo' : 'cubo'} se canceló. ${c.cucampo_id ? '' : `Si fue sin querer, se puede reactivar${otro ? c.cucampo ? ' cuando no haya otro armándose' : c.day ? ' cuando no haya otro ese día' : ' cuando no haya otro votando el día' : ''}.`}</p>
          ${!otro && !c.cucampo_id && (S.adminId === S.me.id || isModOf(S) || c.created_by === S.me.id
            ? html`<${Confirm2} label=${c.cucampo ? 'Reactivar este cucampo' : 'Reactivar este cubo'} onYes=${revive} />
              <${Confirm2} label="Borrar definitivamente" onYes=${run(async () => { await api.rpc('delete_cubo', { p_cubo: c.id }); await reloadAll(); toast('Cubo borrado'); location.hash = 'historial'; })} />`
            : html`<p class="hint">Lo puede reactivar ${S.name(c.created_by) || 'quien lo armó'}, el Admin o un moderador.</p>`)}`}
        ${c.cucampo_id && html`<${Fotos} S=${S} c=${c} title="Fotos" />`}
        <${Gastos} S=${S} c=${c} players=${players} />
      </div>`;
    return html`<${Bar} title=${nombreCubo(S, c)} sub=${[diaCucumple(S, c), venue?.name, c.collection].filter(Boolean).join(' · ') || 'Registro'} chip=${html`<a class="crown" href="#historial">◀ Registro</a>`} />
      <div class="body">
        <div class="hero">${adminPh ? html`<img class="hph" src=${adminPh.url} alt="Foto del admin" />` : html`<${Av} m=${S.mem.get(c.winner_id)} cls="av56" />`}
          <div><p class="lbl">Ganó y quedó de admin</p><p class="t">♛ ${S.mem.get(c.winner_id)?.nick || '—'}</p>${c.finalist_id && c.finalist_id !== c.winner_id && html`<p>Final contra ${S.mem.get(c.finalist_id)?.nick}</p>`}<small class="mute">${c.players || players.length} jugadores${c.category && c.category !== 'cubo' ? ' · ' + (c.category === 'comillas' ? 'cucomillas' : 'cupanchito') : ''}</small></div></div>
        ${drafts.length > 0 && html`<ul class="dlines">${drafts.map(d => html`<li>Draft ${d.n}${d.collection ? ' · ' + d.collection : ''}<b>♛ ${S.name(d.winner_id) || '—'}</b></li>`)}</ul>`}
        <div class="dplayers">${players.map(i => html`<span class=${i === S.me.id ? 'me' : ''}><${Av} m=${S.mem.get(i)} /><b>${S.mem.get(i)?.nick}</b>${parte(i) && html`<small class="sld">${parte(i)}</small>`}</span>`)}</div>
        <${Mazos} S=${S} c=${c} drafts=${drafts} />
        <${Fotos} S=${S} c=${c} title="Fotos" />
        ${c.cucampo_id ? html`<a class="btn ghost aslink" href=${'#historial/' + c.cucampo_id}>⛺ El cucampo y sus gastos</a>` : html`<${Gastos} S=${S} c=${c} players=${players} />`}
      </div>`;
  }
  return html`<${Bar} title="Registro de cubos" sub=${S.closed.length === 1 ? "1 cubo jugado en la app" : S.closed.length + " cubos jugados en la app"} chip=${html`<a class="crown" href="#cubo">◀ Volver</a>`} />
    <div class="body">
      ${S.closed.length === 0 && html`<p class="hint">Todavía no se cerró ningún cubo en la app. El historial anterior está en la Copa.</p>`}
      <div class="hlist">${S.cancelled.map(c => { const o = S.owed.get(c.id);
        return html`<a class="hrow cx" href=${'#historial/' + c.id}><span class="hx"><b>${c.cucampo && '⛺ '}${c.day ? fmtRango(c.day, c.hasta) : 'Sin fecha'} · cancelado</b><small>Propuesto el ${fmtDay((c.created_at || '').slice(0, 10))}</small></span>${o ? html`<span class="hpend">$ pendiente</span>` : html`<span class="mute">↺</span>`}</a>`; })}
        ${S.pasados.map(c => { if (c.cucampo) { const n = S.playersOf(c.id).length, gano = S.mem.get(c.winner_id); return html`<a class="hrow" href=${'#historial/' + c.id}><span class="tienda" aria-hidden="true">⛺</span><span class="hx"><b>${nombreCubo(S, c)}</b><small>${gano ? `🏆 ${gano.nick} · ` : ''}${n} ${n === 1 ? 'persona' : 'personas'}</small></span>${S.owed.get(c.id) ? html`<span class="hpend">$ pendiente</span>` : html`<span class="hok">✓</span>`}</a>`; }
        const ph = (S.cubo_photos || []).find(p => p.cubo_id === c.id && p.kind === 'admin'), o = S.owed.get(c.id), n = (S.cubo_photos || []).filter(p => p.cubo_id === c.id).length;
        return html`<a class="hrow" href=${'#historial/' + c.id}>${ph ? html`<img src=${ph.url} alt="" />` : html`<${Av} m=${S.mem.get(c.winner_id)} />`}
          <span class="hx"><b>${fmtDay(c.day || (c.closed_at || '').slice(0, 10))} · ♛ ${S.mem.get(c.winner_id)?.nick || '—'}</b><small>${honorDe(S, c).length > 0 && `🎂 ${nombreCubo(S, c)} · `}${c.cucampo_id && '⛺ Cucampo · '}${c.players || '?'} jugadores · ${n} ${n === 1 ? 'foto' : 'fotos'}</small></span>
          ${o ? html`<span class="hpend">$ pendiente</span>` : html`<span class="hok">✓</span>`}</a>`; })}</div>
    </div>`;
}

function Confirm2({ label, onYes }) {
  const [ask, setAsk] = useState(false);
  return ask ? html`<div class="row2"><button class="btn" onClick=${() => { setAsk(false); onYes(); }}>Sí, ${label.toLowerCase()}</button><button class="btn ghost" onClick=${() => setAsk(false)}>No</button></div>`
    : html`<button class="btn ghost" onClick=${() => setAsk(true)}>${label}</button>`;
}

// adentro: ya está en su ventana, el alta se abre ahí mismo.
function Venues({ S, c, cv, venue, setCubo, boss, adentro }) {
  const [add, setAdd] = useState(false);
  const [name, setName] = useState('');
  const [owner, setOwner] = useState('');
  const me = S.me.id;
  if (venue) return html`<div class="card dchosen"><span class="cual"><b>${venue.name}</b>${venue.address && html`<small class="mute">${venue.address}</small>`}</span><button class="btn ghost small" onClick=${() => setCubo({ venue_id: null })}>Cambiar</button></div>`;
  const libre = (vid, dueno) => { const o = dueno || S.venues.find(v => v.id === vid)?.owner_id; return !o || o === me || !S.mem.get(o)?.user_id; }; // nadie más la puede confirmar: va directo a disponible
  const propose = run(async (vid, dueno) => { await api.upsert('cubo_venues', { cubo_id: c.id, venue_id: vid, state: libre(vid, dueno) ? 'available' : 'proposed' }); setAdd(false); });
  const [rmV, setRmV] = useState(null);
  const delV = run(async v => { await api.remove('cubo_venues', { cubo_id: c.id, venue_id: v.id }); setRmV(null); toast(`Se quitó ${v.name}`); });
  const newVenue = run(async e => { e.preventDefault(); if (!name.trim()) throw new Error('Poné el nombre de la sede (ej: Casa de Chori)');
    const same = S.venues.find(v => v.name.trim().toLowerCase() === name.trim().toLowerCase());
    if (same) { if (cv.some(x => x.venue_id === same.id)) throw new Error(`${same.name} ya está propuesta`); await propose(same.id); setName(''); setOwner(''); return; }
    const [v] = await api.insert('venues', { name: name.trim(), owner_id: owner || null }); await propose(v.id, owner); setName(''); setOwner(''); });
  const alta = html`
        ${S.venues.some(v => !cv.some(x => x.venue_id === v.id)) && html`<div class="chips">${S.venues.filter(v => !cv.some(x => x.venue_id === v.id)).map(v => html`<button onClick=${() => propose(v.id)}>${v.name}</button>`)}</div>`}
        <form class="form" onSubmit=${newVenue}><label class="lbl" for="vn">Una nueva</label><input id="vn" placeholder="Casa de…" maxlength="60" value=${name} onInput=${e => setName(e.target.value)} />
          <${Desplegable} label="Dueño" placeholder="Dueño (opcional)" value=${owner} onChange=${o => { const prev = S.mem.get(owner)?.nick; if (o && (!name.trim() || name === 'Casa de ' + prev)) setName('Casa de ' + S.mem.get(o).nick); setOwner(o); }} options=${[{ v: '', l: 'Sin dueño' }, ...S.members.filter(m => m.status !== 'inactive').map(m => ({ v: m.id, l: m.nick, av: m }))]} />
          <button class="btn" type="submit">Proponer</button></form>`;
  const st = { proposed: 'Falta que el dueño confirme', available: 'Disponible', unavailable: 'No disponible' };
  return html`
    ${cv.map(x => { const v = S.venues.find(v => v.id === x.venue_id); if (!v) return null; const own = S.mem.get(v.owner_id); const mine = v.owner_id === me || !own?.user_id || S.adminId === me;
      return html`<div class="card vote"><div class="vh"><b>${v.name}</b>${!mine && html`<span class=${'mute st-' + x.state}>${st[x.state]}</span>`}</div>
        ${mine && html`<div class="seg3">${[['available', 'Disponible'], ['unavailable', 'No disponible']].map(([k, l]) => html`<button aria-pressed=${x.state === k} onClick=${run(() => api.update('cubo_venues', { cubo_id: c.id, venue_id: v.id }, { state: k }))}>${l}</button>`)}</div>`}
        <div class="vfoot">${x.state === 'available' && html`<button class="btn ghost small" onClick=${() => { setCubo({ venue_id: v.id }); play('ding'); }}>Elegir esta sede</button>`}
          ${(boss || x.proposed_by === me || mine) && (rmV === v.id
            ? html`<span class="rmq">¿Quitarla? <button class="link" onClick=${() => delV(v)}>Sí</button> <button class="link" onClick=${() => setRmV(null)}>No</button></span>`
            : html`<button class="link rm" aria-label=${'Quitar la sede ' + v.name} onClick=${() => setRmV(v.id)}>Quitar</button>`)}</div></div>`; })}
    ${(!adentro || (cv.length > 0 && !add)) && html`<button class="btn ghost" onClick=${() => setAdd(true)}>+ Proponer sede</button>`}
    ${adentro ? (add || !cv.length) && alta : add && html`<${Ventana} titulo="Proponer sede" onClose=${() => setAdd(false)}>${alta}<//>`}`;
}

// ---------- TORNEO ----------
function TorneoTab({ S }) {
  const c = S.cubo;
  if (!c) return html`<${Bar} title="Partida" sub="Sin cubo en juego: partidas libres" /><div class="body"><${MyMatch} S=${S} /><${DaditosLink} S=${S} arriba /><${FreeMatches} S=${S} /><${Tools} S=${S} /></div>`;
  if (c.status === 'open' && !c.is_test) {
    return html`<${Bar} title="Partida" sub="El cubo todavía no está confirmado" />
    <div class="body"><${MyMatch} S=${S} /><${DaditosLink} S=${S} arriba /><${FreeMatches} S=${S} /><${Tools} S=${S} /></div>`;
  }
  return html`<${Tourney} S=${S} c=${c} />`;
}

function Tourney({ S, c }) {
  const drafts = S.drafts.filter(d => d.cubo_id === c.id).sort((a, b) => a.n - b.n);
  const cur = drafts.find(d => d.status === 'playing'), ultimo = cur || drafts.at(-1);
  const done = drafts.filter(d => d.status === 'done');
  const allM = S.matches.filter(m => m.cubo_id === c.id);
  const finals = allM.filter(m => m.is_final);
  const elim = (c.format || 'elim') === 'elim';
  const players = S.players;
  const nPlayers = drafts.length ? L.participacion(drafts, S.matches).gente : players.length; // cuentan los que jugaron, no los anotados
  const nick = id => S.name(id) || '—';
  const cfg = { rounds: c.rounds || 3, mode: c.pairing_mode || 'random' };
  const setCfg = run(async x => { await api.update('cubos', { id: c.id }, { rounds: +x.rounds, pairing_mode: x.mode }); play('tick'); });
  const [dado, setDado] = useState(null);

  const boss = bossOf(S, c), anotado = players.includes(S.me.id);
  const notYet = c.status !== 'playing' && !c.is_test && c.day && c.day > today() ? `El cubo es el ${fmtDay(c.day)}: el torneo se arranca ese día.` : '';
  const cantStart = c.status !== 'playing' && !boss && !anotado ? 'Lo arranca alguien anotado, quien armó el cubo, el Admin o un moderador.' : '';
  const startDraft = run(async () => {
    if (players.length < 2) throw new Error('Faltan jugadores');
    if (notYet || cantStart) throw new Error(notYet || cantStart);
    await siOtroGano(() => arrancarDraft(S, c, drafts.length + 1));
  });
  // Draft 1: arranca solo cuando todos marcan READY (ver Mesa8).
  const conListos = !drafts.length && puedeListo(c);
  const closeCubo = run(async (winner, finalist) => {
    const cat = L.category(nPlayers, done.length + (cur ? 1 : 0));
    await api.update('cubos', { id: c.id }, { status: 'closed', winner_id: winner, finalist_id: finalist, players: nPlayers, category: cat, closed_at: new Date().toISOString() });
  });
  // Ganadores distintos de los drafts: 1 = campeón directo, 2 = final, 3 = triangular.
  const ws = [...new Set(done.map(d => d.winner_id))];
  const createFinal = run(async () => {
    const seed = L.seedCode();
    const row = (p1, p2, kind) => ({ cubo_id: c.id, round: 0, is_final: true, kind, label: kind === 'triangular' ? 'Triangular' : 'Final', p1, p2, seed, live: { ...LIVE0 } });
    await siOtroGano(() => ws.length === 2 ? api.insert('matches', row(ws[0], ws[1], 'final'))
      : api.insert('matches', [row(ws[0], ws[1], 'triangular'), row(ws[1], ws[2], 'triangular'), row(ws[2], ws[0], 'triangular')]));
    play('vs');
  });

  const finalBlock = () => {
    if (finals.length === 1) { const f = finals[0];
      return html`<h3 class="sec">Final del cubo</h3><${MatchRow} S=${S} m=${f} />
        ${f.winner_id && html`<${CloseCubo} S=${S} c=${c} label=${'Cerrar cubo: gana ' + nick(f.winner_id)} onClose=${() => closeCubo(f.winner_id, f.winner_id === f.p1 ? f.p2 : f.p1)} />`}`; }
    const ids = [...new Set(finals.flatMap(m => [m.p1, m.p2]))];
    const T = L.triangular(ids, finals), over = finals.every(m => m.winner_id);
    const champ = T.tie.length ? dado : T.rows[0].id;
    const second = champ && T.rows.find(r => r.id !== champ)?.id;
    return html`<h3 class="sec">Triangular final</h3>
      ${finals.map(m => html`<${MatchRow} S=${S} m=${m} />`)}
      <div class="stand">${T.rows.map((r, i) => html`<div class="st"><span class="pos">${i + 1}</span><${Av} m=${S.mem.get(r.id)} /><span class="nm">${nick(r.id)}</span><span class="mute">games ${r.gw}-${r.gl}</span><b>${r.w}</b></div>`)}</div>
      <p class="hint">Desempata: partidas ganadas, después diferencia de games, y si siguen iguales, dado.</p>
      ${over && T.tie.length > 0 && !dado && html`<button class="btn" onClick=${() => { const w = L.shuffle(T.tie)[0]; setDado(w); play('ding'); }}>🎲 Empate entre ${T.tie.map(nick).join(', ')}: tirar el dado</button>`}
      ${over && dado && html`<p class="ready go">🎲 Salió ${nick(dado)}</p>`}
      ${over && champ && html`<${CloseCubo} S=${S} c=${c} label=${'Cerrar cubo: gana ' + nick(champ)} onClose=${() => closeCubo(champ, second)} />`}`;
  };

  return html`<${Bar} title=${cur ? `Draft ${cur.n}` : 'Torneo'} sub=${[c.is_test && '🧪 Prueba', cur && `Ronda ${cur.current_round}${elim ? '' : '/' + cur.rounds}`, !elim && 'Suizo', c.collection].filter(Boolean).join(' · ')} chip=${html`<${EstadoCubo} c=${c} />`} />
    <div class="body">
      <${MyMatch} S=${S} c=${c} />
      <${DaditosLink} S=${S} arriba />
      <${MiMazo} S=${S} c=${c} d=${ultimo} />
      ${done.length > 0 && html`<ul class="dlines">${done.map(d => html`<li>Draft ${d.n}<b>♛ ${nick(d.winner_id)}</b></li>`)}</ul>`}
      ${cur ? html`<${DraftView} S=${S} c=${c} d=${cur} matches=${allM.filter(m => m.draft_id === cur.id)} players=${players} />` : html`
        ${!finals.length && done.length >= 2 && (ws.length === 1 ? html`<div class="card"><p><b>${nick(ws[0])}</b> ganó todos los drafts: es ganador directo y suma una final.</p><${CloseCubo} S=${S} c=${c} label="Cerrar cubo" onClose=${() => closeCubo(ws[0], ws[0])} /></div>`
          : html`<button class="btn" onClick=${createFinal}>${ws.length === 2 ? `Jugar la final: ${nick(ws[0])} vs ${nick(ws[1])}` : `Jugar el triangular: ${ws.map(nick).join(', ')}`}</button>`)}
        ${finals.length > 0 && finalBlock()}
        ${!finals.length && html`<div class="card form"><p class="lbl">Arrancar Draft ${drafts.length + 1}</p>
          ${!elim && html`<label class="lbl" for="rr">Rondas</label><${Desplegable} id="rr" label="Rondas" value=${cfg.rounds} onChange=${v => setCfg({ ...cfg, rounds: String(v) })} options=${[2, 3, 4, 5].filter(n => n < Math.max(players.length, 3)).map(n => ({ v: n, l: n + ' rondas' }))} />`}
          <p class="lbl">Primera ronda</p>
          <div class="seg2">${[['random', 'Azar'], ['seat', 'Por asiento']].map(([k, l]) => html`<button type="button" aria-pressed=${cfg.mode === k} onClick=${() => setCfg({ ...cfg, mode: k })}><b>${l}</b></button>`)}</div>
          ${conListos ? ''
            : html`<p class="hint">Entran ${players.length}: ${players.map(nick).join(', ')}</p>${notYet || cantStart ? html`<p class="hint">${notYet || cantStart}</p>` : html`<button class="btn" onClick=${startDraft}>Sortear y arrancar</button>`}`}</div>
          ${conListos && html`<${Mesa8} S=${S} c=${c} dia />`}`}
        ${done.length === 1 && !finals.length && html`<details class="more"><summary>Cerrar el cubo con un solo draft</summary><${CloseCubo} S=${S} c=${c} label=${'Cerrar cubo: gana ' + nick(done[0].winner_id)} onClose=${() => closeCubo(done[0].winner_id, null)} /></details>`}`}
      <${Mazos} S=${S} c=${c} drafts=${ultimo ? [ultimo] : []} />
      <${FreeMatches} S=${S} />
      <${Tools} S=${S} />
    </div>`;
}

const LIVE0 = { la: 20, lb: 20, pa: 0, pb: 0, ga: 0, gb: 0 };

// Para cerrar el cubo (y pasar el adminato) hace falta la foto del nuevo admin.
function CloseCubo({ S, c, label, onClose }) {
  if (S.cubo_photos == null) return html`<button class="btn" onClick=${onClose}>${label}</button>`;
  const ph = (S.cubo_photos || []).find(p => p.cubo_id === c.id && p.kind === 'admin');
  if (!ph) return html`<div class="card adminph"><p><b>Antes de cerrar: la foto del nuevo admin</b></p>
    <${PhotoUp} S=${S} c=${c} kind="admin" label="📷 Subir foto del nuevo admin" /></div>`;
  return html`<div class="adminok"><img src=${ph.url} alt="Foto del nuevo admin" /><button class="btn" onClick=${onClose}>${label}</button></div>`;
}

// Subir fotos al cubo: las achica a 1600 px para que suban rápido.
function PhotoUp({ S, c, kind = 'dia', label = '📷 Subir fotos' }) {
  const [busy, setBusy] = useState(0);
  const up = run(async e => {
    const all = [...(e.target.files || [])]; e.target.value = '';
    const files = all.filter(f => f.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|heic|heif|avif)$/i.test(f.name));
    if (!files.length) { if (all.length) throw new Error('Eso no parece una foto'); return; }
    setBusy(files.length);
    try { for (const f of files) { const url = await api.uploadPhoto(c.id, await shrink(f, 1600)); await api.insert('cubo_photos', { cubo_id: c.id, url, kind }); setBusy(b => b - 1); } }
    finally { setBusy(0); }
    play('coin'); toast(kind === 'admin' ? '¡Foto del admin guardada!' : files.length === 1 ? 'Foto subida' : files.length + ' fotos subidas');
  });
  const id = 'ph-' + kind + '-' + c.id;
  return html`<label class=${'btn ' + (kind === 'admin' ? '' : 'ghost ') + 'aslink'} for=${id} aria-disabled=${busy > 0}>${busy ? `Subiendo… (${busy})` : label}</label>
    <input id=${id} type="file" accept="image/*" multiple=${kind !== 'admin'} hidden disabled=${busy > 0} onChange=${up} />`;
}

// Galería de fotos de un cubo (la del admin primero).
function Fotos({ S, c, title = 'Fotos del día' }) {
  if (S.cubo_photos == null) return null;
  const me = S.me.id;
  const ps = (S.cubo_photos || []).filter(p => p.cubo_id === c.id).sort((a, b) => (a.kind === 'admin' ? -1 : 0) - (b.kind === 'admin' ? -1 : 0) || (a.created_at || '').localeCompare(b.created_at || ''));
  const [zoom, setZoom] = useState(null);
  return html`<section class="dsec" aria-labelledby=${'fotos-' + c.id}>
    <h3 class="sec" id=${'fotos-' + c.id}><span class="emo">📷</span> ${title} ${ps.length > 0 && html`<span class="mute">· ${ps.length}</span>`}</h3>
    ${ps.length > 0 ? html`<div class="pgrid">${ps.map(p => html`<button class=${'ph ' + p.kind} onClick=${() => setZoom(p)} aria-label=${p.kind === 'admin' ? 'Foto del admin' : 'Foto'}><img loading="lazy" src=${p.url} alt="" />${p.kind === 'admin' && html`<b>♛ ADMIN</b>`}</button>`)}</div>`
      : ''}
    <${PhotoUp} S=${S} c=${c} />
    ${zoom && html`<div class="overlay czoom" onClick=${() => setZoom(null)}><img src=${zoom.url} alt="" /><p class="mute">${zoom.kind === 'admin' ? '♛ Foto del admin · ' : ''}subió ${S.name(zoom.uploaded_by) || '—'}</p>
      ${zoom.uploaded_by === me && html`<button class="link" onClick=${run(async e => { e.stopPropagation(); await api.remove('cubo_photos', { id: zoom.id }); setZoom(null); })}>Borrar foto</button>`}<p class="mute">Tocá para cerrar</p></div>`}
  </section>`;
}

// ---------- foto del mazo ----------
// Una por persona y por draft. Se guarda grande, para que se lean los nombres de las cartas, y una chica para la grilla.
const fotoSinSubir = new Map(); // la foto que no llegó a subir (sin señal): con la cámara del navegador puede no quedar en el celu
const fotoMazo = (S, c, n, id) => S.mazos?.find(x => x.cubo_id === c.id && x.n === n && x.member_id === id);

function Mazo({ S, c, n, id, onClose }) {
  const me = S.me.id, m = fotoMazo(S, c, n, id), k = [c.id, n, id].join(), puede = !m || id === me || m.uploaded_by === me || bossOf(S, c);
  const [sube, setSube] = useState(false), [falta, setFalta] = useState(fotoSinSubir.has(k));
  const subir = run(async f => {
    fotoSinSubir.set(k, f); setSube(true);
    try {
      const carpeta = `mazos/${c.id}/${n}-${id}`, mini = await api.uploadPhoto(carpeta, await shrink(f, 480, true)), url = await api.uploadPhoto(carpeta, await shrink(f, 2400, true));
      await api.upsert('mazos', { cubo_id: c.id, n, member_id: id, url, mini, uploaded_by: me }, 'cubo_id,n,member_id');
      fotoSinSubir.delete(k);
    } finally { setSube(false); setFalta(fotoSinSubir.has(k)); }
    play('coin'); toast('Mazo guardado');
  });
  const elegir = e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) subir(f); };
  return html`<div class="overlay czoom mazo" role="dialog" aria-label=${'Mazo de ' + S.name(id)} onClick=${onClose}>
    <h3 class="sec">${id === me ? 'Tu mazo' : 'Mazo de ' + S.name(id)} · Draft ${n}</h3>
    ${m ? html`<a href=${m.url} target="_blank" rel="noopener" onClick=${e => e.stopPropagation()}><img src=${m.url} alt=${'Mazo de ' + S.name(id)} /></a><p class="mute">Tocá la foto para verla en grande</p>`
      : html`<p>Desde arriba, en columnas, con todos los nombres a la vista y sin reflejos.</p>`}
    ${puede && html`<div class="form" onClick=${e => e.stopPropagation()}>
      ${falta && !sube && html`<button class="btn" onClick=${() => subir(fotoSinSubir.get(k))}>No se subió: reintentar</button>`}
      ${sube ? html`<p class="ready">Subiendo…</p>` : html`<div class="row2">
        <label class=${'btn aslink' + (m || falta ? ' ghost' : '')}>📷 ${m || falta ? 'Otra foto' : 'Sacar foto'}<input type="file" accept="image/*" capture="environment" hidden onChange=${elegir} /></label>
        <label class="btn ghost aslink">Galería<input type="file" accept="image/*" hidden onChange=${elegir} /></label></div>`}</div>`}
    <button class="link" onClick=${onClose}>Cerrar</button></div>`;
}

// En Partida, mientras falte la tuya.
function MiMazo({ S, c, d }) {
  const [abre, setAbre] = useState(false), me = S.me.id;
  if (S.mazos == null || !d) return null;
  const falta = (d.seats || []).includes(me) && !fotoMazo(S, c, d.n, me);
  return html`${falta && html`<button class="btn ghost" onClick=${() => setAbre(true)}>📷 Foto de tu mazo</button>`}
    ${abre && html`<${Mazo} S=${S} c=${c} n=${d.n} id=${me} onClose=${() => setAbre(false)} />`}`;
}

// Los mazos de cada draft. Al que falta, cualquiera le puede sacar la foto.
function Mazos({ S, c, drafts }) {
  const [ver, setVer] = useState(null);
  if (S.mazos == null || !drafts.length) return null;
  return html`<section class="dsec"><h3 class="sec">Mazos</h3>
    ${drafts.map(d => html`${drafts.length > 1 && html`<p class="lbl">Draft ${d.n}</p>`}
      <div class="pgrid mzs">${(d.seats || []).map(id => { const m = fotoMazo(S, c, d.n, id);
        return html`<button class=${'ph' + (m ? '' : ' falta')} onClick=${() => setVer({ n: d.n, id })} aria-label=${(m ? 'Ver el mazo de ' : 'Sacarle la foto al mazo de ') + S.name(id)}>
          ${m ? html`<img loading="lazy" src=${m.mini || m.url} alt="" />` : html`<${Av} m=${S.mem.get(id)} /><i aria-hidden="true">📷</i>`}<b>${S.name(id)}</b></button>`; })}</div>`)}
    ${ver && html`<${Mazo} S=${S} c=${c} n=${ver.n} id=${ver.id} onClose=${() => setVer(null)} />`}</section>`;
}

// Tu partida en juego, arriba de todo en Torneo: un toque y abre el contador a pantalla completa.
function MyMatch({ S, c }) {
  const me = S.me.id;
  const mine = x => x.p2 && (x.p1 === me || x.p2 === me) && (x.is_free || !c || x.cubo_id === c.id);
  const m = S.matches.filter(x => mine(x) && x.g1 == null).sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))[0];
  if (!m) return null;
  const side = m.p1 === me ? 'a' : 'b', opp = side === 'a' ? m.p2 : m.p1, lv = m.live || {};
  const life = k => lv['l' + k] ?? 20;
  return html`<a class="mymatch" href=${'#partida/' + m.id}>
    <span class="mmt">${m.is_final ? 'FINAL' : m.is_free ? 'TU PARTIDA · ' + (m.label || 'LIBRE').toUpperCase() : 'TU PARTIDA · RONDA ' + m.round}</span>
    <span class="mmv"><span class="mmp"><${Av} m=${S.me} /><b>${life(side)}</b></span><i>VS</i><span class="mmp"><b>${life(side === 'a' ? 'b' : 'a')}</b><${Av} m=${S.mem.get(opp)} /></span></span>
    <span class="mmn">${S.name(opp)} · games ${lv['g' + side] || 0}-${lv['g' + (side === 'a' ? 'b' : 'a')] || 0}</span>
    <span class="mmgo">Abrir partida ▶</span></a>`;
}

// Dados y moneda siempre a mano en Torneo (en la partida están en la botonera).
// Partida libre: ronda de perdedores, revancha o un partido por afuera. No es de ningún cubo ni cuenta para nada.
function FreeMatches({ S }) {
  const me = S.me.id;
  const [p2, setP2] = useState('');
  const people = S.members.filter(m => (m.status === 'active' || m.status === 'ghost') && m.id !== me).sort((a, b) => a.nick.localeCompare(b.nick));
  const live = S.matches.filter(m => m.is_free && m.g1 == null).sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
  const start = run(async e => {
    e.preventDefault();
    if (!p2) throw new Error('Elegí contra quién');
    const id = libre.create(me, p2); api.rpc('avisar_libre', { p_to: p2 }).catch(() => {});
    setP2(''); play('vs'); location.hash = 'partida/' + id;
  });
  const drop = m => { libre.end(m.id); toast('Partida terminada'); };
  return html`<section class="dsec free" aria-labelledby="free-h">
    <h3 class="sec" id="free-h">⚔ Partida libre</h3>
    ${live.map(m => html`<div class="frow"><a class="aslink" href=${'#partida/' + m.id}><b>${S.name(m.p1)} vs ${S.name(m.p2)}</b><small>en juego ▶</small></a>
      ${html`<button class="del" aria-label="Terminar partida" onClick=${() => drop(m)}>✕</button>`}</div>`)}
    <form class="freeq" onSubmit=${start}>
      <${Desplegable} label="Jugador 2" placeholder="Contra…" value=${p2} onChange=${setP2} options=${people.map(m => ({ v: m.id, l: m.nick, av: m }))} />
      <button class="btn" type="submit">▶ Jugar</button>
    </form>
  </section>`;
}

const Tools = ({ S }) => html`<section class="dsec tools" aria-labelledby="tools-h"><h3 class="sec" id="tools-h"><span class="emo">🎲</span> Dados y moneda</h3><${Dice} inline /><${DaditosLink} S=${S} /></section>`;
// ---------- Daditos (sin base: ver js/daditos.js) ----------
const PIPS = { 1: [[8, 8]], 2: [[4.6, 4.6], [11.4, 11.4]], 3: [[4.6, 4.6], [8, 8], [11.4, 11.4]], 4: [[4.6, 4.6], [11.4, 4.6], [4.6, 11.4], [11.4, 11.4]],
  5: [[4.6, 4.6], [11.4, 4.6], [8, 8], [4.6, 11.4], [11.4, 11.4]], 6: [[4.6, 4], [11.4, 4], [4.6, 8], [11.4, 8], [4.6, 12], [11.4, 12]] };
const Dado = ({ v, on, off, cls = '' }) => html`<svg class=${'dado ' + cls + (on ? ' on' : '') + (off ? ' off' : '')} viewBox="0 0 16 16" aria-label=${v ? 'Dado ' + v : 'Dado tapado'} role="img">
  <rect class="lado" x="1.4" y="2.3" width="13.6" height="13.2" rx="3" /><rect x="1" y="1" width="13.6" height="13.2" rx="3" /><path class="brillo" d="M3 3.2h7.5" />${v ? PIPS[v].map(([x, y]) => html`<circle cx=${x} cy=${y} r="1.45" />`) : html`<text x="8" y="11.5" text-anchor="middle">?</text>`}</svg>`;
// Se levantan los cubiletes de a uno y se cuentan los dados del número cantado, con un tic por dado; al final,
// el sello (¡MENTIRA! / ¡ERA VERDAD!) y el dado que pierde sale volando. Sin anim (ronda anterior), todo quieto.
function Revelacion({ S, u, orden, anim }) {
  const me = S.me.id, filas = orden.filter(j => u.dados?.[j]);
  const quieto = !anim || u.faltaron || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const total = u.faltaron ? 0 : u.cuenta;
  const [c, setC] = useState(quieto ? total : -1); // -1: levantando cubiletes; 0..total: contando
  useEffect(() => {
    if (quieto) return;
    const paso = Math.max(170, Math.min(420, 3200 / Math.max(1, total)));
    let k = -1, t = setTimeout(function sig() { k++; setC(k); if (k > 0) play('tick'); if (k < total) t = setTimeout(sig, paso); }, 450 + filas.length * 160);
    return () => clearTimeout(t);
  }, []);
  const listo = c >= total, mentira = !u.faltaron && u.cuenta < u.q;
  useEffect(() => { if (listo && !quieto) { play(u.perdio === me ? 'ko' : 'ding'); if (u.perdio === me) navigator.vibrate?.([60, 40, 160]); } }, [listo]);
  let n = 0; // número de orden de cada dado que cuenta
  const res = u.faltaron
    ? html`<p class="ddrevc">${u.faltaron.map(j => S.name(j)).join(', ')} no ${u.faltaron.length > 1 ? 'mostraron' : 'mostró'} los dados a tiempo: <b class=${u.faltaron.includes(me) ? 'ddmal' : ''}>pierde${u.faltaron.length > 1 ? 'n' : ''} un dado</b></p>`
    : html`<p class="ddrevc">Había <b>${u.cuenta}</b>: ${u.perdio === me ? html`<b class="ddmal">perdés un dado${u.afuera ? ' y quedás afuera' : ''}</b>` : html`<b>${S.name(u.perdio)} pierde un dado${u.afuera ? ' y queda afuera' : ''}</b>`}</p>`;
  return html`<div class=${'ddrev' + (anim ? ' anim' : '') + (listo ? ' listo' : '')}>
    <p class="ddrevt">${u.por === me ? 'Dijiste' : S.name(u.por) + ' dijo'}: ¡es todo chuku!</p>
    <div class="ddrevq"><b>${u.q}×</b><${Dado} v=${u.v} /><small>cantó ${S.name(u.de)}</small></div>
    <div class="ddrevd">${filas.map((j, f) => html`<div class=${'ddrevj' + (listo && (u.faltaron ? u.faltaron.includes(j) : u.perdio === j) ? ' pierde' : '')} style=${{ '--f': f }}>
      <${Av} m=${S.mem.get(j)} /><span class="ddrevdd">${u.dados[j].map(x => { const cuenta = !u.faltaron && x === u.v, k = cuenta ? ++n : 0;
        return html`<${Dado} v=${x} on=${cuenta && c >= k} off=${listo && !cuenta} />`; })}</span>${anim && html`<${Raw} h=${VASO} cls="ddvaso2" />`}</div>`)}</div>
    ${!u.faltaron && html`<div class="ddcuenta" aria-live="polite"><b key=${c}>${Math.max(0, c)}</b><small>de ${u.q}</small></div>`}
    ${listo && !u.faltaron && html`<div class=${'ddsello ' + (mentira ? 'mentira' : 'verdad')}>${mentira ? '¡MENTIRA!' : '¡ERA VERDAD!'}</div>`}
    <div class="ddrevres">${res}</div></div>`;
}
// Fin de la mesa: rayos, papelitos y el ganador en grande.
const DdFin = ({ S, id, gane }) => {
  useEffect(() => { play(gane ? 'win' : 'ding'); }, []);
  const conf = Array.from({ length: 24 }, (_, i) => html`<i style=${{ left: (i * 37) % 100 + '%', animationDelay: ((i * 13) % 10) / 10 + .3 + 's', background: ['var(--a1)', 'var(--a2)', 'var(--a3)', '#fff'][i % 4] }}></i>`);
  return html`<div class="ddfin"><div class="rays"></div><div class="conf">${conf}</div>
    <div class="ddfinav"><span class="wcrown" dangerouslySetInnerHTML=${{ __html: crownSvg }} /><${Av} m=${S.mem.get(id)} cls="big" /></div>
    <b>${gane ? '¡Ganaste!' : `¡Ganó ${S.name(id)}!`}</b><small>${gane ? 'El más mentiroso de la mesa' : 'Mintió mejor que todos'}</small>
    <span class="ddfindados"><${Dado} v=${6} /><${Dado} v=${6} /><${Dado} v=${6} /></span></div>`;
};
// Cubilete de cuero visto de costado (boca abajo): se tiñe con el color del tema.
const VASO = `<svg viewBox="0 0 64 56" aria-hidden="true"><path class="cu" d="M10 52 16 6h32l6 46z"/><path class="cb" d="M7 46h50l1 8H6z"/><path class="ct" d="M14 5h36l1 5H13z"/>
<path class="cs" d="M18 12 13.5 44M25 12l-2 32M39 12l2 32M46 12l4.5 32" /><path class="cl" d="M20 9 15.6 40" /></svg>`;
const activa = b => ['jugando', 'revelando'].includes(b.estado);
const ddMesas = () => (DD.dd.m?.mesas() || []).filter(b => b.estado !== 'espera' || b.jugadores.length > 0);

// Lo que hay para avisar: tu mesa si ya se está jugando, o las que esperan gente (con alguien de esa mesa conectado). El número va en la pestaña Partida.
function ddAviso(me) {
  const ms = ddMesas(), mia = ms.find(b => (b.estado === 'espera' || activa(b)) && b.jugadores.includes(me));
  const abiertas = mia ? [] : ms.filter(b => b.estado === 'espera' && b.viva && b.jugadores.length < 6), n = mia ? +activa(mia) : abiertas.length;
  return { mia, abiertas, n, dice: mia ? 'Tu mesa de Daditos ya arrancó' : n === 1 ? 'Una mesa de Daditos esperando' : n + ' mesas de Daditos esperando' };
}
// Acceso desde Partida. Con una mesa armada va arriba de todo (arriba); si no hay ninguna, abajo con los dados.
const DaditosLink = ({ S, arriba }) => {
  useNow(30e3);
  const { mia, abiertas, dice } = ddAviso(S.me.id), una = abiertas.length === 1 && abiertas[0];
  if (!!arriba !== !!(mia || abiertas.length)) return null;
  return html`<a class="card aslink ddlink" href=${mia || una ? '#daditos/' + (mia || una).id : '#daditos'}>
    <span class="ddpar"><${Dado} v=${5} /><${Dado} v=${2} /></span>
    <span><b>${una ? `Mesa de ${S.name(una.jugadores[0])}` : 'Daditos'}</b><small>${mia ? (activa(mia) ? 'Estás en una mesa: volvé' : 'Estás esperando en una mesa')
      : una ? `Daditos · ${una.jugadores.length}/6 · armada ${hace(DD.armada(una.id))}` : abiertas.length ? dice : 'Cantá, mentí, ¡todo chuku!'}</small></span></a>`;
};

function DaditosTab({ S, arg }) {
  const [, setT] = useState(0);
  useEffect(() => DD.dd.sub(() => setT(x => x + 1)), []);
  useNow(30e3);
  const me = S.me.id, m = DD.dd.m;
  if (!m) return html`<${Bar} title="Daditos" sub="Conectando…" /><div class="body"><${Lento} /></div>`;
  if (arg) return html`<${Mesa} S=${S} id=${arg} />`;
  const ms = ddMesas();
  const mia = ms.find(b => (b.estado === 'espera' || activa(b)) && b.jugadores.includes(me));
  const esperando = ms.filter(b => b.estado === 'espera' && !b.jugadores.includes(me));
  const jugando = ms.filter(b => activa(b) && !b.jugadores.includes(me));
  const armar = () => { const id = m.crear(); play('coin'); location.hash = 'daditos/' + id; };
  const sumarme = b => { m.unirme(b.id); play('coin'); location.hash = 'daditos/' + b.id; };
  const noms = b => b.jugadores.map(j => S.name(j)).join(', ');
  return html`<${Bar} title="Daditos" sub="Cantá, mentí, ¡todo chuku!" chip=${html`<a class="crown" href="#torneo">◀ Volver</a>`} />
  <div class="body dd">
    ${mia ? html`<a class="btn aslink ddgo" href=${'#daditos/' + mia.id}>🎲 Volver a tu mesa</a>` : html`<button class="btn ddgo" onClick=${armar}>🎲 Armar mesa</button>`}
    ${esperando.length > 0 && html`<h3 class="sec">Mesas esperando gente</h3>${esperando.map(b => html`<div class="card ddmesa">
      <span class="ddavs">${b.jugadores.map(j => html`<${Av} m=${S.mem.get(j)} />`)}</span><span class="ddn"><b>Mesa de ${S.name(b.jugadores[0])}</b><small>${noms(b)} · ${b.jugadores.length}/6 · ${hace(DD.armada(b.id))}</small></span>
      ${!mia && b.jugadores.length < 6 && html`<button class="btn small" onClick=${() => sumarme(b)}>Sumarme</button>`}</div>`)}`}
    ${jugando.length > 0 && html`<h3 class="sec">Jugando ahora</h3>${jugando.map(b => html`<a class="card aslink ddmesa" href=${'#daditos/' + b.id}>
      <span class="ddavs">${b.jugadores.map(j => html`<${Av} m=${S.mem.get(j)} />`)}</span><span class="ddn"><b>${noms(b)}</b><small>Ronda ${b.ronda} · armada ${hhmm(DD.armada(b.id))} · mirar</small></span></a>`)}`}
    ${!esperando.length && !jugando.length && !mia && html`<p class="ddtxt">No hay mesas armadas.</p>`}
    <details class="card ddreglas"><summary>Cómo se juega</summary><ul>
      <li>Cada uno arranca con 5 dados tapados. Solo ves los tuyos.</li>
      <li>Por turno se canta cuántos dados de un número hay <b>entre todos los de la mesa</b>. "3 × 4" es que hay tres dados con un 4.</li>
      <li>El siguiente canta más cantidad ("4 × 4"), o la misma cantidad de un número más alto ("3 × 5")…</li>
      <li>…o, si no le cree, dice <b>¡Es todo chuku!</b>: se muestran los dados y se cuenta. Si había al menos lo cantado, pierde un dado el que no le creyó; si no, el que cantó.</li>
      <li>El que pierde arranca la ronda siguiente con un dado menos. Sin dados, afuera. Gana el último que queda.</li>
      <li>No hay comodines. Tenés 45 segundos por turno: si se te pasan, la app juega por vos.</li>
      <li>No se guarda nada: es para pasar el rato. Dejá la app abierta mientras jugás.</li></ul></details>
  </div>`;
}

// Invitar por link: se comparte (WhatsApp, etc.) o, si el celu no puede, se copia.
async function linkMesa(id, nick) {
  const url = location.origin + location.pathname + '#daditos/' + id, text = `🎲 ¿Unos Daditos? ${nick} te invita a su mesa`;
  try { if (navigator.share) { await navigator.share({ title: 'Daditos', text, url }); return; } } catch (e) { if (e?.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text + ': ' + url); toast('Link copiado: pegalo en el grupo'); }
  catch { prompt('Copiá este link y mandalo:', url); }
}

// Invitar por notificación a los que no están en la mesa (a quien no tenga avisos activados no le llega).
function Invitar({ S, id, ya }) {
  const [abierto, setAbierto] = useState(false), [sel, setSel] = useState(new Set());
  const gente = S.members.filter(x => x.status === 'active' && !ya.includes(x.id)).sort((a, b) => a.nick.localeCompare(b.nick));
  const mandar = run(async () => {
    const n = await api.rpc('avisar_daditos', { p_to: [...sel], p_mesa: id });
    toast(n ? `Invitación mandada a ${n === 1 ? '1 persona' : n + ' personas'}` : 'Nadie de esos tiene los avisos activados (o ya los invitaste hace un ratito)');
    play('coin'); setAbierto(false); setSel(new Set());
  });
  if (!abierto) return html`<button class="btn ghost" onClick=${() => { setSel(new Set(gente.map(x => x.id))); setAbierto(true); }}>📣 Invitar por notificación</button>`;
  if (!gente.length) return html`<p class="ddtxt ddcenter">No hay nadie más con cuenta activa para invitar.</p>`;
  const todos = sel.size === gente.length;
  return html`<div class="card ddinv"><b>¿A quién invitás?</b>
    <button class="btn ghost small" onClick=${() => setSel(todos ? new Set() : new Set(gente.map(x => x.id)))}>${todos ? 'Ninguno' : 'Todos'}</button>
    <div class="ddinvl">${gente.map(x => html`<label class="ddinvp"><input type="checkbox" checked=${sel.has(x.id)} onChange=${() => { const n = new Set(sel); n.has(x.id) ? n.delete(x.id) : n.add(x.id); setSel(n); }} /><${Av} m=${x} /><span>${x.nick}</span></label>`)}</div>
    <div class="row2"><button class="btn" disabled=${!sel.size} onClick=${mandar}>Mandar${sel.size ? ' (' + sel.size + ')' : ''}</button><button class="btn ghost" onClick=${() => setAbierto(false)}>Cancelar</button></div></div>`;
}

function Mesa({ S, id }) {
  const me = S.me.id, m = DD.dd.m;
  const [ver, setVer] = useState(false), [sel, setSel] = useState(null), now = useNow(500);
  const [desde] = useState(Date.now());
  useEffect(() => { if (!m.mesa(id)) m.hola(); }, [id]);
  const d = m.mesa(id);
  const [visto, setVisto] = useState(d?.ultima?.ronda ?? 0);
  const i = d ? d.jugadores.indexOf(me) : -1, juega = d && activa(d);
  useEffect(() => { setVer(false); if (d && activa(d) && i >= 0 && d.dados[i] > 0) play('cubilete'); }, [d?.ronda]);
  useEffect(() => setSel(null), [d?.q, d?.c, d?.ronda]);
  const miTurno = d?.estado === 'jugando' && d.turno === i;
  const prevTurno = useRef(false);
  useEffect(() => { if (miTurno && !prevTurno.current) { play('vs'); navigator.vibrate?.(60); } prevTurno.current = miTurno; }, [miTurno]);
  if (!d) return now - desde < 10e3 ? html`<${Bar} title="Daditos" sub="Buscando la mesa…" /><div class="body dd"><p class="ddtxt ddcenter">Pidiendo la mesa a los celus de la barra…</p><a class="btn ghost aslink" href="#daditos">← Volver</a></div>`
    : html`<${Bar} title="Daditos" sub="Esa mesa ya no está" /><div class="body dd"><p class="ddtxt ddcenter">Puede que ya hayan terminado, o que nadie de la mesa tenga la app abierta.</p><a class="btn aslink" href="#daditos">← Volver</a></div>`;
  const u = d.ultima, revela = u && !u.abandono && u.ronda > visto;
  const tot = DD.total(d.dados), mine = juega && i >= 0 ? m.misDados(id, d.ronda) : null;
  const [q, v] = sel || DD.minimo(d.q, d.c);
  const okCanto = DD.valida(d.q, d.c, q, v, tot);
  const seg = d.estado === 'jugando' ? Math.max(0, Math.ceil((d.desde + DD.TURNO_MS - now) / 1000)) : 0;
  const quien = n => n === i ? 'Vos' : S.name(d.jugadores[n]);
  // Mesa de paño vista desde arriba: cada uno en su silla (vos abajo), con su cubilete y los dados que le quedan.
  const n = d.jugadores.length, abajo = Math.max(0, i);
  const silla = k => { const a = Math.PI / 2 + ((k - abajo + n) % n) * 2 * Math.PI / n; return { '--x': (50 + 41 * Math.cos(a)).toFixed(1) + '%', '--y': (50 + 39 * Math.sin(a)).toFixed(1) + '%' }; };
  const arriba = k => n > 1 && ((k - abajo + n) % n) * 2 === n; // el de enfrente: su globito va al costado, arriba no entra
  const mesa = centro => html`<div class=${'ddpano n' + n}><div class="ddfelt">${centro}</div>${d.jugadores.map((j, k) => html`<div style=${silla(k)} class=${'ddj' + (d.estado === 'jugando' && d.turno === k ? ' turno' : '') + (juega && !d.dados[k] ? ' afuera' : '') + (j === me ? ' yo' : '') + (arriba(k) ? ' arriba' : '')}>
    ${d.estado === 'jugando' && d.q && d.de === k && html`<span class="ddglobo" key=${d.q + '-' + d.c}>${d.q}×<${Dado} v=${d.c} /></span>`}
    <${Av} m=${S.mem.get(j)} /><b>${j === me ? 'Vos' : S.name(j)}</b>
    <span class="ddcant">${d.estado === 'espera' ? (k === 0 ? 'armó' : 'listo') : d.estado === 'revelando' && d.dados[k] ? (d.mostro.includes(j) ? 'mostró' : 'mostrando…') : d.dados[k] ? html`<${Raw} h=${VASO} cls="ddvasito" />×${d.dados[k]}` : 'afuera'}</span></div>`)}</div>`;

  if (d.estado === 'espera') {
    const soy = d.jugadores[0] === me;
    return html`<${Bar} title="Daditos" sub=${`Mesa de ${S.name(d.jugadores[0]) || '…'} · ${d.jugadores.length}/6`} />
    <div class="body dd">${mesa(html`<div class="ddcanto"><b>${n}/6</b><small>${n < 2 ? 'Esperando a la barra…' : soy ? '¿Están todos?' : `Esperando a ${S.name(d.jugadores[0])}…`}</small></div>`)}
      <p class="ddtxt ddcenter">Armada ${hace(DD.armada(id))} (${hhmm(DD.armada(id))}). ${d.jugadores.length < 2 ? (soy ? 'Los demás la ven en Partida mientras tengas la app abierta.' : '') : soy ? 'Arrancá cuando quieras.' : `Arranca ${S.name(d.jugadores[0])} cuando estén todos.`}</p>
      ${i < 0 && d.jugadores.length < 6 && html`<button class="btn ddgo" onClick=${() => m.unirme(id)}>Sumarme</button>`}
      ${i >= 0 && d.jugadores.length < 6 && html`<button class="btn ghost" onClick=${() => linkMesa(id, S.me.nick)}>🔗 Invitar por link (WhatsApp)</button>`}
      ${i >= 0 && d.jugadores.length < 6 && html`<${Invitar} S=${S} id=${id} ya=${d.jugadores} />`}
      ${soy && html`<button class="btn ddgo" disabled=${d.jugadores.length < 2} onClick=${() => { m.arrancar(id); play('vs'); }}>¡Arrancar!</button>`}
      ${i >= 0 && html`<button class="btn ghost" onClick=${() => { m.salir(id); location.hash = 'daditos'; }}>Salir de la mesa</button>`}
      <a class="btn ghost aslink" href="#daditos">← Volver</a></div>`;
  }

  const reveal = u && !u.abandono && html`<${Revelacion} S=${S} u=${u} orden=${d.jugadores} />`;

  if (!juega) {
    const gane = d.ganador === me;
    return html`<${Bar} title="Daditos" sub="Mesa terminada" />
    <div class="body dd">
      ${d.ganador && html`<${DdFin} S=${S} id=${d.ganador} gane=${gane} />`}
      ${reveal}
      <button class="btn ddgo" onClick=${() => { location.hash = 'daditos/' + m.crear(); }}>🎲 Otra mesa</button>
      <a class="btn ghost aslink" href="#daditos">← Volver</a></div>`;
  }

  const vivo = i >= 0 && d.dados[i] > 0;
  return html`<${Bar} title="Daditos" sub=${`Ronda ${d.ronda} · ${tot} dados · armada ${hhmm(DD.armada(id))}`} />
  <div class="body dd"><div class=${'ddjuego' + (miTurno ? ' toca' : '')}>${mesa(d.estado === 'revelando' ? html`<div class="ddcanto"><small>${d.rev.por === i ? 'Dijiste' : quien(d.rev.por) + ' dijo'}: ¡es todo chuku!</small><span class="ddq">${d.rev.q} × <${Dado} v=${d.rev.v} /></span><small class="ddtur">Levantando los cubiletes…</small></div>`
    : html`<div class=${'ddcanto' + (miTurno ? ' mio' : '')}>
      ${d.q ? html`<small>${d.de === i ? 'Cantaste' : quien(d.de) + ' cantó'}</small><span class="ddq">${d.q} × <${Dado} v=${d.c} /></span>` : html`<small>Ronda nueva</small><b>${miTurno ? 'Arrancás vos: cantá' : `Arranca ${quien(d.turno)}`}</b>`}
      <div class="ddreloj"><i style=${{ width: Math.min(100, seg / 45 * 100) + '%' }} /></div>
      <small class="ddtur">${miTurno ? `Te toca · ${seg} s` : `Le toca a ${quien(d.turno)} · ${seg} s`}</small>
    </div>`)}
    ${vivo && html`<button class=${'ddmios' + (ver ? ' ver' : '')} onClick=${() => { setVer(!ver); play('up'); }} aria-label=${ver ? 'Tapar mis dados' : 'Ver mis dados'}>
      <span class="ddbandeja"><span class="dddados">${(mine || Array(d.dados[i]).fill(0)).map(x => html`<${Dado} v=${ver ? x : 0} />`)}</span><${Raw} key=${'v' + d.ronda} h=${VASO} cls="ddvaso" /></span>
      <small>${ver ? 'Tocá para tapar' : '👀 Tocá el cubilete para espiar'}</small></button>`}
    ${miTurno && html`<div class="ddsel">
      <div class="ddqsel"><button class="btn ghost" aria-label="Menos" disabled=${q <= 1} onClick=${() => setSel([q - 1, v])}>−</button><b>${q}</b><button class="btn ghost" aria-label="Más" disabled=${q >= tot} onClick=${() => setSel([q + 1, v])}>+</button></div>
      <div class="ddcaras">${[1, 2, 3, 4, 5, 6].map(x => html`<button aria-pressed=${x === v} aria-label=${x} onClick=${() => setSel([q, x])}><${Dado} v=${x} /></button>`)}</div>
    </div>
    <div class="ddjugar">
      <button class=${'btn ddgo' + (d.q ? ' ghost' : '')} disabled=${!okCanto} onClick=${() => { m.cantar(id, q, v); play('tick'); }}>${okCanto ? `Cantar: ${DD.canto(q, v)}` : 'Cantá más'}</button>
      ${d.q && html`<button class="btn dddesc" onClick=${() => { m.desconfio(id); play('ko'); navigator.vibrate?.([40, 40, 120]); }}>${txt('desconfio')}</button>`}
    </div>`}</div>
    ${revela && html`<div class="ddover" role="dialog" aria-label="Se levantan los cubiletes"><${Revelacion} S=${S} u=${u} orden=${d.jugadores} anim /><button class="btn ddgo" onClick=${() => setVisto(u.ronda)}>Seguir</button></div>`}
    ${!revela && u && !u.abandono && html`<details class="card ddult"><summary>Ronda anterior</summary>${reveal}</details>`}
    ${u?.abandono && u.ronda === d.ronda - 1 && html`<p class="ddtxt ddcenter">${S.name(u.abandono)} abandonó: se tiró de nuevo.</p>`}
    ${vivo && html`<${Confirm2} label="Abandonar la mesa" onYes=${() => { m.salir(id); location.hash = 'daditos'; }} />`}
    <a class="btn ghost aslink" href="#daditos">← Volver</a>
  </div>`;
}
function useNow(ms = 1000) { const [n, setN] = useState(Date.now()); useEffect(() => { const i = setInterval(() => setN(Date.now()), ms); return () => clearInterval(i); }, [ms]); return n; }

function DraftView({ S, c, d, matches, players }) {
  const now = useNow();
  const elim = (c.format || 'elim') === 'elim', boss = bossOf(S, c), me = S.me.id;
  const seats = d.seats?.length ? d.seats : players, dropped = d.dropped || [];
  const active = seats.filter(id => !dropped.includes(id));
  const round = matches.filter(m => m.round === d.current_round);
  const allIn = round.length > 0 && round.every(cargada);
  const played = matches.filter(m => m.g1 != null || !m.p2);
  const st = elim ? L.elimState(seats, played, dropped) : null;
  const table = elim ? null : L.standings(seats, played).filter(r => !dropped.includes(r.id));
  const tie = elim ? [] : L.topTie(table, played);
  const outs = elim ? [...st.out.entries()].filter(([id]) => !dropped.includes(id)) : [];
  const needVol = elim && st.alive.length > 1 && st.alive.length % 2 === 1;
  const [vol, setVol] = useState(null), [dado, setDado] = useState(null), [otro, setOtro] = useState(false);
  const left = c.clock_minutes * 60 - (now - Date.parse(d.round_started_at)) / 1000;
  const insertRound = async r => {
    const f = await api.fresco('drafts', d.id) || d, van = f.seats?.length ? f.seats : seats, bajas = f.dropped || []; // la lista al día: alguien se pudo sumar recién
    const pairs = elim ? L.elimRound(L.elimState(van, played, bajas).alive, r, vol, new Set([...L.conSealed({ ...d, seats: van }, matches), ...matches.filter(m => !m.p2).map(m => m.p1)])) : L.swissRound(van.filter(id => !bajas.includes(id)), played);
    const seed = L.seedCode();
    await api.insert('matches', pairs.map(([p1, p2, k]) => ({ cubo_id: c.id, draft_id: d.id, round: r, p1, p2, seed, kind: k || (p2 ? null : 'bye'), label: k === 'bajar' ? 'Bajar ganador' : null, live: { ...LIVE0 }, ...(p2 ? {} : { g1: 2, g2: 0, winner_id: p1 }) })));
    setVol(null); play('vs');
  };
  const nextRound = run(async () => {
    if (needVol && !vol && !boss) throw new Error('Falta que se ofrezca un eliminado para bajar ganador');
    let ok; try { ok = await api.rpc('next_round', { p_draft: d.id, p_expected: d.current_round }); } catch (e) { reloadAll(); throw e; } // a este celu le puede faltar una partida
    if (!ok) { toast('Otro celu ya sorteó esta ronda'); reloadAll(); return; }
    await insertRound(d.current_round + 1);
  });
  const redraw = run(() => siOtroGano(() => insertRound(d.current_round)));
  // Entre que se crea la ronda y llegan los cruces pasa un instante: recién a los 5 s sin cruces se ofrece sortear de nuevo.
  const [trabada, setTrabada] = useState(false);
  useEffect(() => { setTrabada(false); if (round.length) return; const t = setTimeout(() => setTrabada(true), 5000); return () => clearTimeout(t); }, [d.id, d.current_round, !round.length]);
  const winner = elim ? st.winner : (tie.length ? dado : table[0]?.id);
  const closeDraft = run(async () => { await api.update('drafts', { id: d.id }, { status: 'done', winner_id: winner }); play('win'); });
  const drop = run(async () => {
    if (!confirm('¿Te bajás de este draft? ' + (elim ? 'Quedás eliminado.' : 'No te emparejan más; tus partidas jugadas quedan.'))) return;
    const pend = round.find(m => m.g1 == null && (m.p1 === me || m.p2 === me));
    if (pend) await api.update('matches', { id: pend.id }, pend.p1 === me ? { g1: 0, g2: 2, winner_id: pend.p2 } : { g1: 2, g2: 0, winner_id: pend.p1 });
    await api.update('drafts', { id: d.id }, { dropped: [...dropped, me] }); toast('Te bajaste del draft');
  });
  const canDrop = seats.includes(me) && !dropped.includes(me) && (!elim || st.alive.includes(me)) && !(elim && st.winner);
  const lastRound = elim ? st.alive.length <= 1 : d.current_round >= d.rounds;
  // Los que llegaron con el draft empezado: entran en la próxima ronda con un sealed, hasta que se sortea la final (o la última).
  const sealed = L.conSealed(d, matches), esperan = players.filter(id => !seats.includes(id));
  const esFinal = elim ? round.length === 1 && !!round[0].p2 && round[0].kind !== 'bajar' : d.current_round >= d.rounds;
  const entran = round.length > 0 && !esFinal && !(elim && st.winner);
  const entrar = run(async id => { await api.sumarAlDraft(d.id, id, d.current_round); play('coin'); toast(`${id === me ? 'Entrás' : S.name(id) + ' entra'} en la ronda ${d.current_round + 1}. ¡A armar el sealed!`); });
  const sumarme = run(async () => { await api.insert('signups', { cubo_id: c.id }); play('coin'); });
  const sld = id => sealed.has(id) && html`<small class="sld">sealed</small>`;
  return html`
    ${c.clock_mode === 'round' ? html`<div class="timer"><div><p class="lbl">Ronda ${d.current_round} · ${c.clock_minutes} min</p></div><strong class=${left < 300 ? 'blink' : ''}>${left > 0 ? L.mmss(left) : '¡TIEMPO!'}</strong></div>`
      : html`<div class="timer"><div><p class="lbl">Reloj de ajedrez</p><small class="mute">${c.clock_minutes} min por jugador · en cada partida</small></div><strong>⏱</strong></div>`}
    ${d.pairing_mode === 'seat' && d.current_round === 1 && html`<p class="hint">Asientos: ${seats.map(id => S.name(id)).join(' → ')}</p>`}
    ${round.map(m => html`<${MatchRow} S=${S} m=${m} />`)}
    ${round.length > 0 && (S.adminId === me || isModOf(S)) && html`<button class="link small" onClick=${() => setOtro(true)}>Jugaron otro cruce</button>`}
    ${otro && html`<${VentanaCruce} S=${S} d=${d} matches=${matches} elim=${elim} sigue=${!lastRound} falta=${round.find(m => !cargada(m))} onClose=${() => setOtro(false)} />`}
    ${(esperan.length > 0 || !players.includes(me)) && html`<div class="card tarde"><p class="lbl">Llegaron con el draft empezado</p>
      ${esperan.map(id => html`<div class="tr2"><${Av} m=${S.mem.get(id)} /><b>${S.name(id)}</b>${entran && (id === me || boss) ? html`<button class="btn small" onClick=${() => entrar(id)}>Entra ya</button>` : html`<span class="mute">juega el próximo</span>`}</div>`)}
      ${!players.includes(me) && html`<button class="btn ghost" onClick=${sumarme}>Me sumo</button>`}
      ${entran && esperan.length > 0 && html`<p class="hint">Entra en la ronda ${d.current_round + 1} con un sealed. Si no, juega desde el próximo draft.</p>`}</div>`}
    ${!round.length && !trabada && html`<div class="card"><p>Sorteando la ronda ${d.current_round}…</p></div>`}
    ${!round.length && trabada && html`<div class="card"><p>La ronda ${d.current_round} quedó sin cruces (se cortó la conexión al sortear).</p><button class="btn" onClick=${redraw}>Sortear ronda ${d.current_round}</button></div>`}
    ${allIn && !lastRound && needVol && html`<div class="card"><p class="lbl">Sobra uno en carrera: ¿qué eliminado se ofrece para bajar ganador?</p>
      <div class="chips">${outs.map(([id]) => html`<button type="button" aria-pressed=${vol === id} onClick=${() => setVol(vol === id ? null : id)}>${S.name(id)}</button>`)}</div>
      <p class="hint">Si el que baja gana, el otro queda afuera; el que baja no vuelve igual.${boss ? ' Si nadie se ofrece, podés sortear igual y pasa directo.' : ''}</p></div>`}
    ${allIn && !lastRound && html`<button class="btn" onClick=${nextRound}>Sortear ronda ${d.current_round + 1}${needVol && !vol ? ' (sin voluntario: pasa directo)' : ''}</button>`}
    ${allIn && lastRound && tie.length > 0 && !dado && html`<button class="btn" onClick=${() => { setDado(L.shuffle(tie)[0]); play('ding'); }}>🎲 Empate en la punta (${tie.map(id => S.name(id)).join(', ')}): tirar el dado</button>`}
    ${allIn && lastRound && winner && html`${dado && html`<p class="ready go">🎲 Salió ${S.name(dado)}</p>`}<button class="btn" onClick=${closeDraft}>Cerrar draft: gana ${S.name(winner)}</button>`}
    ${elim ? html`<h3 class="sec">En carrera (${st.alive.length})</h3>
      <div class="dplayers">${st.alive.map(id => html`<span class=${id === me ? 'me' : ''}><${Av} m=${S.mem.get(id)} /><b>${S.name(id)}</b>${sld(id)}</span>`)}</div>
      ${outs.length > 0 && html`<p class="hint">Afuera: ${outs.map(([id, r]) => `${S.name(id)} (R${r})`).join(', ')}${dropped.length ? ' · Se bajaron: ' + dropped.map(id => S.name(id)).join(', ') : ''}</p>`}`
    : html`<h3 class="sec">Standings</h3>
      <div class="stand">${table.map((r, i) => html`<div class=${'st ' + (r.id === me ? 'me' : '')}><span class="pos">${i + 1}</span><${Av} m=${S.mem.get(r.id)} /><span class="nm">${S.name(r.id)} ${sld(r.id)}</span><span class="mute">${r.w}-${r.l}${r.d ? '-' + r.d : ''}</span><b>${r.pts}</b></div>`)}</div>
      ${dropped.length > 0 && html`<p class="hint">Se bajaron: ${dropped.map(id => S.name(id)).join(', ')}</p>`}`}
    ${canDrop && html`<button class="link small" onClick=${drop}>Me bajo de este draft</button>`}`;
}

// Jugaron un cruce que no salió del sorteo: el Admin o un mod dice quiénes y cómo salió (o que falta jugarlo).
function VentanaCruce({ S, d, matches, elim, sigue, falta, onClose }) {
  const [sel, setSel] = useState([]), [res, setRes] = useState(null), [corrige, setCorrige] = useState(false);
  const r = d.current_round, [a, b] = sel, van = sel.length === 2, N = id => S.name(id), vs = (x, y, g) => y ? `${N(x)} ${g ? g.join('-') : 'vs'} ${N(y)}` : `${N(x)} pasa directo`;
  // Si alguno de los dos ya jugó en esta ronda, la partida es de la que sigue, salvo que se esté corrigiendo esta.
  const jugo = van && matches.some(m => m.round === r && m.p2 && m.g1 != null && (sel.includes(m.p1) || sel.includes(m.p2)));
  const ronda = jugo && sigue && !corrige ? r + 1 : r, espera = ronda > r && falta;
  const plan = useMemo(() => { if (!van) return null;
    try { return L.cruceAMano({ seats: d.seats, dropped: d.dropped || [], matches, ronda, elim, a, b, pasaron: new Set([...L.conSealed(d, matches), ...matches.filter(m => !m.p2).map(m => m.p1)]) }); } catch (e) { return { error: e.message }; } },
  [a, b, ronda, matches.map(m => m.id + m.g1 + m.g2).join()]);
  const otros = plan?.poner?.slice(1) || [], resto = otros.filter(x => x[1]), libre = otros.find(x => !x[1]);
  const toca = id => { setSel(sel.includes(id) ? sel.filter(x => x !== id) : [...sel, id]); setRes(null); setCorrige(false); play('tick'); };
  const cargar = run(async () => {
    const [x, y, k] = plan.poner[0], g = res && (x === a ? res : [res[1], res[0]]);
    await api.rpc('poner_cruces', { p_draft: d.id, p_ronda: ronda, p_sacar: plan.sacar.map(m => m.id),
      p_cruces: [[x, y, k, g], ...plan.poner.slice(1)].map(([p1, p2, kind, g]) => ({ p1, p2, kind, g1: p2 ? g?.[0] ?? null : 2, g2: p2 ? g?.[1] ?? null : 0 })) });
    play('ding'); toast('Cruce cargado'); onClose(); });
  const opcion = (v, t) => html`<button type="button" aria-pressed=${String(res) === String(v)} onClick=${() => setRes(v)}>${t}</button>`;
  return html`<${Ventana} titulo="Jugaron otro cruce" onClose=${onClose}>
    <p class="lbl">¿Quiénes?</p>
    <div class="chips">${d.seats.filter(id => !(d.dropped || []).includes(id)).map(id => html`<button type="button" key=${id} aria-pressed=${sel.includes(id)} disabled=${van && !sel.includes(id)} onClick=${() => toca(id)}>${N(id)}</button>`)}</div>
    ${jugo && sigue && html`<div class="seg2"><button type="button" aria-pressed=${!corrige} onClick=${() => setCorrige(false)}><b>Ronda ${r + 1}</b></button><button type="button" aria-pressed=${corrige} onClick=${() => setCorrige(true)}><b>Corregir la ${r}</b></button></div>`}
    ${plan?.error ? html`<p class="hint">${plan.error}.</p>` : espera ? html`<p class="hint">Para pasar a la ronda ${ronda}, primero cargá ${vs(falta.p1, falta.p2)}.</p>`
      : plan && html`<p class="lbl">${N(a)} vs ${N(b)}: ¿cómo salió?</p>
        <div class="chips">${SCORES.filter(x => !elim || x[0] !== x[1]).map(x => opcion(x, x.join('-')))}${opcion(false, 'Todavía no jugaron')}</div>
        ${plan.sacar.length > 0 && html`<p class="hint">Se saca ${L.enLista(plan.sacar.map(m => vs(m.p1, m.p2, m.g1 != null && m.p2 && [m.g1, m.g2])))}.</p>`}
        ${resto.length > 0 && html`<p class="hint">Queda ${L.enLista(resto.map(([x, y]) => vs(x, y)))}.</p>`}
        ${libre && html`<p class="hint">${N(libre[0])} pasa directo, salvo que cargues otro cruce.</p>`}`}
    <button class="btn" disabled=${!plan || plan.error || espera || res === null} onClick=${cargar}>Cargar</button><//>`;
}

function MatchRow({ S, m }) {
  const a = S.mem.get(m.p1), b = S.mem.get(m.p2), me = S.me.id, mine = m.p1 === me || m.p2 === me;
  const c = S.cubos.find(x => x.id === m.cubo_id), d = S.drafts.find(x => x.id === m.draft_id);
  const boss = bossOf(S, c), noDraw = m.is_final || (c && (c.format || 'elim') === 'elim');
  const canEdit = (mine || boss || (m.is_free && m.created_by === me)) && (d?.status !== 'done' || boss);
  const report = run(async ([g1, g2]) => { await api.update('matches', { id: m.id }, { g1, g2, winner_id: g1 > g2 ? m.p1 : g2 > g1 ? m.p2 : null, reported_by: me }); play('ding'); });
  const [edit, setEdit] = useState(false);
  if (!m.p2) return html`<div class="match"><div class="p"><${Av} m=${a} /><span>${S.name(m.p1)}</span></div><div class="vs">BYE<div class="sc">pasa</div></div><div class="p"></div></div>`;
  const reported = m.g1 != null, sld = S.conSealed(m);
  return html`${m.kind === 'bajar' && html`<p class="mtag">⬇ Bajar ganador: ${S.name(m.p2)} se ofrece</p>`}${sld.length > 0 && html`<p class="mtag">📦 ${sld.map(id => S.name(id)).join(' y ')} ${sld.length > 1 ? 'juegan' : 'juega'} con sealed</p>`}<div class=${'match ' + (mine ? 'mine' : '')}>
      <div class="p"><${Av} m=${a} /><span class=${m.winner_id === m.p1 ? 'win' : ''}>${S.name(m.p1)}</span></div>
      <div class="vs">VS<div class="sc">${reported ? `${m.g1}-${m.g2}` : m.live?.tx > 0 && m.live.tx < 6 ? `turno ${m.live.tx}/5` : 'en juego'}</div></div>
      <div class="p"><${Av} m=${b} /><span class=${m.winner_id === m.p2 ? 'win' : ''}>${S.name(m.p2)}</span></div>
    </div>
    ${(!reported || edit) ? (canEdit ? html`<div class="scores">${SCORES.filter(x => !noDraw || x[0] !== x[1]).map(x => html`<button onClick=${() => { report(x); setEdit(false); }}>${x[0]}-${x[1]}</button>`)}</div>` : '')
      : canEdit && html`<button class="link small" onClick=${() => setEdit(true)}>Corregir resultado</button>`}`;
}

// Una partida vale apenas se carga el resultado (un bye, desde que se sortea).
const cargada = m => !m.p2 || m.g1 != null;
const bossOf = (S, c) => !!c && (S.adminId === S.me.id || isModOf(S) || c.created_by === S.me.id);
const isModOf = S => (S.settings.mods || []).some(n => n.toLowerCase() === S.me.nick.toLowerCase());

// ---------- PARTIDA ----------
function PartidaTab({ S, arg }) {
  const c = S.cubo;
  const open = S.matches.filter(m => m.p2 && m.g1 == null && (m.is_free || !c || m.cubo_id === c.id));
  const m = arg ? S.matches.find(x => x.id === arg) : open.filter(x => x.p1 === S.me.id || x.p2 === S.me.id).sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  if (!m) return html`<${Bar} title="Partida" sub="No tenés partida en juego" S=${S} />
    <div class="body">
      <${DaditosLink} S=${S} arriba />
      <p>Cuando salen los pairings, tu partida aparece acá y la ven solo vos y tu rival.</p>
      ${open.length > 0 && html`<h3 class="sec">Partidas en juego</h3>${open.map(x => html`<a class="card aslink" href=${'#partida/' + x.id}>${S.name(x.p1)} vs ${S.name(x.p2)}</a>`)}`}
      <${Dice} inline />
      <${DaditosLink} S=${S} />
    </div>`;
  return html`<${Live} S=${S} m=${m} c=${S.cubos.find(x => x.id === m.cubo_id)} />`;
}

// Toques del contador: se suman en el celu y se mandan en tandas. Sin señal quedan guardados
// (aunque se recargue la página) y se reintentan solos; la pantalla muestra servidor + pendientes.
const outbox = (() => {
  const K = 'cubo-outbox';
  let box = {}; try { box = JSON.parse(localStorage.getItem(K) || '{}'); } catch {}
  let busy = false, timer = null;
  const subs = new Set();
  const save = () => { try { localStorage.setItem(K, JSON.stringify(box)); } catch {} subs.forEach(f => f()); };
  const later = ms => { clearTimeout(timer); timer = setTimeout(flush, ms); };
  async function flush() {
    if (busy) return; busy = true;
    let failed = false;
    try {
      for (const mid of Object.keys(box)) for (const k of Object.keys(box[mid] || {})) {
        const d = box[mid][k]; if (!d) { delete box[mid][k]; continue; }
        const live = await api.liveAddQuiet(mid, k, d);
        box[mid][k] -= d; if (!box[mid][k]) delete box[mid][k]; if (!Object.keys(box[mid]).length) delete box[mid];
        save(); if (live) api.echoLive(mid, live);
      }
    } catch (e) { failed = true; if (/permiso|no existe|ya no existe/i.test(e.message)) { box = {}; save(); } }
    busy = false;
    if (Object.keys(box).length) later(failed ? 4000 : 150);
  }
  addEventListener('online', () => later(0));
  if (Object.keys(box).length) later(1500);
  return {
    add(mid, k, d) { box[mid] = box[mid] || {}; box[mid][k] = (box[mid][k] || 0) + d; save(); later(250); },
    get: (mid, k) => box[mid]?.[k] || 0,
    // Manda ya lo que falte y espera. false: no se pudo.
    async vaciar(mid) { for (let i = 0; this.pending(mid); i++) { if (i > 80) return false; if (!busy) flush(); await new Promise(r => setTimeout(r, 50)); } return true; },
    pending: mid => Object.values(box[mid] || {}).reduce((t, d) => t + Math.abs(d), 0),
    sub(f) { subs.add(f); return () => subs.delete(f); },
  };
})();

function Live({ S, m, c }) {
  const now = useNow(250);
  const me = S.me.id;
  const flip = m.p1 === me; // yo abajo
  const lv = m.live || {};
  const [, bump] = useState(0);
  useEffect(() => outbox.sub(() => bump(x => x + 1)), []);
  const val = k => (lv[k] ?? (k[0] === 'l' ? 20 : 0)) + outbox.get(m.id, k);
  const queued = outbox.pending(m.id);
  const nGame = val('ga') + val('gb'), hist = s => lv['h' + s]?.n === nGame ? lv['h' + s].v : []; // el historial es de este game
  const fresco = useRef(); fresco.current = { val, hist, nGame }; // lo último, para lo que corre con demora
  const poner = (k, v) => m.is_free ? libre.set(m.id, k, v) : api.rpc('live_set', { p_match: m.id, p_key: k, p_value: v }).catch(() => {});
  const [del, setDel] = useState({});
  const delT = useRef({});
  const [vista, setVistaS] = useState(pref.get('cubo-vista', 'celu'));
  const setVista = v => { pref.set('cubo-vista', v); setVistaS(v); play('tick'); };
  const sync = useSync();
  // Cambios agrupados: a los 1,2 s se anuncia quién marcó qué, para que el rival lo vea y no lo marque dos veces.
  const evPend = useRef({}), evT = useRef(null);
  const ev = lv.ev, [evSeen, setEvSeen] = useState(0);
  useEffect(() => { if (ev?.t) { setEvSeen(Date.now()); if (ev.by !== me) play('tick'); } }, [ev?.t]);
  const add = (k, d) => {
    evPend.current[k] = (evPend.current[k] || 0) + d; clearTimeout(evT.current);
    evT.current = setTimeout(() => {
      const ch = evPend.current; evPend.current = {}; if (!Object.values(ch).some(Boolean)) return;
      poner('ev', { by: me, ch, t: Date.now() });
      // Historial de vidas: se guarda en la partida, así los dos celus muestran lo mismo.
      for (const s of ['a', 'b']) if (ch['l' + s]) { const { val, hist, nGame } = fresco.current, r = L.recorrido(hist(s), val('l' + s)).slice(1); if (r.length !== hist(s).length) poner('h' + s, { n: nGame, v: r.slice(-40) }); }
    }, 1200);
    setDel(x => ({ ...x, [k]: { d: (x[k] && Date.now() - x[k].t < 1600 ? x[k].d : 0) + d, t: Date.now() } }));
    clearTimeout(delT.current[k]); delT.current[k] = setTimeout(() => setDel(x => ({ ...x, [k]: null })), 1700);
    navigator.vibrate?.(8);
    if (m.is_free) libre.add(m.id, k, d); else outbox.add(m.id, k, d); play(d > 0 ? 'up' : 'down'); };
  const chess = c?.clock_mode === 'chess';
  const base = (c?.clock_minutes || 20) * 60;
  const clock = lv.clock || { a: base, b: base, run: false, turn: 'a' };
  const setClock = run(async cl => { await api.rpc('live_set', { p_match: m.id, p_key: 'clock', p_value: cl }); });
  const left = s => L.chessLeft(clock, s, now);
  const tapClock = s => {
    if (left(s) <= 0) return;
    if (!clock.run) setClock({ ...clock, run: true, turn: s, since: Date.now() });
    else if (clock.turn === s) { const o = s === 'a' ? 'b' : 'a'; setClock({ ...clock, [s]: left(s), turn: o, since: Date.now() }); play('up'); }
  };
  const pause = () => clock.run ? setClock({ ...clock, [clock.turn]: left(clock.turn), run: false, since: null }) : setClock({ ...clock, run: true, since: Date.now() });
  const outSide = chess && ['a', 'b'].find(s => left(s) <= 0);
  const prevOut = useRef(null);
  useEffect(() => { if (outSide && prevOut.current !== outSide) play('ko'); prevOut.current = outSide; }, [outSide]);
  const draft = S.drafts.find(d => d.id === m.draft_id);
  const rleft = draft ? (c.clock_minutes * 60 - (now - Date.parse(draft.round_started_at)) / 1000) : null;
  const games = [val('ga'), val('gb')];
  // Quién salió y quién ganó cada game: queda guardado en la partida. Los partidos libres no se guardan.
  const jugados = lv.juegos || [], sale = jugados[nGame]?.s;
  const anotar = x => { const js = Array.from({ length: Math.max(jugados.length, nGame + 1) }, (_, i) => jugados[i] || {}); js[nGame] = { ...js[nGame], ...x }; return poner('juegos', js); };
  const marcarSale = s => { anotar({ s: sale === s ? null : s }); play('tick'); navigator.vibrate?.(8); };
  // Tiempo de la ronda cumplido: turnos extra. Cada toque lleva el número al que pasa, así que si tocan los dos a la vez no se saltea uno.
  const elim = m.is_final || (c?.format || 'elim') === 'elim', tarde = !!draft && !chess && rleft <= 0 && m.g1 == null, tx = lv.tx || 0;
  const fin = tarde && L.finRonda({ t: tx, elim, games, vidas: [val('la'), val('lb')] });
  const pasar = t => { poner('tx', t); play('up'); navigator.vibrate?.(8); };
  const sono = useRef(tarde);
  useEffect(() => { if (tarde && !sono.current) { play('ko'); navigator.vibrate?.([80, 60, 80]); } sono.current = tarde; }, [tarde]);
  const giveGame = run(async s => {
    clearTimeout(evT.current); evPend.current = {};
    const de0 = [['la', 20], ['lb', 20], ['pa', 0], ['pb', 0], ...(tarde ? [['tx', 6]] : [])];
    if (m.is_free) libre.add(m.id, 'g' + s, 1); else {
      // Primero llegan los toques pendientes: si no, el último daño caería en el game nuevo.
      if (!await outbox.vaciar(m.id)) throw new Error('Sin conexión: probá de nuevo en un rato');
      await anotar({ g: s }); await api.rpc('live_add', { p_match: m.id, p_key: 'g' + s, p_delta: 1 }); }
    if (m.is_free) for (const [k, v] of de0) libre.set(m.id, k, v); else for (const [k, v] of de0) await api.rpc('live_set', { p_match: m.id, p_key: k, p_value: v });
    play('ding');
  });
  const conceder = s => { if (confirm(`¿Game para ${S.name(s === 'a' ? m.p1 : m.p2)}?`)) giveGame(s); };
  const endFree = run(async () => { if (!confirm('¿Terminar la partida? Las libres no se guardan.')) return; libre.end(m.id); play('win'); toast('Partida terminada'); location.hash = 'torneo'; });
  const report = run(async () => { const [g1, g2] = games; if (!confirm(`¿Cargar el resultado ${g1}-${g2}?`)) return; await api.update('matches', { id: m.id }, { g1, g2, winner_id: g1 > g2 ? m.p1 : g2 > g1 ? m.p2 : null, reported_by: me }); play('win'); toast('Resultado cargado'); location.hash = 'torneo'; });

  const mine = m.p1 === me || m.p2 === me;
  const low = m.p1 === me ? 'a' : 'b', high = low === 'a' ? 'b' : 'a';
  const lado = s => S.name(s === 'a' ? m.p1 : m.p2);
  const side = (s, top) => {
    const pid = s === 'a' ? m.p1 : m.p2, p = S.mem.get(pid), life = val('l' + s), pz = val('p' + s);
    const to = chess && left(s) <= 0, dead = life <= 0 || pz >= 10 || to, rec = L.recorrido(hist(s), life);
    const cls = top ? (vista === 'mesa' ? 'top ' : 'opp ') : '';
    return html`<div class=${'pside ' + cls + (dead ? 'ko' : '')} style=${estiloDe(p)}>
      <div class="who">${mine && html`<span class=${'tag ' + (pid === me ? 'yo' : '')}>${pid === me ? 'VOS' : 'RIVAL'}</span>`}<${Av} m=${p} /><span class="nm">${S.name(p?.id)}</span><button class="gm" onClick=${() => conceder(s)} aria-label=${`${S.name(p?.id)} ganó ${s === 'a' ? games[0] : games[1]}. Darle este game`}>G${s === 'a' ? games[0] : games[1]}</button>
        ${!m.is_free && m.g1 == null && (!sale || sale === s) && html`<button class="sale" aria-pressed=${sale === s} onClick=${() => marcarSale(s)} aria-label=${(sale === s ? 'Sale ' : 'Marcar que sale ') + S.name(p?.id)}>${sale === s ? 'SALE' : '¿SALE?'}</button>`}</div>
      ${chess && html`<button class=${'clk ' + (clock.run && clock.turn === s ? 'act ' : '') + (to ? 'out' : '')} onClick=${() => tapClock(s)}>
        <span>${L.mmss(left(s))}</span><small>${to ? 'sin tiempo' : clock.run && clock.turn === s ? 'tocá al terminar tu turno' : clock.run ? 'esperando' : 'tocá para arrancar'}</small></button>`}
      <div class=${'hp' + (life <= 5 ? ' poca' : life <= 10 ? ' media' : '')} style=${{ '--v': Math.max(0, Math.min(100, life * 5)) + '%' }}><i style=${{ width: Math.max(0, Math.min(100, life * 5)) + '%' }}></i></div>
      <div class="lrow"><button class="lb" onClick=${() => add('l' + s, -1)} aria-label=${'Restar vida a ' + S.name(p?.id)}>−</button><span class="n" key=${'n' + life}>${life}${!!del['l' + s]?.d && html`<em class=${'delta ' + (del['l' + s].d > 0 ? 'up' : 'dn')} key=${del['l' + s].t}>${del['l' + s].d > 0 ? '+' : ''}${del['l' + s].d}</em>`}</span><button class="lb" onClick=${() => add('l' + s, 1)} aria-label=${'Sumar vida a ' + S.name(p?.id)}>+</button></div>
      <p class="vidas" aria-label="Historial de vidas">${rec.length > 1 && html`${rec.length > 9 ? '… ' : ''}${rec.slice(-9, -1).map(x => x + ' → ')}<b>${life}</b>`}</p>
      <div class="poi"><button class="pb" onClick=${() => pz > 0 && add('p' + s, -1)} aria-label=${'Restar veneno a ' + S.name(p?.id)}>−</button>
        <div class="pz"><span class="pl">${txt('veneno') === 'Veneno' ? '☠' : '💉'} ${txt('veneno')} ${pz}/10</span><span class="pips">${Array.from({ length: 10 }, (_, i) => html`<i class=${i < pz ? 'on' : ''}></i>`)}</span></div>
        <button class="pb" onClick=${() => pz < 10 && add('p' + s, 1)} aria-label=${'Sumar veneno a ' + S.name(p?.id)}>+</button></div>
      ${dead && html`<div class="kobox"><p class="kot">${to ? '¡TIEMPO!' : txt('ko')}</p><p class="kogg">${['GG', 'GG no re', 'GG WP', 'GG, otra'][(games[0] + games[1] + (s === 'a' ? 0 : 1)) % 4]}${pz >= 10 ? (txt('veneno') === 'Veneno' ? ' · ☠ 10 venenos' : ' · 💉 10 ' + txt('veneno').toLowerCase()) : ''}</p><button class="btn small" onClick=${() => giveGame(s === 'a' ? 'b' : 'a')}>Game para ${S.name(s === 'a' ? m.p2 : m.p1)}</button></div>`}
    </div>`;
  };
  const evTxt = ev && Date.now() - evSeen < 12000 && evSeen ? Object.entries(ev.ch || {}).filter(([, d]) => d).map(([k, d]) =>
    `${(k[1] === 'a' ? m.p1 : m.p2) === me ? 'vos' : S.name(k[1] === 'a' ? m.p1 : m.p2)} ${d > 0 ? '+' : ''}${d}${k[0] === 'p' ? ' ☠' : k[0] === 'g' ? ' game' : ''}`).join(' · ') : '';
  const evAlert = evTxt && ev.by !== me;
  const warn = rleft != null && rleft < 300;
  return html`<div class=${'life2 ' + vista}>
      ${side(high, true)}
      <div class="ctl">
        <${Dice} tools />
        ${chess ? html`<button class="led" onClick=${pause} aria-label=${clock.run ? 'Pausar reloj' : 'Arrancar reloj'}><small>RELOJ</small><b>${clock.run ? '❚❚' : '▶'}</b></button>`
          : html`<div class=${'led ' + (warn ? 'warn' : '')} role="timer" aria-label="Tiempo de ronda"><small>${draft ? 'RONDA ' + draft.current_round : m.is_free ? (m.label || 'LIBRE').toUpperCase() : 'TIEMPO'}</small><b>${rleft != null ? (rleft > 0 ? L.mmss(rleft) : '00:00') : '--:--'}</b></div>`}
        <button class="tool" onClick=${() => setVista(vista === 'mesa' ? 'celu' : 'mesa')} aria-label=${vista === 'mesa' ? 'Cambiar a cada uno con su celu' : 'Cambiar a un celu en la mesa'}><${Raw} h=${TOOL_IC[vista === 'mesa' ? 'mesa' : 'celu']} /><small>${vista === 'mesa' ? 'MESA' : 'CELU'}</small></button>
        ${m.is_free ? html`<button class="tool ok" onClick=${endFree} aria-label="Terminar partida"><b>${games[0]}-${games[1]}</b><small>TERMINAR</small></button>`
          : html`<button class="tool ok" onClick=${report} disabled=${games[0] === games[1] && (elim || (!games[0] && !(fin && fin.empate)))} aria-label="Cargar resultado"><b>${games[0]}-${games[1]}</b><small>CARGAR</small></button>`}
      </div>
      <div class="medio">${fin && html`<div class="extra" role="status">
        ${tx > 0 && html`<button class="atras" onClick=${() => pasar(tx - 1)} aria-label="Volver un turno atrás">↩</button>`}
        <b>${fin.turno === 0 ? 'Tiempo: termina este turno' : fin.turno ? `Turno extra ${fin.turno}/5` : fin.gana ? `Gana ${lado(fin.gana)} ${Math.max(...games)}-${Math.min(...games)}: cargá el resultado` : fin.empate ? `Empate ${games[0]}-${games[1]}: el game en curso no cuenta`
          : fin.vida ? `${lado(fin.vida)} tiene más vida` : 'Igualados: siguen. Pierde el primero que quede con menos vida'}</b>
        ${fin.turno != null ? html`<button class="btn small" onClick=${() => pasar(tx + 1)}>Pasó el turno</button>` : fin.vida ? html`<button class="btn small" onClick=${() => giveGame(fin.vida)}>Game para ${lado(fin.vida)}</button>` : ''}</div>`}
      <div class="syncrow"><span class=${'dot ' + (sync === false || queued > 3 ? 'off' : '')}>${queued > 3 ? `${queued} POR MANDAR` : sync === false ? 'SIN SEÑAL' : 'EN VIVO'}</span>
        <button class="libro" onClick=${() => { sessionStorage.setItem('cubo-buscar', '1'); location.hash = 'pool'; }} aria-label="Buscar una carta y sus reglas"><span aria-hidden="true">📖</span> REGLAS</button>
        <span class=${'ev ' + (evAlert ? 'alert' : '')} aria-live="polite">${evTxt ? `${ev.by === me ? 'Vos' : S.name(ev.by)}: ${evTxt}` : vista === 'mesa' ? 'Un celu en el medio' : 'Cada uno ve lo mismo en su celu'}</span></div></div>
      ${side(low, false)}
    </div>`;
}

const TOOL_IC = {
  6: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1.5" y="1.5" width="13" height="13" rx="2.6" fill="#f6f0df" stroke="#000" stroke-width="1.4"/><path d="M3 3.2h8.5" stroke="#fff" stroke-width="1"/><g fill="#1a1020"><circle cx="5" cy="5" r="1.25"/><circle cx="11" cy="5" r="1.25"/><circle cx="5" cy="11" r="1.25"/><circle cx="11" cy="11" r="1.25"/></g><circle cx="8" cy="8" r="1.45" fill="#e0322b"/></svg>',
  20: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 .8 14.6 4.5v7L8 15.2 1.4 11.5v-7Z" fill="#c42030" stroke="#000" stroke-width="1.3" stroke-linejoin="round"/><path d="M8 3.6 12.2 10.8H3.8Z" fill="#e8394a" stroke="#ffe9c4" stroke-width=".9" stroke-linejoin="round"/><path d="M8 .8V3.6M14.6 4.5 12.2 10.8M1.4 4.5 3.8 10.8M3.8 10.8 1.4 11.5M12.2 10.8l2.4.7M3.8 10.8 8 15.2l4.2-4.4" stroke="#ffe9c4" stroke-width=".6" fill="none" opacity=".7"/></svg>',
  2: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7.2" fill="#d4d6db" stroke="#000" stroke-width="1.1"/><circle cx="8" cy="8" r="5" fill="#e0b84e" stroke="#6d7077" stroke-width=".7"/><g stroke="#6e4f0e" stroke-width=".6"><path d="M8 8 L12.30 8.00"/><path d="M8 8 L11.97 9.65"/><path d="M8 8 L11.04 11.04"/><path d="M8 8 L9.65 11.97"/><path d="M8 8 L8.00 12.30"/><path d="M8 8 L6.35 11.97"/><path d="M8 8 L4.96 11.04"/><path d="M8 8 L4.03 9.65"/><path d="M8 8 L3.70 8.00"/><path d="M8 8 L4.03 6.35"/><path d="M8 8 L4.96 4.96"/><path d="M8 8 L6.35 4.03"/><path d="M8 8 L8.00 3.70"/><path d="M8 8 L9.65 4.03"/><path d="M8 8 L11.04 4.96"/><path d="M8 8 L11.97 6.35"/></g><circle cx="8" cy="8" r="1.9" fill="#f3d27a" stroke="#6e4f0e" stroke-width=".6"/><circle cx="7.3" cy="7.7" r=".3" fill="#6e4f0e"/><circle cx="8.7" cy="7.7" r=".3" fill="#6e4f0e"/></svg>',
  celu: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1.5" y="2" width="5.5" height="12" rx="1" fill="#41e0ff" stroke="#000" stroke-width="1.2"/><rect x="9" y="2" width="5.5" height="12" rx="1" fill="#41e0ff" stroke="#000" stroke-width="1.2"/><path d="M3 5h2.5M10.5 5H13M3 8h2.5M10.5 8H13" stroke="#000" stroke-width="1"/><path d="M6.4 11h3.2" stroke="#ffd23f" stroke-width="1.4"/></svg>',
  mesa: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="4" y="1.5" width="8" height="13" rx="1.2" fill="#41e0ff" stroke="#000" stroke-width="1.2"/><path d="M4 8h8" stroke="#000" stroke-width="1.2"/><path d="M6.2 5.6 8 3.8l1.8 1.8M6.2 10.4 8 12.2l1.8-1.8" stroke="#000" stroke-width="1.1" fill="none"/></svg>',
};

function Dice({ inline, tools }) {
  const [r, setR] = useState(null);
  const cv = useRef(null), busy = useRef(false), seq = useRef(0);
  const go = async kind => {
    if (busy.current) return; busy.current = true;
    const v = L.rnd(kind) + 1, n = ++seq.current;
    setR({ kind, v, done: false, n });
    await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, buzz = p => navigator.vibrate?.(p);
    try {
      if (kind === 2) await flipCoin(cv.current, v === 1, { reduced, onLand: () => { play('tick'); buzz(25); } });
      else await rollDie(cv.current, kind, v, { reduced, onBounce: b => { play('tick'); buzz(b === 1 ? 30 : 12); } });
    } catch (e) { console.error(e); }
    const crit = kind === 20 && v === 20, fail = kind === 20 && v === 1;
    play(crit ? 'full' : fail ? 'ko' : 'ding'); if (crit) buzz([40, 40, 90]); if (fail) buzz(200);
    setR({ kind, v, done: true, n }); busy.current = false;
  };
  useEffect(() => { document.documentElement.classList.toggle('rolling', !!r); return () => document.documentElement.classList.remove('rolling'); }, [!!r]);
  useEffect(() => {
    if (!r) return;
    let t = 0;
    const h = e => { const a = e.accelerationIncludingGravity; if (!a) return; if (Math.hypot(a.x || 0, a.y || 0, a.z || 0) > 25 && Date.now() - t > 1300) { t = Date.now(); go(r.kind); } };
    addEventListener('devicemotion', h); return () => removeEventListener('devicemotion', h);
  }, [r?.kind, !!r]);
  const crit = r?.done && r.kind === 20 && r.v === 20, fail = r?.done && r.kind === 20 && r.v === 1;
  const big = !r?.done ? '' : r.kind === 2 ? (r.v === 1 ? 'CARA' : 'CECA') : crit ? '¡20 NATURAL!' : fail ? 'PIFIA' : String(r.v);
  const kinds = [[6, 'd6'], [20, 'd20'], [2, 'Moneda']];
  const kbtn = (n, l, cls, extra = {}) => html`<button class=${cls} onClick=${() => go(n)} aria-label=${'Tirar ' + l} ...${extra}><${Raw} h=${TOOL_IC[n]} /><small>${l.toUpperCase()}</small></button>`;
  return html`${inline ? html`<div class="dicerow">${kinds.map(([n, l]) => kbtn(n, l, 'tool big'))}</div>` : kinds.map(([n, l]) => kbtn(n, l, 'tool'))}
    ${r && html`<div class=${'roll3d' + (r.done ? ' done' : '') + (crit ? ' crit' : '') + (fail ? ' fail' : '')} role="dialog" aria-label="Tirada">
      <div class="rres" aria-live="polite">${r.done ? html`<b key=${r.n}>${big}</b><small>${r.kind === 2 ? 'Moneda' : 'd' + r.kind}${crit || fail ? ' · salió ' + r.v : ''}</small>` : html`<small>${r.kind === 2 ? 'Tirando la moneda…' : 'Rodando…'}</small>`}</div>
      <canvas ref=${cv} onClick=${() => go(r.kind)} aria-label="Tocá para tirar de nuevo"></canvas>
      <div class="rbar">${kinds.map(([n, l]) => kbtn(n, l, '', { 'aria-pressed': r.kind === n }))}<button onClick=${() => !busy.current && setR(null)} aria-label="Cerrar"><span class="x">✕</span><small>CERRAR</small></button></div>
      <p class="rhint">Tocá el dado o sacudí el celu para tirar de nuevo</p>
    </div>`}`;
}

// ---------- COPA ----------
const cupRows = (S, y) => [...S.hist_results.filter(h => h.season === y),
  ...S.closed.filter(c => (c.day || c.closed_at || '').startsWith(String(y))).flatMap(c => filasCopa(S, c))];
function CopaTab({ S }) {
  const nowY = new Date().getFullYear(), dec = new Date().getMonth() === 11;
  // En diciembre ya aparece el año que viene, para votar el nombre de la edición.
  const years = [...new Set([nowY, ...(dec ? [nowY + 1] : []), ...S.seasons.map(s => s.year), ...S.hist_results.map(h => h.season), ...S.closed.map(c => +(c.day || c.closed_at || '').slice(0, 4)).filter(Boolean)])].sort((a, b) => b - a);
  const [y, setY] = useState(nowY), [vista, setVista] = useState(location.hash.includes('liga') ? 'liga' : location.hash.includes('historico') ? 'hist' : 'copa');
  const liga = vista === 'liga', hist = vista === 'hist';
  const season = S.seasons.find(s => s.year === y);
  const all = cupRows(S, y);
  const rank = L.cupRanking(all).filter(r => r.wins || r.finals), sum = L.cupSummary(all);
  const champs = y < nowY ? L.cupChampions(rank) : []; // cierra sola al pasar a enero
  const KIND = { cubo: 'Cubo', comillas: 'Cucomillas', cupanchito: 'Cupanchito' };
  const blk = (x, fin) => html`<i class=${(fin ? 'f ' : '') + (x.kind === 'cubo' ? '' : x.kind)} title=${(fin ? 'Final de ' : '') + KIND[x.kind] + ' de ' + x.n}>${x.n || ''}</i>`;
  return html`<${Bar} title=${liga ? 'Liga eterna' : hist ? 'Histórico' : 'Cucopa ' + y} sub=${hist ? 'Todas las copas, desde ' + years[years.length - 1] : season?.name ? 'Edición ' + season.name : 'Copa anual'} chip=${hist || liga ? null : html`<${Desplegable} cls="crown" label="Año" value=${y} onChange=${v => setY(+v)} options=${years.map(x => ({ v: x, l: String(x) }))} />`} />
    <div class="body">
      <div class="seg3 cuptabs">${[['copa', '🏆 Copa'], ['hist', '📜 Histórico'], ['liga', '📈 Liga']].map(([k, l]) => html`<button aria-pressed=${vista === k} onClick=${() => setVista(k)}><b>${l}</b></button>`)}</div>
      ${liga ? html`<${Liga} S=${S} />` : hist ? html`<${Historico} S=${S} years=${years.filter(x => x <= nowY)} onYear=${x => { setY(x); setVista('copa'); }} />` : html`
      ${champs.length > 0 && html`<div class="hero champ">${champs.map(id => html`<${Av} m=${S.mem.get(id)} cls="av56" />`)}<div><p class="t">🏆 ${champs.length > 1 ? 'Campeones' : 'Campeón'} ${y}</p><p>${champs.map(id => S.name(id)).join(' y ')}</p>${champs.length > 1 && html`<small class="mute">Empate en todo: título compartido</small>`}</div></div>`}
      ${sum.total > 0 && html`<div class="cupsum"><b>${sum.total}</b><span>cubos en ${y}</span><small>${[sum.cubo && sum.cubo < sum.total && `${sum.cubo} cubo${sum.cubo > 1 ? 's' : ''}`, sum.comillas && `${sum.comillas} cucomillas`, sum.cupanchito && `${sum.cupanchito} cupanchito${sum.cupanchito > 1 ? 's' : ''}`, sum.avg && `${sum.avg} jugadores en promedio (máx. ${sum.max})`].filter(Boolean).join(' · ')}</small></div>`}
      <div class="rank">${rank.map((r, i) => html`<div class="rk"><span class="pos">${i + 1}</span><${Av} m=${S.mem.get(r.id)} /><div class="nm"><span>${S.mem.get(r.id)?.nick}</span>
        <div class="bars">${r.won.map(x => blk(x))}${r.lost.map(x => blk(x, true))}</div></div><span class="w">${r.wins}</span></div>`)}</div>
      ${!rank.length && html`<p class="mute">Todavía no hay cubos cerrados en ${y}.</p>`}
      <div class="key"><span><i></i>Cubo</span><span><i class="comillas"></i>Cucomillas</span><span><i class="cupanchito"></i>Cupanchito</span><span><i class="f"></i>Final</span><small>El número es de cuántos era el cubo.</small></div>
      ${y === nowY && rank.length > 0 && html`<details class="more how"><summary>¿Cómo se gana?</summary>
        <p>Gana quien más cubos ganó. Si empatan: más finales, después el peso de los cubos ganados (más gente vale más, de 8 para arriba el doble, un cubo de dos drafts más que un cucomillas, el cupanchito lo mínimo) y después el de las finales. En ese peso, quien jugó una parte del cubo suma su parte: un draft de dos es la mitad, y entrar tarde con sealed, la mitad de ese draft. Cierra sola el 31/12 a las 23:59.</p></details>`}
      <${CopaAdmin} S=${S} y=${y} season=${season} rank=${rank} />
      ${season?.prize && html`<div class="prize"><${Raw} h=${trophySvg} /><div><p class="lbl">Premio anual</p>${season.prize}</div></div>`}
      ${(() => { const adm = S.closed.filter(c => (c.day || c.closed_at || '').startsWith(String(y))).map(c => [c, (S.cubo_photos || []).find(p => p.cubo_id === c.id && p.kind === 'admin')]).filter(([, p]) => p);
        return adm.length > 0 && html`<h3 class="sec">Admins del ${y}</h3><div class="pgrid">${adm.map(([c, p]) => html`<a class="ph admin" href=${'#historial/' + c.id}><img loading="lazy" src=${p.url} alt=${'Admin ' + (S.mem.get(c.winner_id)?.nick || '')} /><b>♛ ${S.mem.get(c.winner_id)?.nick || ''} · ${fmtDay(c.day)}</b></a>`)}</div>`; })()}
      `}
    </div>`;
}

// Histórico: campeón de cada año y la tabla de todos los años juntos (como la pizarra del grupo).
function Historico({ S, years, onYear }) {
  const nowY = new Date().getFullYear();
  const porAnio = years.map(y => { const rank = L.cupRanking(cupRows(S, y)).filter(r => r.wins || r.finals);
    return { y, name: S.seasons.find(s => s.year === y)?.name, champs: y < nowY ? L.cupChampions(rank) : [], lider: y === nowY ? rank[0]?.id : null, n: rank.reduce((a, r) => a + r.wins, 0) }; }).filter(a => a.n);
  const copas = new Map(); for (const a of porAnio) for (const id of a.champs) copas.set(id, (copas.get(id) || 0) + 1);
  const tabla = L.cupRanking(porAnio.flatMap(a => cupRows(S, a.y))).filter(r => r.wins || r.finals)
    .map(r => ({ ...r, copas: copas.get(r.id) || 0 })).sort((a, b) => b.wins - a.wins || (b.wins + b.finals) - (a.wins + a.finals) || b.copas - a.copas);
  return html`<h3 class="sec">Campeones</h3>
    <div class="campeones">${porAnio.map(a => html`<button class="ca" onClick=${() => onYear(a.y)}><span class="y">${a.y}</span><span class="cn">${a.name || 'Copa ' + a.y}</span>
      <span class="who">${a.champs.length ? a.champs.map(id => html`<${Av} m=${S.mem.get(id)} />`) : ''}<b>${a.champs.length ? a.champs.map(id => S.name(id)).join(' y ') : a.lider ? 'en juego · va ' + S.name(a.lider) : '—'}</b></span></button>`)}</div>
    <h3 class="sec">Tabla de todos los años</h3>
    <div class="htab" role="table">
      <div class="hr hh" role="row"><span>#</span><span>Cubero</span><span title="Copas ganadas">🏆</span><span title="Cubos ganados">G</span><span title="Finales perdidas">P</span><span title="Finales jugadas">F</span></div>
      ${tabla.map((r, i) => html`<div class="hr" role="row"><span class="pos">${i + 1}</span><span class="nm"><${Av} m=${S.mem.get(r.id)} />${S.mem.get(r.id)?.nick || '?'}</span><span>${r.copas || ''}</span><b>${r.wins}</b><span>${r.finals}</span><span>${r.wins + r.finals}</span></div>`)}
    </div>
    <p class="hint">G: cubos ganados · P: finales perdidas · F: finales jugadas</p>`;
}

// Liga eterna: Glicko-2 con las partidas de cubos reales desde el 1/1/2027 (sin libres).
const LIGA_DESDE = '2027-01-01';
function ligaDe({ cubos: todos, drafts, matches }) {
  const cubos = new Map(todos.filter(c => !c.is_test && c.day && c.day >= LIGA_DESDE).map(c => [c.id, c]));
  const conSealed = L.sealedDe(drafts, matches); // un mazo sellado contra uno drafteado dice menos: vale media partida
  return L.league(matches.filter(m => !m.is_free && cubos.has(m.cubo_id) && m.p2 && m.g1 != null).map(m => ({ ...m, day: cubos.get(m.cubo_id).day, w: conSealed(m).length ? 0.5 : 1 })));
}
function Liga({ S }) {
  const me = S.me.id;
  const { rows, vs } = ligaDe(S);
  const how = html`<details class="more how"><summary>¿Cómo funciona?</summary>
    <p>Usa <b>Glicko-2</b> (de Mark Glickman), una mejora del Elo: además del puntaje guarda cuánta confianza hay en él. Todos arrancan en 1500.</p>
    <p>Cuentan las partidas de los cubos (drafts, bajar ganador, final y triangular). Las partidas libres no cuentan, y una con sealed mueve la mitad.</p>
    <p>Quien jugó poco o hace mucho que no viene tiene un "±" grande: sus partidas lo mueven más rápido. El orden usa el puntaje prudente (puntaje − 2 × incertidumbre), así nadie queda arriba con dos partidas de suerte. "vos 3-1" es cómo te fue contra esa persona.</p>
    <p>Fuente: <a href="http://www.glicko.net/glicko/glicko2.pdf" target="_blank" rel="noopener">glicko.net/glicko/glicko2.pdf</a></p></details>`;
  if (!rows.length) return html`<div class="card"><p><b>Arranca el 1/1/2027.</b> Desde ahí, cada partida de un cubo mueve el puntaje de los dos.</p></div>${how}`;
  return html`<div class="stand liga">${rows.map((r, i) => { const [a, b] = vs(me, r.id);
      return html`<div class=${'st ' + (r.id === me ? 'me' : '')}><span class="pos">${i + 1}</span><${Av} m=${S.mem.get(r.id)} /><span class="nm">${S.name(r.id)}<small>${r.w}-${r.l}${r.id !== me && a + b ? ` · vos ${a}-${b}` : ''}</small></span><span class="mute">±${2 * r.rd}</span><b>${r.r}</b></div>`; })}</div>
    ${how}`;
}

// Nombre de la edición (propuesto y votado) y premio.
function CopaAdmin({ S, y, season, rank }) {
  const me = S.me.id, boss = S.adminId === me || isModOf(S), nowY = new Date().getFullYear();
  const names = (S.season_names || []).filter(n => n.year === y);
  const votes = S.season_name_votes || [];
  const activos = S.members.filter(m => m.status === 'active').length, need = Math.ceil(activos / 2);
  const [nm, setNm] = useState(''), [prize, setPrize] = useState(null);
  const propose = run(async e => { e.preventDefault(); const n = nm.trim().toUpperCase(); if (n.length < 2) throw new Error('Poné un nombre'); await api.insert('season_names', { year: y, name: n }); setNm(''); toast('Propuesto: ' + n); });
  const vote = run(async (n, yes) => { await api.upsert('season_name_votes', { name_id: n.id, member_id: me, yes }, 'name_id,member_id'); play('coin'); });
  const savePrize = run(async e => { e.preventDefault(); await api.upsert('seasons', { year: y, prize: prize.trim() || null }, 'year'); setPrize(null); toast('Premio guardado'); });
  return html`
    ${y >= nowY && !season?.name && html`<section class="dsec"><h3 class="sec">Nombre de la edición ${y}</h3>
      <p class="hint">Cualquiera propone y todos votan. Queda cuando nadie vota en contra y votó a favor al menos la mitad de los activos (${need}).</p>
      ${names.map(n => { const vs = votes.filter(v => v.name_id === n.id), si = vs.filter(v => v.yes).length, no = vs.filter(v => !v.yes).length, mine = vs.find(v => v.member_id === me);
        return html`<div class="vrow"><b>${n.name}</b><small>${si}/${need} a favor${no ? ` · ${no} en contra` : ''}</small>
          <div class="seg2"><button aria-pressed=${mine?.yes === true} onClick=${() => vote(n, true)}>👍 Sí</button><button aria-pressed=${mine?.yes === false} onClick=${() => vote(n, false)}>👎 No</button></div></div>`; })}
      <form class="row2" onSubmit=${propose}><input aria-label="Nombre propuesto" placeholder="Ej: TALADROCUP" maxlength="30" value=${nm} onInput=${e => setNm(e.target.value)} /><button class="btn" type="submit">Proponer</button></form>
    </section>`}
    ${boss && y >= nowY && (prize === null ? html`<button class="link small" onClick=${() => setPrize(season?.prize || '')}>${season?.prize ? 'Cambiar el premio anual' : '+ Poner el premio anual'}</button>`
      : html`<form class="row2" onSubmit=${savePrize}><input aria-label="Premio anual" maxlength="80" value=${prize} onInput=${e => setPrize(e.target.value)} /><button class="btn" type="submit">Guardar</button></form>`)}`;
}

// ---------- GENTE ----------
function GenteTab({ S }) {
  const me = S.me;
  const pend = S.members.filter(m => m.status === 'pending');
  const act = S.members.filter(m => m.status === 'active').sort((a, b) => a.nick.localeCompare(b.nick));
  const ghosts = S.members.filter(m => m.status === 'ghost').sort((a, b) => a.nick.localeCompare(b.nick));
  const isAdmin = S.adminId === me.id;
  const [edit, setEdit] = useState(null);
  const [kicking, setKicking] = useState(null);
  const isMod = (S.settings.mods || []).some(n => n.toLowerCase() === me.nick.toLowerCase());
  const modList = (S.settings.mods || []).map(n => n.toLowerCase());
  const canKick = m => m.id !== me.id && (m.status === 'pending' || isMod || (isAdmin && !modList.includes(m.nick.toLowerCase())));
  const kick = run(async m => { const r = await api.rpc('kick_member', { p_member: m.id }); setKicking(null); play('ko'); toast(r === 'borrado' ? `${m.nick} afuera: apodo borrado` : `${m.nick} afuera: el apodo quedó libre para su dueño`); });
  return html`<${Bar} title="Gente" sub=${act.length + ' en el grupo'} S=${S} />
    <div class="body">
      ${pend.length > 0 && html`<h3 class="sec">Para aprobar</h3>${pend.map(m => html`<div class="card vote"><div class="vh"><span class="who2"><${Av} m=${m} /> <b>${m.nick}</b></span></div>
        <p class="hint">${m.self_made ? 'Apodo nuevo.' : 'Reclama un apodo de la lista: fijate que sea él antes de aprobar.'}</p>
        <div class="seg3"><button onClick=${run(async () => { if (!confirm(`¿Seguro que ${m.nick} es quien dice ser? Si no lo conocés, preguntá en el grupo antes de aprobar.`)) return; await api.update('members', { id: m.id }, { status: 'active' }); toast(m.nick + ' aprobado'); })}>Aprobar</button><button onClick=${() => kick(m)}>Rechazar</button></div></div>`)}`}
      <${Anuncios} S=${S} boss=${isAdmin || isMod} />
      <h3 class="sec">Miembros</h3>
      <div class="stand">${act.map(m => html`<div class="st"><${Av} m=${m} /><span class="nm">${m.nick}</span><span class="mute">${m.id === S.adminId ? '♛' : ''}${(S.settings.mods || []).includes(m.nick) ? ' MOD' : ''}</span>
        ${canKick(m) && html`<button class="link kick" onClick=${() => setKicking(kicking === m.id ? null : m.id)}>Echar</button>`}</div>
        ${kicking === m.id && html`<div class="card kickc"><p>¿Echar a <b>${m.nick}</b>? Se borra su usuario y el apodo queda libre, con su cubero, para que lo reclame el verdadero dueño con su PIN.</p>
          <div class="row2"><button class="btn" onClick=${() => kick(m)}>Sí, echarlo</button><button class="btn ghost" onClick=${() => setKicking(null)}>No</button></div></div>`}`)}</div>
      <${Cumples} S=${S} boss=${isAdmin || isMod} />
      ${ghosts.length > 0 && html`<h3 class="sec">Todavía sin entrar</h3><p class="hint">Tocá uno para armarle el cubero.</p>
        <div class="ghosts">${ghosts.map(g => html`<button class=${'gh ' + (edit === g.id ? 'on' : '')} onClick=${() => setEdit(edit === g.id ? null : g.id)}><${Av} m=${g} /><span>${g.nick}</span></button>`)}</div>
        ${ghosts.some(g => g.id === edit) && html`<${AvatarEditor} m=${S.mem.get(edit)} onClose=${() => setEdit(null)} />`}`}
      <p class="hint">Para sumar a alguien, mandale el link de la app. Cualquiera lo aprueba acá.</p>
    </div>`;
}

// ---------- AJUSTES ----------
function AjustesTab({ S, mode, setMode }) {
  const me = S.me;
  const [alias, setAlias] = useState(me.pay_alias || ''), [aliasEd, setAliasEd] = useState(!me.pay_alias);
  const [snd, setSnd] = useState(sound.on);
  const [edit, setEdit] = useState(false);
  const isAdmin = S.adminId === me.id;
  const boss = isAdmin || isModOf(S), delGrupo = S.settings.theme || 'arcade', tema = temaPropio(S) || delGrupo;
  const temas = [['arcade', 'Arcade'], ...Object.entries(LISTOS).map(([k, t]) => [k, t.nombre]), ...(S.settings.tema_ia && delGrupo === 'ia' ? [['ia', '🎨 ' + (S.settings.tema_ia.nombre || 'Tema del grupo')]] : [])], nombreTema = temas.find(([k]) => k === tema)?.[1];
  return html`<${Bar} title="Ajustes" sub=${me.nick} />
    <div class="body">
      <${QueAjustar} S=${S} />
      <h3 class="sec">Mi cubero</h3>
      <div class="card form">
        <div class="who2"><${Av} m=${me} cls="av56" /><b>${me.nick}</b>${isAdmin && html` <span class="crown">♛ Admin</span>`}</div>
        ${edit ? html`<${AvatarEditor} m=${me} onClose=${() => setEdit(false)} />` : html`<button class="btn ghost" onClick=${() => setEdit(true)}>Cambiar avatar</button>`}
      </div>
      ${S.cumples && html`<h3 class="sec">Mi cumpleaños</h3><div class="card form"><${CargarCumple} S=${S} id=${me.id} /></div>`}
      <h3 class="sec">Para los gastos</h3>
      <div class="card form">
        <label class="lbl" for=${aliasEd ? 'al' : undefined}>Mi alias o CBU</label>
        ${aliasEd ? html`<form class="row2" onSubmit=${run(async () => { const v = alias.trim(); if (!v) throw new Error('Poné tu alias o CBU'); await api.update('members', { id: me.id }, { pay_alias: v }); setAlias(v); setAliasEd(false); toast('Alias guardado'); })}>
            <input id="al" value=${alias} placeholder="ej: taladro.mp" autocomplete="off" onInput=${e => setAlias(e.target.value)} /><button class="btn" type="submit">Guardar</button></form>
            ${me.pay_alias && html`<button class="link small" onClick=${() => { setAlias(me.pay_alias); setAliasEd(false); }}>Cancelar</button>`}`
          : html`<div class="aliasok"><span><small>✓ Guardado</small><b>${me.pay_alias}</b></span><button class="btn ghost small" onClick=${() => setAliasEd(true)}>Cambiar</button></div>`}
      </div>
      <${Instalar} />
      <h3 class="sec">Avisos en el celu</h3>
      <${Avisos} S=${S} />
      <h3 class="sec">Pantalla y sonido</h3>
      <div class="card form">
        <div class="seg2">${[['dark', 'Oscuro'], ['light', 'Claro']].map(([k, l]) => html`<button aria-pressed=${mode === k} onClick=${() => setMode(k)}><b>${l}</b></button>`)}</div>
        <div class="seg2">${[[true, '♪ Sonido'], [false, 'Mudo']].map(([k, l]) => html`<button aria-pressed=${snd === k} onClick=${() => { sound.on = k; setSnd(k); if (k) play('coin'); }}><b>${l}</b></button>`)}</div>
        <p class="lbl">Tema en este celu</p>
        <div class="seg3 temas">${temas.map(([k, l]) => html`<button aria-pressed=${tema === k} onClick=${() => elegirTema(S, k)}><b>${l}</b>${k === delGrupo && html`<small>el del grupo</small>`}</button>`)}</div>
        ${boss && tema !== delGrupo && html`<button class="btn" onClick=${run(async () => { await temaDeTodos(tema); toast(nombreTema + ' puesto para todos'); })}>Poner ${nombreTema} para todos</button>`}
        ${tema === 'arcade' && html`<${Fondos} S=${S} puede=${boss} />`}
      </div>
      <button class="link" onClick=${() => { pref.set('cubo-tour', ''); dispatchEvent(new Event('cubo-tour')); }}>Ver el recorrido de la app otra vez</button>
      <button class="btn ghost" onClick=${logout}>Salir</button>
      <p class="hint vers">Versión ${VERSION}</p>
    </div>`;
}

// Con un cubo en marcha, Ajustes tiene dos partes: lo de cada uno y lo del cubo.
const QueAjustar = ({ S, cubo }) => S.cubo && html`<div class="seg2">${[['', 'La app'], ['/cubo/' + S.cubo.id, S.enPie.length > 1 ? nombreCubo(S, S.cubo) : 'Este cubo']].map(([k, l]) => html`<button aria-pressed=${!!k === !!cubo} onClick=${() => location.replace('#ajustes' + k)}><b>${l}</b></button>`)}</div>`;

function AjustesCubo({ S, c }) {
  const boss = bossOf(S, c), venue = S.venues.find(v => v.id === c.venue_id), ronda = c.clock_mode === 'round';
  const poner = run(async patch => { await api.update('cubos', { id: c.id }, patch); });
  const yVolver = (f, queda = true) => run(async () => { await f(); location.hash = queda ? rutaCubo(S, c.id) : 'cubo'; }); // lo que sigue se ve en el cubo: votar, elegir la sede, armar otro
  const soltarDia = yVolver(async () => { await guardarDia(c, S.cubo_dates.filter(d => d.cubo_id === c.id), S.players); await api.update('cubos', { id: c.id }, { status: 'open', day: null }); });
  const soltarSede = yVolver(() => api.update('cubos', { id: c.id }, { status: 'open', venue_id: null }));
  const deshacer = yVolver(async () => { await api.rpc('reset_cubo', { p_cubo: c.id }); await reloadAll(); toast('Arranque deshecho'); });
  const borrar = yVolver(async () => { await api.rpc('delete_cubo', { p_cubo: c.id }); await reloadAll(); toast('Cubo de prueba borrado'); }, false);
  const cancelar = yVolver(() => api.update('cubos', { id: c.id }, { status: 'cancelled' }), false);
  const quitar = yVolver(async () => { await api.remove('cubos', { id: c.id }); toast(`Se quitó la propuesta del ${fmtDay(c.day)}`); }, false);
  return html`<${Bar} title="Ajustes" sub=${['Cubo', c.day && fmtDay(c.day)].filter(Boolean).join(' ')} />
    <div class="body">
      <${QueAjustar} S=${S} cubo />
      ${c.status !== 'open' && html`<h3 class="sec">Cuándo y dónde</h3>
      <div class="card form">
        <label class="tinline"><span class="lbl">Arranca</span><${Fh} t="time" aria-label="Hora de inicio" value=${c.start_time || ''} onChange=${e => poner({ start_time: e.target.value || null })} /></label>
        ${venue && html`<p class="sede">📍 ${venue.name}${venue.address && html` · <${Mapa} v=${venue}>${venue.address}<//>`}</p>`}
        ${boss && c.status === 'confirmed' && !c.cucampo_id && html`<${Confirm2} label="Cambiar el día" onYes=${soltarDia} /><${Confirm2} label="Cambiar la sede" onYes=${soltarSede} />`}
      </div>`}
      <h3 class="sec">La partida</h3>
      <div class="card form">
        <label class="lbl" for="co2">Colección</label><${Desplegable} id="co2" label="Colección" value=${c.collection} onChange=${v => poner({ collection: v })} options=${COLLECTIONS.map(x => ({ v: x, l: x }))} />
        <p class="lbl">Reloj</p>
        <div class="seg2">${[['round', 'Ronda'], ['chess', 'Ajedrez']].map(([k, l]) => html`<button type="button" aria-pressed=${c.clock_mode === k} onClick=${() => poner({ clock_mode: k, clock_minutes: k === 'round' ? 40 : 20 })}><b>${l}</b></button>`)}</div>
        <label class="lbl" for="mi2">${ronda ? 'Minutos por ronda' : 'Minutos por jugador'}</label><input id="mi2" type="number" min="5" max="120" value=${c.clock_minutes} onChange=${e => poner({ clock_minutes: +e.target.value })} />
        <label class="lbl" for="pz2">Premio en juego</label><input id="pz2" value=${c.prize || ''} onChange=${e => poner({ prize: e.target.value || null })} />
        ${S.cumples && html`<${Honor} S=${S} value=${honorDe(S, c)} onChange=${honor => poner({ honor })} dias=${c.day ? [c.day] : []} todos />`}
      </div>
      ${boss && c.status === 'playing' && html`<h3 class="sec">Volver a empezar</h3>
      <div class="card form"><p class="hint">Borra los drafts y las partidas de este cubo y lo vuelve a ${c.is_test ? 'armado' : 'confirmado'}. Anotados, asado, gastos y fotos quedan. Los READY se borran: para arrancar de nuevo, todos lo tocan otra vez.</p><${Confirm2} label="Deshacer el arranque" onYes=${deshacer} /></div>`}
      ${c.cucampo_id ? '' : boss ? c.status === 'propuesto' ? html`<${Confirm2} label="Quitar la propuesta" onYes=${quitar} />` : c.is_test ? html`<${Confirm2} label="Borrar cubo de prueba (con todo lo que tenga)" onYes=${borrar} />` : html`<${Confirm2} label="Cancelar cubo" onYes=${cancelar} />`
        : html`<p class="hint">${c.status === 'propuesto' ? 'Quitar la propuesta la puede' : 'Cambiar el día o la sede, cancelar o borrar el cubo lo puede'} hacer ${S.name(c.created_by) || 'quien lo armó'}, el Admin o un moderador.</p>`}
    </div>`;
}

const AjustesRuta = p => p.arg === 'tema' ? html`<${TemaIA} S=${p.S} />` : p.arg === 'cubo' && p.S.cubo ? html`<${AjustesCubo} S=${p.S} c=${p.S.cubo} />` : html`<${AjustesTab} ...${p} />`;
const probarTema = f => { try { if (f) localStorage.setItem('cubo-tema-prueba', JSON.stringify(TE.paraGuardar(f))); else localStorage.removeItem('cubo-tema-prueba'); } catch {} dispatchEvent(new Event('cubo-tema')); };

// ---------- Crear tema con tu IA ----------
// 1) Se copia un pedido para la IA de cada uno. 2) Se pega la ficha que devuelve. 3) Se prueba en este aparato.
// 4) El Admin o un mod la pone para todo el grupo (settings: tema_ia = ficha, theme = 'ia').
function TemaIA({ S }) {
  const jefe = S.adminId === S.me.id || isModOf(S);
  const [idea, setIdea] = useState(() => pref.get('cubo-tema-idea', ''));
  const [txt, setTxtS] = useState(() => pref.get('cubo-tema-borrador', '') || (S.settings.tema_ia ? JSON.stringify(S.settings.tema_ia, null, 1) : ''));
  const setTxt = v => { setTxtS(v); pref.set('cubo-tema-borrador', v); };
  const [subiendo, setSubiendo] = useState(null);
  const r = useMemo(() => txt.trim() ? TE.validar(txt) : null, [txt]);
  const f = r?.ficha;
  const copiar = async t => { try { await navigator.clipboard.writeText(t); return true; } catch { return false; } };
  const pedir = run(async () => {
    pref.set('cubo-tema-idea', idea);
    if (!idea.trim()) { document.getElementById('tidea')?.focus(); throw new Error('Escribí primero qué tema querés'); }
    const { pedido } = await import('./temas-pedido.js'), p = pedido(idea);
    if (await copiar(p)) toast('Pedido copiado: pegalo en tu IA');
    else if (navigator.share) await navigator.share({ text: p });
    else throw new Error('No pude copiar: probá desde otro navegador');
  });
  const devolver = run(async () => { const t = 'La app del Cubo marcó esto en la ficha. Corregilo y devolvé la ficha entera:\n' + [...r.errores, ...r.avisos].map(x => '- ' + x).join('\n'); if (await copiar(t)) toast('Copiado: pegáselo a tu IA'); });
  const editar = g => setTxt(JSON.stringify(TE.paraGuardar(g), null, 1));
  const subir = k => run(async e => {
    const file = e.target.files?.[0]; e.target.value = ''; if (!file) return;
    if (!file.type.startsWith('image/')) throw new Error('Tiene que ser una imagen');
    setSubiendo(k);
    try { const url = await api.uploadPhoto('fondos', await shrink(file, 1600)); const g = TE.paraGuardar(f); g.imagenes = { ...g.imagenes, [k]: url }; editar(g); toast('Imagen subida'); }
    finally { setSubiendo(null); }
  });
  const usar = run(async () => {
    if (f.pendientes.length) throw new Error('Faltan subir imágenes: ' + f.pendientes.join(', '));
    await api.upsert('settings', { key: 'tema_ia', value: TE.paraGuardar(f) });
    await temaDeTodos('ia');
    probarTema(null); toast('Tema puesto para todo el grupo');
  });
  const imgs = f ? [...Object.keys(f.imagenes), ...f.pendientes] : [];
  return html`<${Bar} title="Tema con tu IA" sub="Armalo con Claude, Gemini o la que uses" />
    <div class="body temaia">
      <a class="link" href="#ajustes">‹ Volver a Ajustes</a>
      <h3 class="sec">1 · Pedíselo a tu IA</h3>
      <div class="card form">
        <label class="lbl" for="tidea">¿Cómo querés que sea?</label>
        <textarea id="tidea" rows="3" placeholder="ej: StarCraft, una raza por pestaña; o: Mundial 86, con los colores de la selección" value=${idea} onInput=${e => setIdea(e.target.value)} />
        <button class="btn" onClick=${pedir}>Copiar el pedido</button>
        <p class="hint">Pegalo en tu IA. Te va a devolver una ficha (un bloque de texto que empieza con { ). Copiala entera.</p>
      </div>
      <h3 class="sec">2 · Pegá la ficha</h3>
      <div class="card form">
        <textarea id="tficha" rows="7" class="mono" aria-label="Ficha del tema" placeholder='{ "formato": 1, "nombre": … }' value=${txt} onInput=${e => setTxt(e.target.value)} />
        ${r && html`<div class="temaest">
          ${r.errores.length ? html`<p class="bad">✗ ${r.errores.length === 1 ? 'Hay un problema' : `Hay ${r.errores.length} problemas`}:</p><ul>${r.errores.map(x => html`<li>${x}</li>`)}</ul>`
            : html`<p class="ok">✓ Ficha "${f.nombre}" lista</p>`}
          ${r.avisos.length > 0 && html`<ul class="avisos">${r.avisos.map(x => html`<li>${x}</li>`)}</ul>`}
          <div class="row2">
            ${f?.problemas.length > 0 && html`<button class="btn ghost small" onClick=${() => editar(TE.corregir(f))}>Arreglar contraste</button>`}
            ${(r.errores.length > 0 || r.avisos.length > 0) && html`<button class="btn ghost small" onClick=${devolver}>Copiar avisos para tu IA</button>`}
          </div>
        </div>`}
      </div>
      ${f && imgs.length > 0 && html`<h3 class="sec">Imágenes</h3>
        <div class="card form temaimgs">${imgs.map(k => html`<div class="timg">
          ${f.imagenes[k] ? html`<img src=${f.imagenes[k]} alt="" />` : html`<span class="falta">?</span>`}
          <b>${k}</b>
          <label class="btn ghost small" for=${'ti-' + k}>${subiendo === k ? '…' : f.imagenes[k] ? 'Cambiar' : 'Subir'}</label>
          <input id=${'ti-' + k} type="file" accept="image/*" hidden disabled=${!!subiendo} onChange=${subir(k)} /></div>`)}</div>`}
      ${f && html`<h3 class="sec">3 · Probalo</h3>
        <div class="card form">
          <button class="btn" onClick=${() => { probarTema(f); toast('Probando en este aparato: recorré las pestañas'); location.hash = 'cubo'; }}>Probar en este aparato</button>
          <p class="hint">Solo lo ves vos. Recorré las pestañas; abajo queda una franja para volver acá o quitarlo. Si algo queda roto, abrí la app con ?sintema al final del link.</p>
          ${jefe ? html`<${Confirm2} label="Usar para todo el grupo" onYes=${usar} />` : html`<p class="hint">Para ponerlo para todo el grupo, pasale la ficha al Admin o a un mod.</p>`}
        </div>`}
      ${jefe && S.settings.theme === 'ia' && html`<button class="link" onClick=${run(async () => { await temaDeTodos('arcade'); toast('Volvió Arcade para el grupo'); })}>Volver el grupo a Arcade</button>`}
    </div>`;
}

// Fondo de la barra de arriba (tema Arcade): la ciudad o una imagen que suba el Admin o un mod.
// settings 'banner' = { list: [urls], cur: url | null }. null es la ciudad.
// Una imagen de fondo en SVG necesita xmlns; por si el celu tiene un ui.js viejo en caché.
const conNs = x => x.includes('xmlns=') ? x : x.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
const fondos = S => ({ list: [], cur: null, ...(S?.settings?.banner || {}) });
const fondoDe = S => { const f = fondos(S); return f.cur && f.list.includes(f.cur) ? f.cur : null; };
function Fondos({ S, puede }) {
  const f = fondos(S), cur = fondoDe(S), [busy, setBusy] = useState(false);
  const guardar = v => api.upsert('settings', { key: 'banner', value: v });
  const subir = run(async e => {
    const file = e.target.files?.[0]; e.target.value = ''; if (!file) return;
    if (!file.type.startsWith('image/')) throw new Error('Tiene que ser una imagen');
    setBusy(true);
    try { const url = await api.uploadPhoto('fondos', await shrink(file, 1600)); await guardar({ list: [...f.list, url], cur: url }); toast('Fondo puesto'); }
    finally { setBusy(false); }
  });
  const sacar = run(async u => {
    if (!confirm('¿Borrar esta imagen? Se saca de la lista y se borra del almacenamiento.')) return;
    await guardar({ list: f.list.filter(x => x !== u), cur: cur === u ? null : cur });
    toast(await api.removePhoto(u).catch(() => false) ? 'Imagen borrada' : 'Sacada de la lista');
  });
  return html`<p class="lbl">Fondo de arriba ${puede ? '' : '(lo eligen el Admin y los mods)'}</p>
    <div class="fondos">
      <button class=${'fo' + (!cur ? ' on' : '')} disabled=${!puede} aria-pressed=${!cur} aria-label="Ciudad" onClick=${run(() => guardar({ ...f, cur: null }))}><span class="sky" dangerouslySetInnerHTML=${{ __html: temaIA ? skySvg(false) : '' }} /><small>Ciudad</small></button>
      ${f.list.map((u, i) => html`<span class=${'fo' + (cur === u ? ' on' : '')}><button disabled=${!puede} aria-pressed=${cur === u} aria-label=${'Fondo ' + (i + 1)} onClick=${run(() => guardar({ ...f, cur: u }))}><img src=${u} alt="" /></button>${puede && html`<button class="fx" aria-label="Borrar imagen" onClick=${() => sacar(u)}>✕</button>`}</span>`)}
      ${puede && html`<label class="fo fadd" for="fup">${busy ? '…' : '+ Imagen'}</label><input id="fup" type="file" accept="image/*" hidden disabled=${busy} onChange=${subir} />`}
    </div>`;
}

// Fecha y hora siempre a la argentina (26/12/2026, 16:00), aunque el celu esté en inglés:
// se muestra el texto formateado y el selector nativo queda invisible encima, al tocar se abre.
const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const fmtFh = (t, v) => { if (!v) return t === 'date' ? 'dd/mm/aaaa' : '--:--';
  if (t === 'time') return v.slice(0, 5);
  const [y, m, d] = v.split('-'); return `${DIAS[new Date(+y, m - 1, +d).getDay()]} ${d}/${m}/${y}`; };
function Fh({ t, value, corto, ...p }) {
  return html`<span class=${'fh' + (value ? '' : ' vacio')}><span class="fhv" aria-hidden="true">${corto ? fmtDay(value) || 'dd/mm' : fmtFh(t, value)}</span><span class="fhi" aria-hidden="true">${t === 'date' ? '📅' : '🕓'}</span>
    <input type=${t} value=${value} ...${p} onClick=${e => { try { e.currentTarget.showPicker?.(); } catch {} }} /></span>`;
}

// Si la carga tarda demasiado (red trabada o app instalada colgada), ofrece reintentar de cero.
function Lento() {
  const [v, setV] = useState(false);
  useEffect(() => { const t = setTimeout(() => setV(true), 12000); return () => clearTimeout(t); }, []);
  const reintentar = async () => {
    // Sin señal no se borra nada: lo guardado es lo único que hay para abrir la app (HEAD no pasa por el service worker).
    const red = await Promise.race([fetch('manifest.webmanifest', { method: 'HEAD', cache: 'no-store' }).then(r => r.ok, () => false), new Promise(r => setTimeout(r, 4000, false))]);
    if (!red) { location.reload(); return; }
    try { if (window.caches) for (const k of await caches.keys()) await caches.delete(k); } catch {}
    try { for (const r of await navigator.serviceWorker?.getRegistrations?.() || []) await r.unregister(); } catch {}
    location.reload();
  };
  return v && html`<p class="hint">Está tardando mucho.</p><button class="btn" onClick=${reintentar}>Reintentar</button>`;
}

// ---------- avisos en el celu (Web Push) ----------
const AV_KINDS = [['anuncio', 'Anuncios del Admin y los mods'], ['cubo', 'Hay cubo propuesto'], ['confirmado', 'Cubo confirmado'], ['recordatorio', 'El día del cubo, a la mañana'], ['pairing', 'Tu partida (pairings)'],
  ['ganador', 'Ganador del cubo'], ['plata', 'Plata: pagos y cuentas'], ['libre', 'Te invitan a una partida libre'], ['daditos', 'Te invitan a Daditos'],
  ['copa', 'Nombre de la Copa'], ['cumple', 'Cumpleaños'], ['aprobar', 'Alguien espera aprobación']];
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const b64u = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); return Uint8Array.from(atob(s + '='.repeat((4 - s.length % 4) % 4)), c => c.charCodeAt(0)); };
const HORAS = Array.from({ length: 24 }, (_, h) => h);

// Instalar la app: en Android/Chrome usa el aviso de instalación del navegador; en iPhone muestra la guía.
function useInstall() {
  const [, bump] = useState(0);
  useEffect(() => { const f = () => bump(x => x + 1); addEventListener('cubo-instalable', f); return () => removeEventListener('cubo-instalable', f); }, []);
  if (standalone()) return null;
  if (window.__bip) return { kind: 'prompt', go: async () => { const e = window.__bip; e.prompt(); const r = await e.userChoice.catch(() => null); if (r?.outcome === 'accepted') { window.__bip = null; toast('¡Listo! Abrila desde el ícono'); } } };
  if (isIOS()) return { kind: 'ios' };
  return null;
}
const IosSteps = () => html`<ol class="iossteps"><li>Tocá <b>Compartir</b> <span class="ico">⬆</span> abajo en Safari.</li><li>Elegí <b>"Agregar a inicio"</b> y después <b>Agregar</b>.</li><li>Abrí la app desde el ícono nuevo.</li></ol>`;
function Instalar({ home }) {
  const ins = useInstall(), [open, setOpen] = useState(false), [hid, setHid] = useState(pref.get('cubo-noinstall', '') === '1');
  if (!ins || (home && (hid || ins.kind === 'ios'))) return null; // en iPhone ya lo pide el cartel de avisos
  const btn = ins.kind === 'prompt' ? html`<button class="btn" onClick=${run(ins.go)}>📲 Instalar la app</button>` : html`<button class="btn" onClick=${() => setOpen(!open)}>📲 Instalar la app</button>`;
  return html`<div class=${'card install' + (home ? ' home' : '')}>
    ${home && html`<button class="del" aria-label="No mostrar más" onClick=${() => { pref.set('cubo-noinstall', '1'); setHid(true); }}>✕</button>`}
    <p><b>Tenela como app en el celu:</b> ícono propio, pantalla completa y avisos.</p>
    ${btn}${open && html`<${IosSteps} />`}
  </div>`;
}

// Activa los avisos en este celu y devuelve el endpoint (lo usan Ajustes y el cartel).
const avisosPosibles = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
async function activarAvisos() {
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error(perm === 'denied' ? 'Los avisos están bloqueados: habilitalos para esta app en los ajustes del celu' : 'Sin permiso no se pueden mandar avisos');
  const reg = await navigator.serviceWorker.ready;
  const { data, error } = await sb.functions.invoke('avisos', { method: 'GET' });
  if (error || !data?.publicKey) throw new Error('Sin conexión: probá de nuevo');
  const old = await reg.pushManager.getSubscription(); if (old) { await api.rpc('push_unsub', { p_endpoint: old.endpoint }).catch(() => {}); await old.unsubscribe().catch(() => {}); }
  const x = (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(data.publicKey) })).toJSON();
  pref.set(SIN_AVISOS, '');
  await api.rpc('push_sub', { p_endpoint: x.endpoint, p_p256dh: x.keys.p256dh, p_auth: x.keys.auth, p_ua: navigator.userAgent });
  return x.endpoint;
}

// Al abrir la app o volver a ella, los avisos ya están vistos: se van el globito del ícono y los que quedaron en el celu.
async function avisosVistos() {
  if (document.visibilityState !== 'visible') return;
  try { await navigator.clearAppBadge?.(); } catch {}
  try { for (const n of await (await navigator.serviceWorker?.getRegistration())?.getNotifications?.() || []) n.close(); } catch {}
}
document.addEventListener('visibilitychange', avisosVistos); avisosVistos();

// Los avisos vienen activados para todos: lo único que falta es el permiso, y ese lo da cada uno en su celu.
// Si ya lo dio, se prenden solos; si no, el cartel vuelve cada vez que abre la app. Quien no los quiere los apaga en Ajustes.
const SIN_AVISOS = 'cubo-avisos-apagados';
const suscripcion = () => navigator.serviceWorker.getRegistration().then(r => r ? r.pushManager.getSubscription() : null).then(x => x?.endpoint || null);
let cerrado = false; // la ✕ lo calla hasta la próxima vez que se abra la app
function PideAvisos() {
  const ios = isIOS() && !standalone();
  const [falta, setFalta] = useState(ios), [pasos, setPasos] = useState(false), [, redibujar] = useState(0);
  const apagados = pref.get(SIN_AVISOS, '') === '1';
  useEffect(() => {
    if (apagados || ios || !avisosPosibles() || Notification.permission === 'denied') return;
    suscripcion().then(async ep => {
      if (ep) return;
      if (Notification.permission === 'granted') await activarAvisos(); else setFalta(true);
    }).catch(() => {});
  }, []);
  if (!falta || apagados || cerrado) return null;
  const cerrar = () => { cerrado = true; redibujar(1); play('tick'); };
  const activar = run(async () => { try { await activarAvisos(); } finally { if (Notification.permission !== 'default') setFalta(false); } toast('Avisos activados en este celu'); play('coin'); });
  return html`<div class="pideav" role="region" aria-label="Avisos">
    <span class="pideav-i" aria-hidden="true">🔔</span>
    <p>${ios ? html`<b>Te faltan los avisos.</b> En iPhone hay que agregar la app a la pantalla de inicio.` : html`<b>Te faltan los avisos.</b> Tocá Activar y, cuando el celu pregunte, elegí <b>Permitir</b>.`}</p>
    <button class="del" aria-label="Cerrar" onClick=${cerrar}>✕</button>
    ${pasos ? html`<div class="pideav-p"><${IosSteps} /></div>` : html`<div class="pideav-b"><button class="btn small" onClick=${ios ? () => setPasos(true) : activar}>${ios ? 'Cómo se hace' : 'Activar'}</button></div>`}
  </div>`;
}

// ---------- anuncios del Admin y los mods ----------
// Lo visto se guarda en el celu. No se muestran los de hace más de 3 días ni los propios.
let pasado = null;
const VISTO = 'cubo-anuncio-visto', DIAS3 = 3 * 864e5;
const anunciosNuevos = S => { const desde = Math.max(+pref.get(VISTO, 0) || 0, Date.now() - DIAS3);
  return (S.anuncios || []).filter(a => a.member_id !== S.me.id && Date.parse(a.created_at) > desde).sort((a, b) => a.created_at.localeCompare(b.created_at)); };
const conLinks = t => t.split(/(https?:\/\/[^\s<>"]+)/).map((x, i) => i % 2 ? html`<a href=${x} target="_blank" rel="noopener noreferrer">${x.replace(/^https?:\/\/(www\.)?/, '').slice(0, 40)}</a>` : x);
// Lo que va abajo de todo: el anuncio sin ver y, si no hay, el pedido de activar los avisos.
// En plena partida el anuncio pasa como un cartelito y queda esperando para cuando se sale.
function Cartel({ S, jugando, pide }) {
  const [, redibujar] = useState(0), lista = anunciosNuevos(S), a = lista[0], n = lista.length, quien = a && S.name(a.member_id);
  useEffect(() => { if (!a) return; if (!jugando) play('coin'); else if (pasado !== a.id) { pasado = a.id; toast(`📣 ${quien}: ${a.texto.length > 90 ? a.texto.slice(0, 90) + '…' : a.texto}`); } }, [a?.id, jugando]);
  if (!a) return pide ? html`<${PideAvisos} />` : null;
  if (jugando) return null;
  const listo = () => { pref.set(VISTO, Date.parse(a.created_at)); play('tick'); redibujar(x => x + 1); };
  return html`<div class="pideav anuncio" role="region" aria-label="Anuncio">
    <${Av} m=${S.mem.get(a.member_id)} />
    <div class="anuncio-t"><p class="anuncio-q"><b>${quien}</b> <small>${horaDe(a.created_at).replace(/^las /, 'hoy ')}</small></p><p>${conLinks(a.texto)}</p></div>
    <div class="pideav-b">${n > 1 && html`<small>1 de ${n}</small>`}<button class="btn small" onClick=${listo}>${n > 1 ? 'Siguiente' : 'Entendido'}</button></div>
  </div>`;
}
function Anuncios({ S, boss }) {
  const [t, setT] = useState(''), [va, setVa] = useState(false), lista = [...(S.anuncios || [])].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 3);
  const mandar = run(async () => { const texto = t.trim(); if (!texto) throw new Error('Escribí el anuncio'); setVa(true); try { await api.insert('anuncios', { texto }); setT(''); toast('Mandado a todos'); play('coin'); } finally { setVa(false); } });
  const borrar = run(async a => { if (!confirm('¿Borrar este anuncio para todos?')) return; await api.remove('anuncios', { id: a.id }); toast('Anuncio borrado'); });
  if (!S.anuncios || (!boss && !lista.length)) return null;
  return html`<h3 class="sec">Anuncios</h3>
    ${boss && html`<form class="card form" onSubmit=${mandar}>
      <textarea rows="3" maxlength="280" aria-label="Anuncio para todos" placeholder="ej: Mañana arrancamos 13 en punto" value=${t} onInput=${e => setT(e.target.value)} />
      <button class="btn" type="submit" disabled=${va || !t.trim()}>Mandar a todos</button>
      <p class="hint">Le llega al celu a quien tiene los avisos activados. Los demás lo ven al abrir la app.</p></form>`}
    ${lista.map(a => html`<div class="card anun" key=${a.id}><${Av} m=${S.mem.get(a.member_id)} /><div class="anuncio-t"><p class="anuncio-q"><b>${S.name(a.member_id)}</b> <small>${horaDe(a.created_at).replace(/^las /, 'hoy ')}</small></p><p>${conLinks(a.texto)}</p></div>
      ${boss && html`<button class="del" aria-label="Borrar anuncio" onClick=${() => borrar(a)}>✕</button>`}</div>`)}`;
}

// Recorrido de bienvenida: la primera vez en este celu (y desde Ajustes cuando quieras).
const TOUR = [
  { k: 'cal', t: 'iasejuega', d: ['Acá se arma el próximo cubo: votás la fecha, proponés sede y te anotás.', 'También van el asado, los gastos (quién pagó y quién debe) y las fotos del día.'] },
  { k: 'sword', t: 'Partida', d: ['El día del cubo se sortean las rondas y ves contra quién jugás.', 'En la partida llevás la vida en vivo, aunque se corte la señal. Al final, uno de los dos carga el resultado.', 'Sin cubo en juego: partidas libres y Daditos.'] },
  { k: 'cube', t: 'Cubo', d: ['Las cartas de cada cubo. Tocá una para ver su ficha: texto oficial, dorso, fichas relacionadas, mazmorra y rulings.', 'El buscador encuentra por mecánica (iniciativa, monarca, tesoro…). En "Mi mazo" armás el tuyo.'] },
  { k: 'cup', t: 'Arriba de todo', d: ['🏆 La Copa del año, el histórico y la liga.', '👥 La gente del grupo y los anuncios.', '⚙️ Ajustes: tu avatar, el tema, el sonido y los avisos.'] },
];
function Tour({ onClose }) {
  const [i, setI] = useState(0), p = TOUR[i], ultimo = i === TOUR.length - 1;
  const cerrar = () => { pref.set('cubo-tour', 'visto'); onClose(); play('coin'); };
  useEffect(() => {
    const tecla = e => { if (e.key === 'Escape') cerrar(); else if (e.key === 'ArrowRight' && !ultimo) setI(i + 1); else if (e.key === 'ArrowLeft' && i) setI(i - 1); };
    document.addEventListener('keydown', tecla); return () => document.removeEventListener('keydown', tecla);
  });
  return html`<div class="tour" role="dialog" aria-modal="true" aria-label="Recorrido de la app">
    <div class="tour-c card">
      <div class="tour-ic"><${Icon} k=${p.k} /></div>
      <h3>${p.t}</h3>
      ${p.d.map(x => html`<p>${x}</p>`)}
      <div class="tour-dots" aria-hidden="true">${TOUR.map((_, j) => html`<i class=${j === i ? 'on' : ''}></i>`)}</div>
      <div class="tour-b">
        ${i > 0 ? html`<button class="link small" onClick=${() => { setI(i - 1); play('tick'); }}>Atrás</button>` : html`<button class="link small" onClick=${cerrar}>Saltear</button>`}
        <button class="btn small" onClick=${() => { if (ultimo) cerrar(); else { setI(i + 1); play('up'); } }}>${ultimo ? '¡A jugar!' : 'Siguiente'}</button>
      </div>
    </div></div>`;
}

function Avisos({ S }) {
  const me = S.me.id;
  const prefs = (S.aviso_prefs || []).find(p => p.member_id === me) || { off: [], quiet_from: 0, quiet_to: 9 };
  const can = avisosPosibles();
  const [ep, setEp] = useState(undefined), [mias, setMias] = useState([]), [apagados, setApagados] = useState(pref.get(SIN_AVISOS, '') === '1');
  const noQuiero = () => { pref.set(SIN_AVISOS, '1'); setApagados(true); toast('Listo: en este celu no se piden más'); play('tick'); };
  const count = () => loadTable('push_subs').then(r => setMias(r.filter(x => x.member_id === me).map(x => x.endpoint))).catch(() => {});
  const n = mias.length, otros = mias.filter(x => x !== ep);
  useEffect(() => {
    count();
    if (!can) { setEp(null); return; }
    suscripcion().then(setEp).catch(() => setEp(null));
  }, []);
  const activar = run(async () => { setEp(await activarAvisos()); count(); toast('Avisos activados en este celu'); play('coin'); });
  const apagar = run(async () => {
    const reg = await navigator.serviceWorker.ready, x = await reg.pushManager.getSubscription();
    if (x) { await api.rpc('push_unsub', { p_endpoint: x.endpoint }); await x.unsubscribe().catch(() => {}); }
    pref.set(SIN_AVISOS, '1'); setEp(null); count(); toast('Avisos apagados en este celu');
  });
  // Suscripciones viejas (de antes de reactivar o de otro navegador) que siguen anotadas.
  const soloEste = run(async () => { for (const x of otros) await api.rpc('push_unsub', { p_endpoint: x }); count(); toast('Listo: avisos solo en este celu'); });
  const probar = run(async () => { toast(await api.rpc('avisar_prueba') ? 'Mandado: tiene que llegar en unos segundos' : 'Primero activá los avisos en este celu'); });
  const save = run(async p => { await api.upsert('aviso_prefs', { member_id: me, off: prefs.off, quiet_from: prefs.quiet_from, quiet_to: prefs.quiet_to, ...p }, 'member_id'); });
  const toggle = k => save({ off: prefs.off.includes(k) ? prefs.off.filter(x => x !== k) : [...prefs.off, k] });
  const kinds = AV_KINDS.filter(([k]) => k !== 'aprobar' || S.me.status === 'active');
  return html`<div class="card form avisos">
    ${!can && !isIOS() ? html`<p>Este navegador no puede recibir avisos. Probá con Chrome.</p>`
      : isIOS() && !standalone() ? html`<div class="iosguide"><p><b>En iPhone, primero agregá la app a la pantalla de inicio:</b></p>
          <ol><li>Tocá <b>Compartir</b> <span class="ico">⬆</span> abajo en Safari.</li><li>Elegí <b>"Agregar a inicio"</b> y después <b>Agregar</b>.</li><li>Abrí la app desde el ícono nuevo y tocá <b>Activar</b>.</li></ol>
          <p class="hint">Hace falta iOS 16.4 o más nuevo.</p></div>`
      : ep === undefined ? html`<p class="mute">Revisando…</p>`
      : ep ? html`<div class="aliasok"><span><small>✓ Activados</small><b>En este celu</b></span><button class="btn ghost small" onClick=${probar}>Probar</button></div>
          <button class="link small" onClick=${apagar}>Apagar en este celu</button>`
      : html`<button class="btn" onClick=${activar}>🔔 Activar avisos en este celu</button>
          ${typeof Notification !== 'undefined' && Notification.permission === 'denied' && html`<p class="hint">Están bloqueados: habilitalos en los ajustes del celu para esta app y volvé a tocar.</p>`}`}
    ${!ep && !apagados && (can || isIOS()) && html`<button class="link small" onClick=${noQuiero}>No los quiero en este celu</button>`}
    ${n > 0 && html`<p class="hint">Tenés avisos activados en ${n} ${n === 1 ? 'celu' : 'celus'}${ep && otros.length ? ` (este y ${otros.length} más)` : ''}.</p>`}
    ${ep && otros.length > 0 && html`<button class="link small" onClick=${soloEste}>¿Tenés un solo celu? Dejar solo este</button>`}
    <details class="avdet"><summary><span>Qué te avisa</span><small>${kinds.filter(([k]) => !prefs.off.includes(k)).length} de ${kinds.length} · 🌙 ${prefs.quiet_from === prefs.quiet_to ? 'no' : `${prefs.quiet_from}–${prefs.quiet_to} h`}</small></summary>
    <div class="avk">${kinds.map(([k, l]) => html`<label class="sw"><input type="checkbox" checked=${!prefs.off.includes(k)} onChange=${() => toggle(k)} /><span>${l}</span></label>`)}</div>
    <p class="lbl">Silencio (no llegan avisos; se mandan después)</p>
    <div class="row2 quiet"><label>De <${Desplegable} label="Silencio desde" value=${prefs.quiet_from} onChange=${v => save({ quiet_from: +v })} options=${HORAS.map(h => ({ v: h, l: h + ':00' }))} /></label>
      <label>a <${Desplegable} label="Silencio hasta" value=${prefs.quiet_to} onChange=${v => save({ quiet_to: +v })} options=${HORAS.map(h => ({ v: h, l: h + ':00' }))} /></label></div>
    ${prefs.quiet_from === prefs.quiet_to && html`<p class="hint">Sin horario de silencio.</p>`}</details>
  </div>`;
}

// ---------- overlays: VS y victoria ----------
function Overlays({ S }) {
  const me = S.me.id;
  const seen = k => pref.get('seen-' + k, '') === '1';
  const mark = k => pref.set('seen-' + k, '1');
  const recent = t => Date.now() - Date.parse(t) < 3 * 3600e3;
  const vsM = S.matches.filter(m => m.p2 && (m.p1 === me || m.p2 === me) && m.g1 == null && recent(m.created_at) && !seen('vs-' + m.id)).sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  const winC = S.closed.find(c => c.closed_at && recent(c.closed_at) && !seen('win-' + c.id));
  // El día del cucumple lo ven todos; el del cumpleaños, solo quien cumple. Una vez cada uno.
  const c = S.principal, cu = !S.viejo && c && c.status !== 'open' && c.day === today() && honorDe(S, c).length && !seen('cuc-' + c.id) ? { k: 'cuc-' + c.id, ids: honorDe(S, c), arriba: ['Hoy', c.start_time && c.start_time + ' h', S.venues.find(v => v.id === c.venue_id)?.name].filter(Boolean).join(' · '), dice: '¡Cucumple!', abajo: 'Hoy se juega en su honor' }
    : !S.viejo && cumplenHoy(S).includes(me) && !seen('cum-' + today()) ? { k: 'cum-' + today(), ids: [me], arriba: fmtDay(today()), dice: '¡Feliz cumple!', abajo: 'De parte de todo el cubo' } : null;
  const [, force] = useState(0);
  useEffect(() => { if (winC) play('win'); else if (vsM) play('vs'); else if (cu) play('full'); }, [vsM?.id, winC?.id, cu?.k]);
  const papelitos = () => Array.from({ length: 28 }, (_, i) => html`<i style=${{ left: (i * 37) % 100 + '%', animationDelay: ((i * 13) % 10) / 10 + .6 + 's', background: ['var(--a1)', 'var(--a2)', 'var(--a3)', '#fff'][i % 4] }}></i>`);
  if (winC) {
    const w = S.mem.get(winC.winner_id);
    return html`<div class="overlay wx" onClick=${() => { mark('win-' + winC.id); force(x => x + 1); }}>
      <div class="rays"></div><div class="conf">${papelitos()}</div>
      <p class="wt">${nombreCubo(S, winC)} · ${winC.players} jugadores</p>
      <div class="wav"><span class="wcrown" dangerouslySetInnerHTML=${{ __html: crownSvg }} /><${Av} m=${w} /></div>
      <p class="wname">${w?.nick}</p><p class="wword">${txt('ganador')}</p>
      ${winC.finalist_id && winC.finalist_id !== winC.winner_id && html`<p class="wadmin">Finalista: ${S.mem.get(winC.finalist_id)?.nick}</p>`}
      ${honorDe(S, winC).includes(winC.winner_id) && html`<p class="wadmin">🎂 ¡Ganó su propio cucumple!</p>`}
      ${winC.prize && html`<p class="wadmin">Se lleva: ${winC.prize}</p>`}
      <p class="wadmin">♛ El admin del grupo pasa a ${w?.nick}</p>
      <p class="hint">Tocá para seguir</p></div>`;
  }
  if (vsM) {
    const a = S.mem.get(vsM.p1), b = S.mem.get(vsM.p2), d = S.drafts.find(x => x.id === vsM.draft_id);
    return html`<div class="overlay vsx" onClick=${() => { mark('vs-' + vsM.id); force(x => x + 1); }}>
      <div class="vsbg"></div>
      <p class="vst">${vsM.is_final ? "Final del cubo" : vsM.is_free ? (vsM.label || "Partida libre") : `Draft ${d?.n} · Ronda ${vsM.round}`}</p>
      <div class="vsd l" style=${estiloDe(a)}><div class="vsav"><${Av} m=${a} /></div><p class="vsn">${S.name(a?.id)}</p></div>
      <div class="vsmark"><span>VS</span></div>
      <div class="vsd r" style=${estiloDe(b)}><div class="vsav"><${Av} m=${b} /></div><p class="vsn">${S.name(b?.id)}</p></div>
      <p class="vsf">${txt('pelea')}</p>
      <p class="vsseed">Tocá para seguir</p></div>`;
  }
  if (cu) return html`<div class="overlay wx" onClick=${() => { mark(cu.k); force(x => x + 1); }}>
      <div class="rays"></div><div class="conf">${papelitos()}</div>
      <p class="wt">🎂 ${cu.arriba}</p>
      <div class=${'wavs' + (cu.ids.length > 1 ? ' varios' : '')}>${cu.ids.map(id => html`<div class="wav"><${Av} m=${S.mem.get(id)} /></div>`)}</div>
      <p class="wname">${nicksDe(S, cu.ids)}</p><p class="wword">${cu.dice}</p>
      <p class="wadmin">${cu.abajo}</p>
      <p class="hint">Tocá para seguir</p></div>`;
  return null;
}

// ---------- arranque ----------
function Setup() {
  return html`<div class="app" data-skin="arcade" data-mode="dark"><header class="bar"><div><h2>App del Cubo</h2><small>Falta conectar el servidor</small></div></header>
    <div class="body"><p class="ready">INSERT COIN</p><p>La app está lista pero todavía no tiene los datos del proyecto de Supabase en <code>js/config.js</code>.</p><p><a href="mockups/">Ver los mockups</a></p></div></div>`;
}

// Si una pantalla se rompe al dibujarse, en vez de quedar trabada muestra qué pasó y deja reintentar (index.html).
function Raiz() {
  const [roto] = useErrorBoundary(e => { console.error(e); window.cuboAnotar?.((e?.message || e) + ' ' + String(e?.stack || '').split('\n').slice(0, 3).join(' ')); });
  const caja = useRef(null);
  useEffect(() => { if (roto && caja.current) window.cuboEmergencia?.(caja.current, 'Se rompió esta pantalla.'); }, [roto]);
  return roto ? html`<div ref=${caja} style="height:100%"></div>` : configured ? html`<${App} />` : html`<${Setup} />`;
}
if (!window.cuboSinEstilo) render(html`<${Raiz} />`, document.getElementById('app')); // sin estilo no se entiende nada: queda la pantalla de emergencia
