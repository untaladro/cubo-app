// Simulador mínimo de supabase-js para probar la app sin servidor (solo tests).
// Guarda todo en localStorage; implementa lo que usa js/db.js.
(() => {
  const K = 'fake-db';
  const uid = () => crypto.randomUUID();
  const now = () => new Date().toISOString();
  const load = () => JSON.parse(localStorage.getItem(K) || 'null');
  const nicks = ['Ash','Bachi','Breas','Chino','Chori','LR','Luggah','Manu','Mardia','Raka','Taladro','Turro'];
  let db = load() || {
    users: [], session: null,
    t: {
      members: nicks.map(n => ({ id: uid(), user_id: null, nick: n, status: 'ghost', avatar_url: null, pay_alias: null, created_at: now() })),
      venues: [], seasons: [{ year: 2026, name: 'IRUCUP', prize: 'Llaverito' }, { year: 2025, name: 'IORIOCUP', prize: null }],
      cubos: [], cubo_dates: [], date_votes: [], cubo_venues: [], signups: [], drafts: [], matches: [],
      shop_items: [], expenses: [], settlements: [], decks: [], cubo_photos: [], mazos: [], anuncios: [], cumples: [], hist_results: [], settings: [{ key: 'theme', value: 'arcade' }, { key: 'admin_nick', value: 'Raka' }, { key: 'mods', value: ['Taladro'] }],
    },
  };
  if (!load()) {
    const id = n => db.t.members.find(m => m.nick === n).id;
    db.t.hist_results = [['Raka', 'ganador', 13], ['Raka', 'ganador', 10], ['Ash', 'ganador', 9], ['Chori', 'finalista', 8]].map(([n, r, p], i) => ({ id: i + 1, season: 2026, member_id: id(n), result: r, participants: p, kind: 'cubo' }));
  }
  // Quién usa esta pestaña (window.__yo = apodo), para tener dos personas sobre la misma base.
  const soy = () => { const m = window.__yo && db.t.members.find(x => x.nick === window.__yo); if (m?.user_id) db.session = { ...db.session, user: { ...db.session?.user, id: m.user_id } }; };
  soy();
  const save = () => localStorage.setItem(K, JSON.stringify(db));
  const keys = { aviso_prefs: ['member_id'], cumples: ['member_id'], decks: ['member_id', 'cube'], date_votes: ['date_id', 'member_id'], signups: ['cubo_id', 'member_id'], cubo_venues: ['cubo_id', 'venue_id'], settings: ['key'], seasons: ['year'], season_name_votes: ['name_id', 'member_id'], mazos: ['cubo_id', 'n', 'member_id'] };
  // Cortes de señal que sobreviven a recargar: localStorage 'fake-corte' = 'no' (el servidor no contesta y la sesión
  // no se puede renovar) o un número (tarda esos milisegundos en contestar).
  const corte = () => localStorage.getItem('fake-corte');
  const lento = () => new Promise(ok => +corte() ? setTimeout(ok, +corte()) : ok());
  const guardarSesion = () => { if (db.session) localStorage.setItem('cubo-auth', JSON.stringify(db.session)); else localStorage.removeItem('cubo-auth'); };
  const handlers = [], files = {};
  const emit = (table, eventType, nw, old) => !window.__noLive && setTimeout(() => handlers.filter(h => h.table === table).forEach(h => h.cb({ eventType, new: nw, old })), 10);
  // Dos celus sobre la misma base (localStorage 'fake-dos' = '1'): lo que cambia uno le llega al otro, como el tiempo real de verdad.
  addEventListener('storage', e => {
    if (e.key !== K || !e.newValue || localStorage.getItem('fake-dos') !== '1') return;
    const antes = db; db = JSON.parse(e.newValue);
    for (const t of ['matches', 'drafts', 'cubos', 'signups', 'anuncios']) for (const r of db.t[t]) { const o = antes.t[t].find(x => x.id && x.id === r.id); if (JSON.stringify(o) !== JSON.stringify(r)) emit(t, o ? 'UPDATE' : 'INSERT', r, o || {}); }
    for (const r of db.t.settings) if (JSON.stringify(antes.t.settings.find(x => x.key === r.key)) !== JSON.stringify(r)) emit('settings', 'UPDATE', r, r);
    for (const r of antes.t.anuncios || []) if (!db.t.anuncios.some(x => x.id === r.id)) emit('anuncios', 'DELETE', {}, r);
    soy();
  });
  const meId = () => db.t.members.find(m => m.user_id === db.session?.user.id)?.id;
  const defaults = (t, r) => {
    const d = { ...r };
    if (!keys[t] && !d.id) d.id = uid();
    if (['cubos', 'signups', 'drafts', 'matches', 'venues', 'members'].includes(t) && !d.created_at) d.created_at = now();
    if (t === 'cubos') Object.assign(d, { format: d.format || 'elim', is_test: !!d.is_test, status: d.status || 'open', clock_mode: d.clock_mode || 'round', clock_minutes: d.clock_minutes || 40, created_by: d.created_by || meId(), honor: d.honor || [] });
    if (['signups', 'date_votes', 'cumples'].includes(t) && !d.member_id) d.member_id = meId();
    if (t === 'cubo_venues') Object.assign(d, { state: d.state || 'proposed', proposed_by: d.proposed_by || meId() });
    if (t === 'cubo_dates') d.proposed_by = d.proposed_by || meId();
    if (['shop_items', 'expenses', 'settlements'].includes(t)) Object.assign(d, { created_at: d.created_at || now(), created_by: d.created_by || meId(), ...(t === 'expenses' ? { payer_id: d.payer_id || meId() } : {}), ...(t === 'shop_items' ? { done: !!d.done } : {}) });
    if (t === 'decks') Object.assign(d, { member_id: d.member_id || meId(), cards: d.cards || [], lands: d.lands || {}, updated_at: now() });
    if (t === 'matches') Object.assign(d, { is_free: !!d.is_free, created_by: d.created_by || meId(), live: d.live || {}, is_final: !!d.is_final, round: d.round ?? 1, p1_ok: false, p2_ok: false, updated_at: now() });
    if (t === 'cubo_photos') Object.assign(d, { kind: d.kind || 'dia', uploaded_by: d.uploaded_by || meId(), created_at: now() });
    if (t === 'anuncios') Object.assign(d, { member_id: d.member_id || meId(), created_at: now() });
    if (t === 'mazos') Object.assign(d, { id: d.id || uid(), uploaded_by: d.uploaded_by || meId(), created_at: now() });
    if (t === 'drafts') Object.assign(d, { status: d.status || 'playing', current_round: d.current_round ?? 0, dropped: d.dropped || [] });
    return d;
  };
  const match = (r, m) => Object.entries(m).every(([k, v]) => r[k] === v || (Array.isArray(r[k]) && v === `{${r[k].join(',')}}`)); // las listas se filtran como en PostgREST
  const res = data => Promise.resolve({ data, error: null });
  const err = msg => Promise.resolve({ data: null, error: { message: msg } });

  // Las reglas de "varios cubos a la vez" de la base: uno por día, la propuesta trae su fecha y a quien la hizo, y a los 5 se arma.
  const enPie = c => ['propuesto', 'open', 'confirmed', 'playing'].includes(c.status) && !c.is_test && !c.cucampo_id && !c.cucampo;
  const choca = c => enPie(c) && db.t.cubos.some(x => x.id !== c.id && enPie(x) && (c.day ? x.day === c.day : !x.day)) && (c.day ? 'Ya hay un cubo ese día (un_cubo_por_dia)' : 'un_cubo_votando');
  const alta = (t, r) => {
    if (t === 'cubos' && r.status === 'propuesto') {
      const f = defaults('cubo_dates', { cubo_id: r.id, day: r.day, start_time: r.start_time, proposed_by: r.created_by }), s = defaults('signups', { cubo_id: r.id, member_id: r.created_by });
      db.t.cubo_dates.push(f); db.t.signups.push(s); emit('signups', 'INSERT', s, {});
    }
    const c = t === 'signups' && db.t.cubos.find(x => x.id === r.cubo_id); if (!c || c.status !== 'propuesto') return;
    const f = db.t.cubo_dates.find(x => x.cubo_id === c.id && x.day === c.day); db.t.date_votes = db.t.date_votes.filter(v => !(v.date_id === f?.id && v.member_id === r.member_id));
    if (db.t.signups.filter(x => x.cubo_id === c.id).length >= 5) { const old = { ...c }; c.status = 'open'; emit('cubos', 'UPDATE', { ...c }, old); }
  };

  function from(t) {
    if (!db.t[t]) db.t[t] = [];
    return {
      select: () => {
        if (t === 'cubos') window.__lecturas = (window.__lecturas || 0) + 1; // cuántas veces se leyó todo
        if (corte() === 'no') return err('Failed to fetch');
        const foto = db.t[t].map(r => ({ ...r })); // como la base: contesta lo que había al preguntar, aunque tarde en llegar
        const all = lento().then(() => ({ data: foto, error: null }));
        all.match = m => res(db.t[t].filter(r => match(r, m)).map(r => ({ ...r }))); return all;
      },
      insert(rows) {
        const list = (Array.isArray(rows) ? rows : [rows]).map(r => defaults(t, r));
        for (const r of list) {
          if (keys[t] && db.t[t].some(x => keys[t].every(k => x[k] === r[k]))) return { select: () => err('duplicate key') };
          if (t === 'cubos' && choca(r)) return { select: () => err(choca(r)) };
        }
        db.t[t].push(...list); list.forEach(r => emit(t, 'INSERT', { ...r }, {})); list.forEach(r => alta(t, r)); save();
        return { select: () => res(list) };
      },
      upsert(row) {
        if (Array.isArray(row)) { const out = []; for (const x of row) this.upsert(x).select().then(r => out.push(...r.data)); return { select: () => Promise.resolve().then(() => ({ data: out, error: null })) }; }
        const k = keys[t] || ['id'];
        const i = db.t[t].findIndex(x => k.every(kk => x[kk] === (row[kk] ?? (kk === 'member_id' ? meId() : undefined))));
        let r;
        if (i >= 0) { r = db.t[t][i] = { ...db.t[t][i], ...row }; emit(t, 'UPDATE', r, r); }
        else { r = defaults(t, row); db.t[t].push(r); emit(t, 'INSERT', { ...r }, {}); alta(t, r); }
        save(); return { select: () => res([r]) };
      },
      update(patch) {
        return { match(m) { try { const out = []; db.t[t] = db.t[t].map(r => { if (!match(r, m)) return r; const n = { ...r, ...patch, ...(t === 'matches' ? { updated_at: now() } : {}) };
          if (t === 'matches') n.p1_ok = n.p2_ok = n.g1 != null; // sin firmas: vale apenas se carga
          if (t === 'cubos' && (n.day !== r.day || !enPie(r)) && choca(n)) throw new Error(choca(n));
          if (t === 'cubos' && n.status === 'closed' && r.status !== 'closed' && !db.t.cubo_photos.some(p => p.cubo_id === r.id && p.kind === 'admin')) throw new Error('Falta la foto del nuevo admin para cerrar el cubo'); out.push(n); emit(t, 'UPDATE', n, r); return n; }); save(); return { select: () => res(out) }; } catch (e) { return { select: () => err(e.message) }; } } };
      },
      delete() {
        return { match(m) { const gone = db.t[t].filter(r => match(r, m)); db.t[t] = db.t[t].filter(r => !match(r, m));
          // Igual que los triggers: si se quita la fecha o la sede elegida, el cubo en armado la suelta.
          for (const r of gone) for (const c of db.t.cubos) if (c.id === r.cubo_id && c.status === 'open' && ((t === 'cubo_dates' && c.day === r.day) || (t === 'cubo_venues' && c.venue_id === r.venue_id))) {
            const old = { ...c }; if (t === 'cubo_dates') c.day = null; else c.venue_id = null; emit('cubos', 'UPDATE', { ...c }, old); }
          if (t === 'cubos') for (const x of ['signups', 'cubo_dates', 'cubo_venues', 'shop_items', 'expenses', 'settlements', 'cubo_photos']) db.t[x] = db.t[x].filter(r => !gone.some(c => c.id === r.cubo_id));
          save(); gone.forEach(r => emit(t, 'DELETE', {}, r)); return res(null); } };
      },
    };
  }

  const auth = {
    listeners: [],
    getSession: () => corte() === 'no' ? Promise.resolve({ data: { session: null }, error: { name: 'AuthRetryableFetchError', message: 'Failed to fetch' } }) : res({ session: db.session }),
    onAuthStateChange(cb) { this.listeners.push(cb); return { data: { subscription: { unsubscribe() {} } } }; },
    fire() { guardarSesion(); this.listeners.forEach(cb => cb('x', db.session)); },
    signUp({ email, password }) {
      if (db.users.some(u => u.email === email)) return err('User already registered');
      const u = { id: uid(), email, password }; db.users.push(u); db.session = { user: { id: u.id } }; save(); this.fire(); return res({});
    },
    signInWithPassword({ email, password }) {
      const u = db.users.find(u => u.email === email && u.password === password);
      if (!u) return err('Invalid login credentials');
      db.session = { user: { id: u.id } }; save(); this.fire(); return res({});
    },
    setSession({ access_token }) { const u = db.users.find(u => u.id === access_token); if (!u) return err('sesión inválida'); db.session = { user: { id: u.id } }; save(); this.fire(); return res({}); },
    signOut() { db.session = null; save(); this.fire(); return res({}); },
  };

  function rpc(fn, a) {
    if (window.__offline) return err('Failed to fetch');
    const M = db.t.members;
    if (fn === 'public_nicks') return res(M.filter(m => m.status !== 'inactive').map(m => ({ nick: m.nick, claimed: !!m.user_id, status: m.status, avatar_url: m.avatar_url, avatar: m.avatar })));
    if (fn === 'kick_member') {
      const t = M.find(x => x.id === a.p_member); if (!t) return err('No existe ese miembro');
      if (t.self_made) { db.t.members = M.filter(x => x !== t); save(); emit('members', 'DELETE', {}, t); return res('borrado'); }
      const old = { ...t }; Object.assign(t, { user_id: null, status: 'ghost' }); save(); emit('members', 'UPDATE', { ...t }, old); return res('liberado');
    }
    if (fn === 'claim_member') {
      const u = db.session?.user.id; if (!u) return err('no autenticado');
      let m = M.find(x => x.user_id === u); if (m) return res(m);
      const first = !M.some(x => x.status === 'active' && x.user_id);
      m = M.find(x => x.nick.toLowerCase() === a.p_nick.trim().toLowerCase());
      if (m) { if (m.user_id) return err('Ese apodo ya tiene dueño'); const old = { ...m }; m.user_id = u; m.status = first ? 'active' : 'pending'; emit('members', 'UPDATE', m, old); }
      else { m = defaults('members', { user_id: u, nick: a.p_nick.trim(), status: first ? 'active' : 'pending', self_made: true }); M.push(m); emit('members', 'INSERT', m, {}); }
      save(); return res(m);
    }
    if (fn === 'live_add' || fn === 'live_set') {
      const m = db.t.matches.find(x => x.id === a.p_match); const old = { ...m };
      m.live = { ...m.live, [a.p_key]: fn === 'live_add' ? (m.live[a.p_key] ?? (['la','lb'].includes(a.p_key) ? 20 : 0)) + a.p_delta : a.p_value };
      m.updated_at = now(); save(); emit('matches', 'UPDATE', { ...m }, old); return res(m.live);
    }
    if (fn === 'poner_cruces') {
      const d = db.t.drafts.find(x => x.id === a.p_draft), yo = M.find(x => x.id === meId()), T = db.t, old = { ...d };
      if (!(T.settings.find(x => x.key === 'mods')?.value || []).includes(yo?.nick)) return err('Un cruce a mano lo cargan el Admin o los mods');
      if (a.p_ronda === d.current_round + 1) { if (T.matches.some(m => m.draft_id === d.id && m.round === d.current_round && m.p2 && m.g1 == null)) return err('Falta el resultado de una partida de esta ronda'); d.current_round++; d.round_started_at = now(); emit('drafts', 'UPDATE', { ...d }, old); }
      else if (a.p_ronda !== d.current_round) return err('La ronda cambió recién: fijate de nuevo');
      const van = T.matches.filter(m => a.p_sacar.includes(m.id) && m.round === a.p_ronda); if (van.length !== a.p_sacar.length) return err('Los cruces cambiaron recién: fijate de nuevo');
      T.matches = T.matches.filter(m => !van.includes(m)); van.forEach(m => emit('matches', 'DELETE', {}, m));
      for (const x of a.p_cruces) { if (T.matches.some(m => m.draft_id === d.id && m.round === a.p_ronda && [m.p1, m.p2].some(i => i && (i === x.p1 || i === x.p2)))) return err('Esa ronda ya está sorteada (recargá la página)');
        const m = { ...defaults('matches', { cubo_id: d.cubo_id, draft_id: d.id, round: a.p_ronda, ...x, label: x.kind === 'bajar' ? 'Bajar ganador' : null, winner_id: x.g1 > x.g2 ? x.p1 : x.g2 > x.g1 ? x.p2 : null, reported_by: x.p2 && x.g1 != null ? meId() : null }), p1_ok: x.g1 != null, p2_ok: x.g1 != null }; T.matches.push(m); emit('matches', 'INSERT', { ...m }, {}); }
      save(); return res(null);
    }
    if (fn === 'reset_cubo') {
      const c = db.t.cubos.find(x => x.id === a.p_cubo); if (!c || c.status !== 'playing') return err('Ese cubo no está en juego');
      db.t.signups.filter(s => s.cubo_id === c.id && s.ready_at).forEach(s => { const old = { ...s }; s.ready_at = null; emit('signups', 'UPDATE', { ...s }, old); });
      for (const t of ['matches', 'drafts']) { const gone = db.t[t].filter(r => r.cubo_id === c.id); db.t[t] = db.t[t].filter(r => r.cubo_id !== c.id); gone.forEach(r => emit(t, 'DELETE', {}, r)); }
      const old = { ...c }; c.status = !c.is_test && c.day && c.venue_id ? 'confirmed' : 'open'; save(); emit('cubos', 'UPDATE', { ...c }, old); return res(c.status);
    }
    if (fn === 'delete_cubo') {
      const c = db.t.cubos.find(x => x.id === a.p_cubo); if (!c) return err('No existe ese cubo');
      if (!c.is_test && c.status !== 'cancelled') return err('Un cubo real primero se cancela; después se puede borrar');
      for (const t of ['matches', 'drafts', 'signups', 'cubo_dates', 'cubo_venues', 'shop_items', 'expenses', 'settlements', 'cubo_photos', 'mazos']) db.t[t] = (db.t[t] || []).filter(r => r.cubo_id !== c.id);
      db.t.cubos = db.t.cubos.filter(x => x !== c); save(); emit('cubos', 'DELETE', {}, c); return res(null);
    }
    // El cubo del día de un cucampo: misma regla que cucampo_al_dia() en la base.
    if (fn === 'cucampo_al_dia') {
      const f = new Date(), hoy = `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`, activo = c => ['open', 'confirmed', 'playing'].includes(c.status);
      const k = db.t.cubos.find(c => c.id === a.p_cucampo && c.cucampo); if (!k) return res(null);
      for (const c of db.t.cubos) if (c.cucampo_id && activo(c) && c.status !== 'playing' && c.day < hoy) { const old = { ...c }; c.status = 'cancelled'; emit('cubos', 'UPDATE', { ...c }, old); }
      let d = null; if (k.status === 'cucampo' && k.day <= hoy && !db.t.cubos.some(c => c.cucampo_id && activo(c)))
        for (let x = hoy; x <= k.hasta && !d; x = new Date(Date.parse(x) + 864e5).toISOString().slice(0, 10)) if (!db.t.cubos.some(c => c.cucampo_id === k.id && c.day === x)) d = x;
      if (!d) { save(); return res(null); }
      const n = defaults('cubos', { status: 'confirmed', cucampo_id: k.id, day: d, venue_id: k.venue_id, collection: k.collection, format: k.format, created_by: k.created_by }); db.t.cubos.push(n); emit('cubos', 'INSERT', n, {});
      for (const s of db.t.signups.filter(s => s.cubo_id === k.id && (!s.dias || s.dias.includes(d) || !s.dias.some(x => x >= k.day && x <= k.hasta)))) { const r = { cubo_id: n.id, member_id: s.member_id, created_at: s.created_at }; db.t.signups.push(r); emit('signups', 'INSERT', r, {}); }
      save(); return res(n.id);
    }
    if (fn === 'next_round') {
      const d = db.t.drafts.find(x => x.id === a.p_draft); if (!d) return err('No existe ese draft');
      if (d.status !== 'playing' || d.current_round !== a.p_expected) return res(false);
      const old = { ...d }; d.current_round = a.p_expected + 1; d.round_started_at = now(); save(); emit('drafts', 'UPDATE', { ...d }, old); return res(true);
    }
    // "I'm ready": misma regla que la base (el día del cubo, desde 2 h antes; prueba siempre).
    const abierto = c => { if (c.is_test) return true; const d = new Date(), hoy = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if (c.day !== hoy) return false; if (!/^\d{1,2}:\d{2}/.test(c.start_time || '')) return true; const [h, mi] = c.start_time.split(':').map(Number); return d.getHours() * 60 + d.getMinutes() >= h * 60 + mi - 120; };
    const jefe = c => { const me = M.find(x => x.id === meId()); return c.created_by === me?.id || (db.t.settings.find(x => x.key === 'mods')?.value || []).includes(me?.nick) || db.t.settings.find(x => x.key === 'admin_nick')?.value === me?.nick; };
    if (fn === 'marcar_listo') {
      const c = db.t.cubos.find(x => x.id === a.p_cubo); if (!c) return err('No existe ese cubo');
      if (c.status === 'playing') return err('El cubo ya arrancó');
      if (!(c.status === 'confirmed' || (c.is_test && c.status === 'open'))) return err('Primero hay que confirmar el cubo');
      if (!abierto(c)) return err('El listo se marca el día del cubo, desde una hora antes de que arranque');
      const who = a.p_member || meId(), s = db.t.signups.find(x => x.cubo_id === c.id && x.member_id === who); if (!s) return err('No está anotado en este cubo');
      if (who !== meId()) {
        if (a.p_pin != null) { const u = db.users.find(x => x.id === M.find(y => y.id === who)?.user_id); if (!u || u.pin !== a.p_pin) return res({ res: 'mal' }); }
        else if (!jefe(c)) return err('Cada uno se marca en su celu (o con su PIN)');
      }
      const old = { ...s }; s.ready_at = a.p_listo === false ? null : (s.ready_at || now()); save(); emit('signups', 'UPDATE', { ...s }, old);
      const all = db.t.signups.filter(x => x.cubo_id === c.id); return res({ res: 'ok', listos: all.filter(x => x.ready_at).length, total: all.length });
    }
    if (fn === 'arrancar_con_listos') {
      const c = db.t.cubos.find(x => x.id === a.p_cubo); if (!c) return err('No existe ese cubo');
      if (!jefe(c)) return err('Solo quien armó el cubo, el Admin o un moderador');
      const all = db.t.signups.filter(x => x.cubo_id === c.id), ok = all.filter(x => x.ready_at); if (ok.length < 2) return err('Hacen falta al menos 2 listos');
      const gone = all.filter(x => !x.ready_at); db.t.signups = db.t.signups.filter(x => !gone.includes(x)); save(); gone.forEach(r => emit('signups', 'DELETE', {}, r)); return res(ok.length);
    }
    if (fn === 'avisar_daditos') { (db.invitados = db.invitados || []).push(a); save(); return res(a.p_to.length); }
    if (['push_sub', 'push_unsub', 'avisar_libre'].includes(fn)) return res(null);
    if (fn === 'avisar_prueba') return res(false);
    return err('rpc desconocida ' + fn);
  }

  // Función "entrar": PIN verificado en el "servidor", con bloqueo tras 5 errores.
  const slug = n => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';
  const functions = { async invoke(name, { body } = {}) {
    if (name === 'avisos') return { data: { publicKey: 'BAAA' }, error: null };
    if (window.__offline) return { data: null, error: new Error('Failed to fetch') };
    const mail = slug(body.nick) + '@miembros.cubo.example.com', tries = db.tries = db.tries || {};
    const t = (tries[mail] || []).filter(x => Date.now() - x < 15 * 60e3);
    if (t.length >= 5) return { data: { error: 'Demasiados PIN errados: esperá 15 minutos' }, error: null };
    let u = db.users.find(u => u.email === mail);
    if (!u) { u = { id: uid(), email: mail, pin: body.pin }; db.users.push(u); }
    else if (u.pin !== body.pin) { tries[mail] = [...t, Date.now()]; save(); return { data: { error: `PIN incorrecto (te quedan ${4 - t.length} intentos)` }, error: null }; }
    delete tries[mail]; save();
    return { data: { access_token: u.id, refresh_token: 'x' }, error: null };
  } };

  window.supabase = {
    createClient: () => ({
      auth, from, rpc, functions,
      // Broadcast entre pestañas del mismo navegador (para probar dos celus con la partida libre).
      channel: name => { const bc = {}, port = new BroadcastChannel('fake-rt-' + name);
        port.onmessage = e => (bc[e.data.event] || []).forEach(cb => cb({ payload: e.data.payload }));
        const ch = { on(e, f, cb) { if (e === 'broadcast') (bc[f.event] = bc[f.event] || []).push(cb); else if (e === 'system') { if (name === 'db') window.__canalListo = () => cb({ extension: 'postgres_changes', status: 'ok' }); } else handlers.push({ table: f.table, cb }); return ch; },
          send(msg) { port.postMessage({ event: msg.event, payload: JSON.parse(JSON.stringify(msg.payload)) }); return Promise.resolve('ok'); },
          subscribe(st) { if (st) { setTimeout(() => st('SUBSCRIBED'), 0); if (name === 'db') window.__canal = st; } return ch; } }; return ch; },
      removeChannel() {},
      storage: { from: () => ({
        async upload(path, blob) { files[path] = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); }); return { data: { path }, error: null }; },
        getPublicUrl: path => ({ data: { publicUrl: files[path] || '' } }),
        async list(_, { search = '' } = {}) { return { data: Object.keys(files).filter(n => !n.includes('/') && n.includes(search)).sort().reverse().map(name => ({ name })), error: null }; },
        async remove(paths) { for (const x of paths) delete files[x]; return { data: paths, error: null }; },
      }) },
    }),
  };
  window.__fakeDb = () => db;
  window.__fakeKey = K;
})();
