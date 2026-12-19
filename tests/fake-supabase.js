// Simulador mínimo de supabase-js para probar la app sin servidor (solo tests).
// Guarda todo en localStorage; implementa lo que usa js/db.js.
(() => {
  const K = 'fake-db';
  const uid = () => crypto.randomUUID();
  const now = () => new Date().toISOString();
  const load = () => JSON.parse(localStorage.getItem(K) || 'null');
  const nicks = ['Ash','Breas','Chori','Gashe','LR','Luggah','Manu','Raka','Taladro','Turro'];
  let db = load() || {
    users: [], session: null,
    t: {
      members: nicks.map(n => ({ id: uid(), user_id: null, nick: n, status: 'ghost', avatar_url: null, pay_alias: null, created_at: now() })),
      venues: [], seasons: [{ year: 2026, name: 'IRUCUP', prize: 'Llaverito' }, { year: 2025, name: 'IORIOCUP', prize: null }],
      cubos: [], cubo_dates: [], date_votes: [], cubo_venues: [], signups: [], drafts: [], matches: [],
      shop_items: [], expenses: [], settlements: [], decks: [], hist_results: [], settings: [{ key: 'theme', value: 'arcade' }, { key: 'admin_nick', value: 'Raka' }, { key: 'mods', value: ['Taladro'] }],
    },
  };
  if (!load()) {
    const id = n => db.t.members.find(m => m.nick === n).id;
    db.t.hist_results = [['Raka', 'ganador', 13], ['Raka', 'ganador', 10], ['Gashe', 'ganador', 9], ['Chori', 'finalista', 8]].map(([n, r, p], i) => ({ id: i + 1, season: 2026, member_id: id(n), result: r, participants: p, kind: 'cubo' }));
  }
  const save = () => localStorage.setItem(K, JSON.stringify(db));
  const keys = { decks: ['member_id', 'cube'], date_votes: ['date_id', 'member_id'], signups: ['cubo_id', 'member_id'], cubo_venues: ['cubo_id', 'venue_id'], settings: ['key'], seasons: ['year'] };
  const handlers = [];
  const emit = (table, eventType, nw, old) => setTimeout(() => handlers.filter(h => h.table === table).forEach(h => h.cb({ eventType, new: nw, old })), 10);
  const meId = () => db.t.members.find(m => m.user_id === db.session?.user.id)?.id;
  const defaults = (t, r) => {
    const d = { ...r };
    if (!keys[t] && !d.id) d.id = uid();
    if (['cubos', 'signups', 'drafts', 'matches', 'venues', 'members'].includes(t) && !d.created_at) d.created_at = now();
    if (t === 'cubos') Object.assign(d, { status: d.status || 'open', clock_mode: d.clock_mode || 'round', clock_minutes: d.clock_minutes || 40, created_by: d.created_by || meId() });
    if (['signups', 'date_votes'].includes(t) && !d.member_id) d.member_id = meId();
    if (t === 'cubo_venues') d.state = d.state || 'proposed';
    if (['shop_items', 'expenses', 'settlements'].includes(t)) Object.assign(d, { created_at: d.created_at || now(), created_by: d.created_by || meId(), ...(t === 'expenses' ? { payer_id: d.payer_id || meId() } : {}), ...(t === 'shop_items' ? { done: !!d.done } : {}) });
    if (t === 'decks') Object.assign(d, { member_id: d.member_id || meId(), cards: d.cards || [], lands: d.lands || {}, updated_at: now() });
    if (t === 'matches') Object.assign(d, { live: d.live || {}, is_final: !!d.is_final, round: d.round ?? 1, updated_at: now() });
    if (t === 'drafts') Object.assign(d, { status: d.status || 'playing', current_round: d.current_round ?? 0 });
    return d;
  };
  const match = (r, m) => Object.entries(m).every(([k, v]) => r[k] === v);
  const res = data => Promise.resolve({ data, error: null });
  const err = msg => Promise.resolve({ data: null, error: { message: msg } });

  function from(t) {
    return {
      select: () => res(db.t[t].map(r => ({ ...r }))),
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
        return { match(m) { const out = []; db.t[t] = db.t[t].map(r => { if (!match(r, m)) return r; const n = { ...r, ...patch, ...(t === 'matches' ? { updated_at: now() } : {}) }; out.push(n); emit(t, 'UPDATE', n, r); return n; }); save(); return { select: () => res(out) }; } };
      },
      delete() {
        return { match(m) { const gone = db.t[t].filter(r => match(r, m)); db.t[t] = db.t[t].filter(r => !match(r, m)); save(); gone.forEach(r => emit(t, 'DELETE', {}, r)); return res(null); } };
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
    signOut() { db.session = null; save(); this.fire(); return res({}); },
  };

  function rpc(fn, a) {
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
    return err('rpc desconocida ' + fn);
  }

  window.supabase = {
    createClient: () => ({
      auth, from, rpc,
      channel: () => { const ch = { on(_e, f, cb) { handlers.push({ table: f.table, cb }); return ch; }, subscribe(st) { st && setTimeout(() => st('SUBSCRIBED'), 0); return ch; } }; return ch; },
      removeChannel() {},
      storage: { from: () => ({ upload: () => res({}), getPublicUrl: () => ({ data: { publicUrl: '' } }) }) },
    }),
  };
  window.__fakeDb = () => db;
  window.__fakeKey = K;
})();
