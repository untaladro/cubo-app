// Manda los avisos pendientes (tabla "avisos") a los celulares suscriptos, con Web Push.
// GET devuelve la clave pública (la usa el celu para suscribirse). POST (lo llama la base) manda lo pendiente.
// La clave VAPID sale de la clave de servicio del proyecto: no hay que guardar ningún secreto aparte.
// Si un día se rota la clave de servicio, cada uno vuelve a tocar "Activar avisos" una vez.
import webpush from 'npm:web-push@3.6.7';
import { createECDH, createHash } from 'node:crypto';
import { Buffer } from 'node:buffer';
import { createClient } from 'npm:@supabase/supabase-js@2';

const URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const seed = createHash('sha256').update('cubo-vapid:' + SERVICE).digest();
const ecdh = createECDH('prime256v1'); ecdh.setPrivateKey(seed);
const PUB = Buffer.from(ecdh.getPublicKey()).toString('base64url');
webpush.setVapidDetails('https://untaladro.github.io/cubo-app/', PUB, Buffer.from(seed).toString('base64url'));

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};
const out = (b: unknown) => new Response(JSON.stringify(b), { headers: { ...CORS, 'Content-Type': 'application/json' } });
type Aviso = { id: number; member_id: string; kind: string; title: string; body: string | null; url: string | null };

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method === 'GET') return out({ publicKey: PUB });
  // Espera un toque: si salen 8 pairings juntos, se mandan en una sola tanda.
  await new Promise(r => setTimeout(r, 2000));
  const svc = createClient(URL, SERVICE, { auth: { persistSession: false } });
  const { data: rows, error } = await svc.rpc('avisos_tomar');
  if (error) return out({ error: error.message });
  const list = (rows || []) as Aviso[];
  if (!list.length) return out({ sent: 0 });
  // Uno por persona y tipo: si hay varios, se juntan ("Falta tu firma (3)").
  const groups = new Map<string, Aviso[]>();
  for (const a of list) { const k = a.member_id + '|' + a.kind; groups.set(k, [...(groups.get(k) || []), a]); }
  const ids = [...new Set(list.map(a => a.member_id))];
  const { data: subs } = await svc.from('push_subs').select('*').in('member_id', ids);
  let sent = 0;
  const gone: string[] = [], codes: number[] = [];
  await Promise.all([...groups.values()].map(async g => {
    const a = g[0], n = g.length;
    const payload = JSON.stringify({
      title: n > 1 ? `${a.title} (${n})` : a.title,
      body: n > 1 ? g.map(x => x.body).filter(Boolean).join(' · ').slice(0, 220) : a.body,
      url: a.url || '', tag: a.kind,
    });
    for (const s of (subs || []).filter(s => s.member_id === a.member_id)) {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 6 * 3600, urgency: 'high' });
        sent++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode; codes.push(code || 0);
        if (code === 404 || code === 410) gone.push(s.endpoint); // celu que ya no existe o desactivó los avisos
      }
    }
  }));
  if (gone.length) await svc.from('push_subs').delete().in('endpoint', gone);
  return out({ sent, gone: gone.length, codes });
});
