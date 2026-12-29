// Acceso a Supabase: login con apodo + PIN, carga de datos y tiempo real.
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

export const configured = !!(SUPABASE_URL && SUPABASE_KEY);
export const sb = configured
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, storageKey: 'cubo-auth' } })
  : null;


export async function publicNicks() {
  const { data, error } = await sb.rpc('public_nicks');
  if (error) throw error;
  return data;
}

// Entra con apodo + PIN. El PIN lo verifica el servidor (función "entrar"), que bloquea tras 5 errores.
// Si el apodo no tiene dueño, crea la cuenta y lo reclama.
export async function login(nick, pin) {
  const { data, error } = await sb.functions.invoke('entrar', { body: { nick, pin } });
  if (error || !data) throw new Error('Sin conexión: probá de nuevo en un rato');
  if (data.error) throw new Error(data.error);
  const { error: e } = await sb.auth.setSession({ access_token: data.access_token, refresh_token: data.refresh_token });
  if (e) throw new Error(nice(e.message));
  const { error: e2 } = await sb.rpc('claim_member', { p_nick: nick });
  if (e2) throw new Error(nice(e2.message));
}

// Sale solo de este aparato (sin "local", Supabase cierra la cuenta también en los demás).
export const logout = () => sb.auth.signOut({ scope: 'local' });

const TABLES = ['members', 'venues', 'seasons', 'cubos', 'cubo_dates', 'date_votes', 'cubo_venues', 'signups', 'drafts', 'matches', 'hist_results', 'settings',
  'shop_items', 'expenses', 'settlements', 'decks', 'cubo_photos', 'season_names', 'season_name_votes', 'aviso_prefs', 'mazos', 'anuncios', 'cumples'];
// Tablas nuevas: si todavía no existen en el servidor, la app arranca igual sin ellas.
const OPTIONAL = new Set(['shop_items', 'expenses', 'settlements', 'decks', 'cubo_photos', 'season_names', 'season_name_votes', 'aviso_prefs', 'mazos', 'anuncios', 'cumples']);

export async function loadAll() {
  const res = await Promise.all(TABLES.map(t => sb.from(t).select('*')));
  const out = {};
  res.forEach((r, i) => { if (r.error && !OPTIONAL.has(TABLES[i])) throw r.error; out[TABLES[i]] = r.data || []; });
  // Sin las migraciones de fotos o cumpleaños la app sigue andando como antes (null = no disponible).
  for (const t of ['cubo_photos', 'mazos', 'cumples']) if (res[TABLES.indexOf(t)].error) out[t] = null;
  return out;
}

// Última copia de los datos en este aparato: la app abre al toque y también sin señal (en modo "lo último que vi").
// Es de una sola cuenta: se borra al salir. Si cambian las tablas de la app, la copia vieja no se usa.
const COPIA = 'cubo-copia', FORMA = TABLES.join();
export const copia = {
  leer(uid) { try { const c = JSON.parse(localStorage.getItem(COPIA) || 'null'); return c && c.uid === uid && c.forma === FORMA ? c : null; } catch { return null; } },
  guardar(uid, d, t) { try { localStorage.setItem(COPIA, JSON.stringify({ uid, forma: FORMA, t, d })); } catch {} },
  borrar() { try { localStorage.removeItem(COPIA); } catch {} },
};

// La sesión guardada en este aparato, aunque esté vencida. Sin señal no se puede renovar y Supabase contesta "no hay
// sesión": no es que la persona salió. Si de verdad se cerró, Supabase la borra de acá.
export const sesionGuardada = () => { try { const s = JSON.parse(localStorage.getItem('cubo-auth') || 'null'); return s?.user?.id ? s : null; } catch { return null; } };
// Sin sesión vigente la base contesta "vacío" en vez de dar error: nunca leer los datos así.
export async function haySesion() { try { return !!(await sb.auth.getSession()).data.session; } catch { return false; } }

export async function loadTable(t) {
  const { data, error } = await sb.from(t).select('*');
  if (error) throw error;
  return data;
}

// Avisa qué tabla cambió; la app la vuelve a leer (los datos son pocos).
// onStatus recibe true/false según el canal esté conectado.
// onListo: el canal recién ahora manda los cambios de la base (tarda un poco más que en conectarse).
export function subscribe(onChange, onStatus = () => {}, onListo = () => {}) {
  const ch = sb.channel('db');
  ch.on('system', {}, p => { if (p?.extension === 'postgres_changes' && p.status === 'ok') onListo(); });
  for (const t of TABLES.filter(t => !['hist_results', 'seasons', 'venues', 'decks', 'aviso_prefs', 'mazos', 'anuncios', 'cumples'].includes(t)))
    ch.on('postgres_changes', { event: '*', schema: 'public', table: t }, p => onChange(t, p));
  ch.on('postgres_changes', { event: '*', schema: 'public', table: 'venues' }, p => onChange('venues', p));
  ch.subscribe(st => onStatus(st === 'SUBSCRIBED'));
  // Las fotos de mazos y los anuncios van en otro canal: si falta una tabla, no se cae el de las partidas.
  const mz = sb.channel('mazos').on('postgres_changes', { event: '*', schema: 'public', table: 'mazos' }, p => onChange('mazos', p))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'anuncios' }, p => onChange('anuncios', p));
  mz.subscribe();
  return () => { sb.removeChannel(ch); sb.removeChannel(mz); };
}

// Errores de la base en castellano para la gente.
const nice = m => /un_cubo_activo/.test(m) ? 'Ya hay otro cubo armándose: recargá la página para verlo'
  : /un_cubo_votando/.test(m) ? 'Ya hay otro cubo votando el día' : /un_cubo_por_dia/.test(m) ? 'Ya hay un cubo ese día'
  : /cubo_dates_cubo_id_day_key/.test(m) ? 'Esa fecha ya está propuesta'
  : /Failed to fetch|NetworkError|Load failed|fetch/i.test(m) ? 'Sin conexión: probá de nuevo en un rato'
  : /mime type|not supported/i.test(m) ? 'Ese tipo de archivo no va: subí una foto (JPG o PNG)'
  : /maximum allowed size|too large|Payload/i.test(m) ? 'La foto es muy pesada (máximo 6 MB)'
  : /row-level security|permission denied/i.test(m) ? 'No tenés permiso para hacer eso'
  : /duplicate key|unique constraint/i.test(m) ? 'Eso ya estaba cargado (recargá la página)'
  : /violates foreign key/i.test(m) ? 'Eso ya no existe: recargá la página'
  : /violates check constraint|invalid input syntax/i.test(m) ? 'Hay un dato que no es válido' : m;
async function q(p) {
  let r;
  try { r = await p; } catch (e) { throw new Error(nice(e.message || String(e))); }
  if (r.error) throw new Error(nice(r.error.message));
  return r.data;
}

// Lo que escribe uno se aplica en pantalla con la respuesta de la base, sin depender del canal en vivo
// (en el celu el canal se corta seguido y el botón parecía no responder).
let echo = () => {};
export const onEcho = f => { echo = f; };
const mine = (t, ev, rows) => { (rows || []).forEach(r => echo(t, { eventType: ev, new: ev === 'DELETE' ? {} : r, old: r })); return rows; };

const refetch = async (t, id, k = 'id') => { const { data } = await sb.from(t).select('*').match({ [k]: id }); mine(t, 'UPDATE', data); };

// Los cambios de una partida en vivo van de a uno: si salen juntos, la respuesta más vieja puede llegar última y pisar a la nueva.
let fila = Promise.resolve();
const enFila = f => { const r = fila.then(f); fila = r.catch(() => {}); return r; };

export const api = {
  insert: async (t, row) => mine(t, 'INSERT', await q(sb.from(t).insert(row).select())),
  update: async (t, match, patch) => mine(t, 'UPDATE', await q(sb.from(t).update(patch).match(match).select())),
  upsert: async (t, row, onConflict) => mine(t, 'UPDATE', await q(sb.from(t).upsert(row, onConflict ? { onConflict } : undefined).select())),
  remove: async (t, match) => { mine(t, 'DELETE', [match]); return q(sb.from(t).delete().match(match)); },
  async rpc(fn, args) {
    const vivo = fn === 'live_add' || fn === 'live_set', data = await (vivo ? enFila(() => q(sb.rpc(fn, args))) : q(sb.rpc(fn, args)));
    if (vivo && data) echo('matches', { eventType: 'UPDATE', new: { id: args.p_match, live: data, updated_at: new Date().toISOString() }, old: { id: args.p_match } });
    if (fn === 'sign_match') await refetch('matches', args.p_match);
    if (fn === 'next_round') await refetch('drafts', args.p_draft);
    if (fn === 'marcar_listo') await refetch('signups', args.p_cubo, 'cubo_id');
    if (fn === 'cucampo_al_dia') { await refetch('cubos', args.p_cucampo, 'cucampo_id'); if (data) await refetch('signups', data, 'cubo_id'); }
    return data;
  },
  fresco: async (t, id) => (mine(t, 'UPDATE', await q(sb.from(t).select('*').match({ id }))) || [])[0],
  // Suma a alguien a un draft en juego, para la próxima ronda. Solo escribe si nadie sorteó ni tocó la lista en el medio;
  // si otro se sumó a la vez, relee y prueba de nuevo, así no se pisan.
  async sumarAlDraft(id, member, ronda) {
    for (let i = 0; i < 5; i++) {
      const d = await api.fresco('drafts', id), seats = d?.seats || [];
      if (!d || d.status !== 'playing' || d.current_round !== ronda) throw new Error('Se acaba de sortear otra ronda: fijate si todavía podés entrar');
      if (seats.includes(member)) return;
      if ((await api.update('drafts', { id, status: 'playing', current_round: ronda, seats: `{${seats.join(',')}}` }, { seats: [...seats, member] })).length) return;
    }
    throw new Error('No se pudo sumar: probá de nuevo');
  },
  // Contador de vidas: manda un toque acumulado sin aplicarlo en pantalla (lo aplica quien llama, junto con su cola).
  liveAddQuiet: (match, key, delta) => q(sb.rpc('live_add', { p_match: match, p_key: key, p_delta: delta })),
  echoLive: (match, live) => echo('matches', { eventType: 'UPDATE', new: { id: match, live, updated_at: new Date().toISOString() }, old: { id: match } }),
  // El rival firma en este mismo celu con su PIN: se manda la clave de su cuenta y el servidor la verifica.
  signWithPin: async (m, member, pin) => {
    const r = await q(sb.rpc('sign_match', { p_match: m.id, p_member: member.id, p_pass: pin, p_g1: m.g1, p_g2: m.g2 }));
    if (!r || (Array.isArray(r) && !r.length) || r.id === null) throw new Error('PIN incorrecto');
    await refetch('matches', m.id);
  },
  // Cada archivo que se sube tiene un nombre único y no cambia nunca: el celu lo guarda un año y no lo baja de nuevo.
  async uploadPhoto(carpeta, file) {
    const ext = file.type === 'image/png' ? 'png' : 'jpg';
    const path = `${carpeta}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
    const { error } = await sb.storage.from('fotos').upload(path, file, { contentType: file.type, cacheControl: '31536000' });
    if (error) throw new Error(nice(error.message));
    return sb.storage.from('fotos').getPublicUrl(path).data.publicUrl;
  },
  // Borra del almacenamiento un archivo de 'fotos' a partir de su URL pública. Solo puede quien lo subió.
  async removePhoto(url) {
    const path = decodeURIComponent(String(url).split('/object/public/fotos/')[1] || '');
    if (!path) return false;
    const { data, error } = await sb.storage.from('fotos').remove([path]);
    return !error && data?.length > 0;
  },
  async uploadAvatar(memberId, file) {
    const ext = (file.name.split('.').pop() || 'png').toLowerCase();
    const path = `${memberId}-${Date.now()}.${ext}`;
    const { error } = await sb.storage.from('avatars').upload(path, file, { upsert: true, contentType: file.type, cacheControl: '31536000' });
    if (error) throw new Error(nice(error.message));
    return sb.storage.from('avatars').getPublicUrl(path).data.publicUrl;
  },
  // Todas las imágenes que alguna vez se subieron para esa persona, de la más nueva a la más vieja.
  async imagenesDe(memberId) {
    const { data, error } = await sb.storage.from('avatars').list('', { search: memberId, limit: 100, sortBy: { column: 'name', order: 'desc' } });
    if (error) throw new Error(nice(error.message));
    return data.filter(f => f.name.startsWith(memberId + '-')).map(f => sb.storage.from('avatars').getPublicUrl(f.name).data.publicUrl);
  },
};
