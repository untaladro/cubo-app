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
      shop_items: [], expenses: [], settlements: [], decks: [], cubo_photos: [], hist_results: [], settings: [{ key: 'theme', value: 'arcade' }, { key: 'admin_nick', value: 'Raka' }, { key: 'mods', value: ['Taladro'] }],
    },
  };
  if (!load()) {
    const id = n => db.t.members.find(m => m.nick === n).id;
    db.t.hist_results = [['Raka', 'ganador', 13], ['Raka', 'ganador', 10], ['Ash', 'ganador', 9], ['Chori', 'finalista', 8]].map(([n, r, p], i) => ({ id: i + 1, season: 2026, member_id: id(n), result: r, participants: p, kind: 'cubo' }));
  }
  const save = () => localStorage.setItem(K, JSON.stringify(db));
  const keys = { aviso_prefs: ['member_id'], decks: ['member_id', 'cube'], date_votes: ['date_id', 'member_id'], signups: ['cubo_id', 'member_id'], cubo_venues: ['cubo_id', 'venue_id'], settings: ['key'], seasons: ['year'], season_name_votes: ['name_id', 'member_id'] };
  const handlers = [], files = {};
  const emit = (table, eventType, nw, old) => !window.__noLive && setTimeout(() => handlers.filter(h => h.table === table).forEach(h => h.cb({ eventType, new: nw, old })), 10);
  const meId = () => db.t.members.find(m => m.user_id === db.session?.user.id)?.id;
  const defaults = (t, r) => {
    const d = { ...r };
    if (!keys[t] && !d.id) d.id = uid();
    if (['cubos', 'signups', 'drafts', 'matches', 'venues', 'members'].includes(t) && !d.created_at) d.created_at = now();
    if (t === 'cubos') Object.assign(d, { format: d.format || 'elim', is_test: !!d.is_test, status: d.status || 'open', clock_mode: d.clock_mode || 'round', clock_minutes: d.clock_minutes || 40, created_by: d.created_by || meId() });
    if (['signups', 'date_votes'].includes(t) && !d.member_id) d.member_id = meId();
    if (t === 'cubo_venues') Object.assign(d, { state: d.state || 'proposed', proposed_by: d.proposed_by || meId() });
    if (t === 'cubo_dates') d.proposed_by = d.proposed_by || meId();
    if (['shop_items', 'expenses', 'settlements'].includes(t)) Object.assign(d, { created_at: d.created_at || now(), created_by: d.created_by || meId(), ...(t === 'expenses' ? { payer_id: d.payer_id || meId() } : {}), ...(t === 'shop_items' ? { done: !!d.done } : {}) });
    if (t === 'decks') Object.assign(d, { member_id: d.member_id || meId(), cards: d.cards || [], lands: d.lands || {}, updated_at: now() });
    if (t === 'matches') Object.assign(d, { is_free: !!d.is_free, created_by: d.created_by || meId(), live: d.live || {}, is_final: !!d.is_final, round: d.round ?? 1, p1_ok: false, p2_ok: false, updated_at: now() });
    if (t === 'cubo_photos') Object.assign(d, { kind: d.kind || 'dia', uploaded_by: d.uploaded_by || meId(), created_at: now() });
    if (t === 'drafts') Object.assign(d, { status: d.status || 'playing', current_round: d.current_round ?? 0, dropped: d.dropped || [] });
    return d;
  };
  const match = (r, m) => Object.entries(m).every(([k, v]) => r[k] === v);
  const res = data => Promise.resolve({ data, error: null });
  const err = msg => Promise.resolve({ data: null, error: { message: msg } });

  function from(t) {
    if (!db.t[t]) db.t[t] = [];
    return {
      select: () => { const vis = r => t !== 'daditos_dados' || r.member_id === meId();
        const all = res(db.t[t].filter(vis).map(r => ({ ...r }))); all.match = m => res(db.t[t].filter(r => vis(r) && match(r, m)).map(r => ({ ...r }))); return all; },
      insert(rows) {
        const list = (Array.isArray(rows) ? rows : [rows]).map(r => defaults(t, r));
        for (const r of list) {
          if (keys[t] && db.t[t].some(x => keys[t].every(k => x[k] === r[k]))) return { select: () => err('duplicate key') };
        }
        db.t[t].push(...list); save(); list.forEach(r => emit(t, 'INSERT', r, {}));
        return { select: () => res(list) };
      },
      upsert(row) {
        const k = keys[t] || ['id'];
        const i = db.t[t].findIndex(x => k.every(kk => x[kk] === (row[kk] ?? (kk === 'member_id' ? meId() : undefined))));
        let r;
        if (i >= 0) { r = db.t[t][i] = { ...db.t[t][i], ...row }; emit(t, 'UPDATE', r, r); }
        else { r = defaults(t, row); db.t[t].push(r); emit(t, 'INSERT', r, {}); }
        save(); return { select: () => res([r]) };
      },
      update(patch) {
        return { match(m) { try { const out = []; db.t[t] = db.t[t].map(r => { if (!match(r, m)) return r; const n = { ...r, ...patch, ...(t === 'matches' ? { updated_at: now() } : {}) };
          if (t === 'matches') { if (n.g1 !== r.g1 || n.g2 !== r.g2) { const ok = p => !p || p === meId() || !db.t.members.find(x => x.id === p)?.user_id; n.p1_ok = ok(n.p1); n.p2_ok = ok(n.p2); } else { n.p1_ok = r.p1_ok; n.p2_ok = r.p2_ok; } }
          if (t === 'cubos' && n.status === 'closed' && r.status !== 'closed' && !db.t.cubo_photos.some(p => p.cubo_id === r.id && p.kind === 'admin')) throw new Error('Falta la foto del nuevo admin para cerrar el cubo'); out.push(n); emit(t, 'UPDATE', n, r); return n; }); save(); return { select: () => res(out) }; } catch (e) { return { select: () => err(e.message) }; } } };
      },
      delete() {
        return { match(m) { const gone = db.t[t].filter(r => match(r, m)); db.t[t] = db.t[t].filter(r => !match(r, m));
          // Igual que los triggers: si se quita la fecha o la sede elegida, el cubo en armado la suelta.
          for (const r of gone) for (const c of db.t.cubos) if (c.id === r.cubo_id && c.status === 'open' && ((t === 'cubo_dates' && c.day === r.day) || (t === 'cubo_venues' && c.venue_id === r.venue_id))) {
            const old = { ...c }; if (t === 'cubo_dates') c.day = null; else c.venue_id = null; emit('cubos', 'UPDATE', { ...c }, old); }
          save(); gone.forEach(r => emit(t, 'DELETE', {}, r)); return res(null); } };
      },
    };
  }

  const auth = {
    listeners: [],
    getSession: () => res({ session: db.session }),
    onAuthStateChange(cb) { this.listeners.push(cb); return { data: { subscription: { unsubscribe() {} } } }; },
    fire() { this.listeners.forEach(cb => cb('x', db.session)); },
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
    if (fn === 'sign_match') {
      const m = db.t.matches.find(x => x.id === a.p_match); if (!m) return err('No existe esa partida');
      const who = a.p_member || meId(), me = meId();
      if (who !== me) {
        const t = M.find(x => x.id === who), u = db.users.find(x => x.id === t?.user_id);
        const mod = (db.t.settings.find(x => x.key === 'mods')?.value || []).includes(M.find(x => x.id === me)?.nick);
        if (a.p_pass != null) { if (!u || u.pin !== a.p_pass) return { data: null, error: null }; }
        else if (!mod) return err('Tiene que firmar el otro jugador (o un admin/mod)');
      }
      const old = { ...m };
      if (who === m.p1) m.p1_ok = true; else if (who === m.p2) m.p2_ok = true; else return err('No jugaste esta partida');
      save(); emit('matches', 'UPDATE', { ...m }, old); return res(true);
    }
    if (fn === 'reset_cubo') {
      const c = db.t.cubos.find(x => x.id === a.p_cubo); if (!c || c.status !== 'playing') return err('Ese cubo no está en juego');
      for (const t of ['matches', 'drafts']) { const gone = db.t[t].filter(r => r.cubo_id === c.id); db.t[t] = db.t[t].filter(r => r.cubo_id !== c.id); gone.forEach(r => emit(t, 'DELETE', {}, r)); }
      const old = { ...c }; c.status = !c.is_test && c.day && c.venue_id ? 'confirmed' : 'open'; save(); emit('cubos', 'UPDATE', { ...c }, old); return res(c.status);
    }
    if (fn === 'delete_cubo') {
      const c = db.t.cubos.find(x => x.id === a.p_cubo); if (!c) return err('No existe ese cubo');
      if (!c.is_test && c.status !== 'cancelled') return err('Un cubo real primero se cancela; después se puede borrar');
      for (const t of ['matches', 'drafts', 'signups', 'cubo_dates', 'cubo_venues', 'shop_items', 'expenses', 'settlements', 'cubo_photos']) db.t[t] = db.t[t].filter(r => r.cubo_id !== c.id);
      db.t.cubos = db.t.cubos.filter(x => x !== c); save(); emit('cubos', 'DELETE', {}, c); return res(null);
    }
    if (fn === 'next_round') {
      const d = db.t.drafts.find(x => x.id === a.p_draft); if (!d) return err('No existe ese draft');
      if (d.status !== 'playing' || d.current_round !== a.p_expected) return res(false);
      const old = { ...d }; d.current_round = a.p_expected + 1; d.round_started_at = now(); save(); emit('drafts', 'UPDATE', { ...d }, old); return res(true);
    }
    if (fn.startsWith('daditos_')) { try { return res(daditos(fn, a)); } catch (e) { return err(e.message); } }
    if (['push_sub', 'push_unsub', 'avisar_libre'].includes(fn)) return res(null);
    if (fn === 'avisar_prueba') return res(false);
    return err('rpc desconocida ' + fn);
  }

  // Daditos: misma lógica que las funciones SQL (ver supabase/migrations/*_daditos.sql).
  function daditos(fn, a) {
    const me = meId(), T = db.t.daditos = db.t.daditos || [], X = db.t.daditos_dados = db.t.daditos_dados || [];
    const put = (d, old) => { d.updated_at = now(); save(); emit('daditos', old ? 'UPDATE' : 'INSERT', { ...d }, old || {}); };
    const sig = (dd, i) => { const n = dd.length; for (let k = 1; k <= n; k++) { const j = ((i - 1 + k) % n) + 1; if (dd[j - 1] > 0) return j; } return null; };
    const tirar = d => { db.t.daditos_dados = X.filter(x => x.mesa !== d.id);
      d.jugadores.forEach((j, i) => d.dados[i] > 0 && db.t.daditos_dados.push({ mesa: d.id, member_id: j, ronda: d.ronda,
        dados: (window.__dadosFijos?.[i] || []).slice(0, d.dados[i]).concat(Array.from({ length: d.dados[i] }, () => 1 + Math.floor(Math.random() * 6))).slice(0, d.dados[i]) })); };
    const ronda = (d, e) => { Object.assign(d, { ronda: d.ronda + 1, turno: e, apuesta_q: null, apuesta_v: null, apuesta_de: null, vence: new Date(Date.now() + 45e3).toISOString() }); tirar(d); };
    const fin = (d, g) => { Object.assign(d, { estado: 'fin', turno: null, vence: null, ganador: d.jugadores[g - 1] }); db.t.daditos_dados = db.t.daditos_dados.filter(x => x.mesa !== d.id); };
    const vivos = dd => dd.filter(n => n > 0).length;
    const desconfiar = (d, i) => {
      const mine = db.t.daditos_dados.filter(x => x.mesa === d.id), todos = Object.fromEntries(mine.map(x => [x.member_id, x.dados]));
      const cuenta = mine.flatMap(x => x.dados).filter(v => v === d.apuesta_v).length, pierde = cuenta >= d.apuesta_q ? i : d.apuesta_de;
      d.dados = [...d.dados]; d.dados[pierde - 1]--;
      d.ultima = { ronda: d.ronda, por: d.jugadores[i - 1], q: d.apuesta_q, v: d.apuesta_v, de: d.jugadores[d.apuesta_de - 1], cuenta, dados: todos, perdio: d.jugadores[pierde - 1], afuera: d.dados[pierde - 1] === 0 };
      if (vivos(d.dados) <= 1) fin(d, sig(d.dados, d.dados.length)); else ronda(d, d.dados[pierde - 1] > 0 ? pierde : sig(d.dados, pierde));
    };
    if (fn === 'daditos_crear') {
      const ya = T.find(d => ['espera', 'jugando'].includes(d.estado) && d.jugadores.includes(me)); if (ya) return ya.id;
      const d = { id: uid(), created_by: me, created_at: now(), estado: 'espera', jugadores: [me], dados: [5], turno: null, ronda: 0, apuesta_q: null, apuesta_v: null, apuesta_de: null, vence: null, ultima: null, ganador: null };
      T.push(d); put(d); return d.id;
    }
    const d = T.find(x => x.id === a.p_mesa); if (!d) throw new Error('No existe esa mesa');
    const old = JSON.parse(JSON.stringify(d)), i = d.jugadores.indexOf(me) + 1;
    if (fn === 'daditos_unirme') {
      if (d.estado !== 'espera') throw new Error('Esa mesa ya arrancó o se cerró'); if (i) return null;
      if (d.jugadores.length >= 6) throw new Error('La mesa está llena (6 como máximo)');
      d.jugadores = [...d.jugadores, me]; d.dados = [...d.dados, 5];
    } else if (fn === 'daditos_salir') {
      if (!i) return null;
      if (d.estado === 'espera') { if (d.jugadores.length === 1) d.estado = 'cancelada'; else { d.jugadores = d.jugadores.filter(x => x !== me); d.dados = d.dados.filter((_, k) => k !== i - 1); if (d.created_by === me) d.created_by = d.jugadores[0]; } }
      else if (d.estado === 'jugando') { d.dados = [...d.dados]; d.dados[i - 1] = 0; d.ultima = { ronda: d.ronda, abandono: me }; if (vivos(d.dados) <= 1) fin(d, sig(d.dados, i)); else ronda(d, sig(d.dados, i)); }
    } else if (fn === 'daditos_arrancar') {
      if (d.estado !== 'espera') throw new Error('Esa mesa ya arrancó o se cerró');
      if (d.created_by !== me) throw new Error('Arranca el que armó la mesa');
      if (d.jugadores.length < 2) throw new Error('Hacen falta al menos 2');
      d.estado = 'jugando'; ronda(d, window.__dadosEmpieza || 1 + Math.floor(Math.random() * d.jugadores.length));
    } else if (fn === 'daditos_cantar') {
      if (d.estado !== 'jugando') throw new Error('La mesa no está en juego'); if (!i || d.turno !== i) throw new Error('No es tu turno');
      const q = a.p_q, v = a.p_v, tot = d.dados.reduce((x, y) => x + y, 0);
      if (!(q >= 1 && q <= tot && v >= 1 && v <= 6 && (d.apuesta_q == null || q > d.apuesta_q || (q === d.apuesta_q && v > d.apuesta_v)))) throw new Error('Tenés que cantar más que el anterior');
      Object.assign(d, { apuesta_q: q, apuesta_v: v, apuesta_de: i, turno: sig(d.dados, i), vence: new Date(Date.now() + 45e3).toISOString() });
    } else if (fn === 'daditos_desconfio') {
      if (d.estado !== 'jugando') throw new Error('La mesa no está en juego'); if (!i || d.turno !== i) throw new Error('No es tu turno');
      if (d.apuesta_q == null) throw new Error('Todavía nadie cantó nada');
      desconfiar(d, i);
    } else if (fn === 'daditos_vencido') {
      if (d.estado !== 'jugando' || Date.parse(d.vence) > Date.now() || !i) return null;
      if (d.apuesta_q == null) Object.assign(d, { apuesta_q: 1, apuesta_v: 2, apuesta_de: d.turno, turno: sig(d.dados, d.turno), vence: new Date(Date.now() + 45e3).toISOString() });
      else desconfiar(d, d.turno);
    }
    put(d, old); return null;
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
        const ch = { on(e, f, cb) { if (e === 'broadcast') (bc[f.event] = bc[f.event] || []).push(cb); else handlers.push({ table: f.table, cb }); return ch; },
          send(msg) { port.postMessage({ event: msg.event, payload: JSON.parse(JSON.stringify(msg.payload)) }); return Promise.resolve('ok'); },
          subscribe(st) { st && setTimeout(() => st('SUBSCRIBED'), 0); return ch; } }; return ch; },
      removeChannel() {},
      storage: { from: () => ({
        async upload(path, blob) { files[path] = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); }); return { data: { path }, error: null }; },
        getPublicUrl: path => ({ data: { publicUrl: files[path] || '' } }),
        async remove(paths) { for (const x of paths) delete files[x]; return { data: paths, error: null }; },
      }) },
    }),
  };
  window.__fakeDb = () => db;
  window.__fakeKey = K;
})();
