// Ingreso con apodo + PIN. El PIN se verifica acá (en el servidor), con bloqueo tras 5 errores en 15 minutos.
// La contraseña real de Supabase es aleatoria y se renueva en cada ingreso: nadie puede probar PINs directo.
// Recibe { nick, pin } y devuelve { access_token, refresh_token } o { error }.
import { createClient } from 'npm:@supabase/supabase-js@2';

const URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ANON = Deno.env.get('SUPABASE_ANON_KEY') || SERVICE;
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const out = (body: unknown) => new Response(JSON.stringify(body), { headers: { ...CORS, 'Content-Type': 'application/json' } });
// Igual que en js/db.js.
const slug = (nick: string) => nick.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';
const email = (nick: string) => `${slug(nick)}@miembros.cubo.example.com`;
const rnd = () => Array.from(crypto.getRandomValues(new Uint8Array(24)), b => b.toString(16).padStart(2, '0')).join('');
const opts = { auth: { persistSession: false, autoRefreshToken: false } };

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return out({ error: 'Método no permitido' });
  let nick = '', pin = '';
  try { ({ nick, pin } = await req.json()); } catch { return out({ error: 'Pedido inválido' }); }
  nick = String(nick || '').trim(); pin = String(pin || '');
  if (!nick || nick.length > 30 || !/^[0-9]{4}$/.test(pin)) return out({ error: 'Apodo o PIN inválido' });

  const svc = createClient(URL, SERVICE, opts), anon = createClient(URL, ANON, opts);
  const mail = email(nick);
  const { data: r, error } = await svc.rpc('pin_login', { p_nick: nick, p_pin: pin, p_email: mail });
  if (error) return out({ error: 'No se pudo verificar el PIN, probá de nuevo' });
  if (r.res === 'bloqueado') return out({ error: 'Demasiados PIN errados: esperá 15 minutos' });
  if (r.res === 'mal') return out({ error: r.quedan > 0 ? `PIN incorrecto (te quedan ${r.quedan} intentos)` : 'PIN incorrecto: esperá 15 minutos' });

  const pass = rnd();
  let userId: string, userMail: string;
  if (r.res === 'nuevo') {
    const { data, error: e } = await svc.auth.admin.createUser({ email: mail, password: pass, email_confirm: true });
    if (e || !data.user) return out({ error: 'No se pudo crear la cuenta, probá de nuevo' });
    userId = data.user.id; userMail = mail;
    await svc.rpc('pin_save', { p_user: userId, p_pin: pin });
  } else {
    userId = r.user_id; userMail = r.email;
    const { error: e } = await svc.auth.admin.updateUserById(userId, { password: pass });
    if (e) return out({ error: 'No se pudo entrar, probá de nuevo' });
  }
  const { data: s, error: e2 } = await anon.auth.signInWithPassword({ email: userMail, password: pass });
  if (e2 || !s.session) return out({ error: 'No se pudo entrar, probá de nuevo' });
  return out({ access_token: s.session.access_token, refresh_token: s.session.refresh_token });
});
