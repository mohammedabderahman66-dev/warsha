import { createClient } from 'npm:@supabase/supabase-js@2';

const SITE = 'https://mohammedabderahman66-dev.github.io/warsha/';
const ORIGIN = 'https://mohammedabderahman66-dev.github.io';
const url = Deno.env.get('SUPABASE_URL')!;
const service = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const anon = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { auth: { persistSession: false, flowType: 'implicit' } });

const cors = {
  'Access-Control-Allow-Origin': ORIGIN,
  'Access-Control-Allow-Headers': 'content-type, apikey, authorization',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Vary': 'Origin',
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function sha256(text: string) {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function adminEmail(): Promise<string | null> {
  const { data } = await service.from('admin_users').select('user_id').limit(1).maybeSingle();
  if (!data) return null;
  const { data: user } = await service.auth.admin.getUserById(data.user_id);
  return user?.user?.email ?? null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') return reply({ error: 'method' }, 405);

  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch { return reply({ error: 'bad_request' }, 400); }

  if (body.action === 'request') {
    await service.from('admin_requests').delete().lt('expires_at', new Date(Date.now() - 3600_000).toISOString());
    const since = new Date(Date.now() - 60_000).toISOString();
    const { data: recent } = await service.from('admin_requests').select('id').gt('created_at', since).limit(1);
    if (recent?.length) return reply({ error: 'wait' }, 429);

    const email = await adminEmail();
    if (!email) return reply({ error: 'unavailable' }, 500);

    const poll = randomToken();
    const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim().slice(0, 64);
    const ua = (req.headers.get('user-agent') || '').slice(0, 200);
    const { data: row, error } = await service.from('admin_requests')
      .insert({ poll_hash: await sha256(poll), ua, ip })
      .select('id').single();
    if (error || !row) return reply({ error: 'unavailable' }, 500);

    const sent = await anon.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false, emailRedirectTo: `${SITE}admin/approve/?r=${row.id}` },
    });
    if (sent.error) {
      await service.from('admin_requests').delete().eq('id', row.id);
      return reply({ error: 'mail' }, 502);
    }
    return reply({ id: row.id, poll });
  }

  if (body.action === 'poll') {
    const id = String(body.id || '');
    const poll = String(body.poll || '');
    if (!UUID.test(id) || poll.length < 20) return reply({ status: 'gone' }, 404);
    const { data: row } = await service.from('admin_requests').select('poll_hash,status,expires_at').eq('id', id).maybeSingle();
    if (!row || row.poll_hash !== await sha256(poll)) return reply({ status: 'gone' }, 404);
    if (new Date(row.expires_at).getTime() <= Date.now() && row.status !== 'used') return reply({ status: 'expired' });
    if (row.status !== 'approved') return reply({ status: row.status });

    const { data: taken } = await service.from('admin_requests')
      .update({ status: 'used' }).eq('id', id).eq('status', 'approved').select('id');
    if (!taken?.length) return reply({ status: 'used' });
    const email = await adminEmail();
    if (!email) return reply({ status: 'gone' }, 500);
    const { data: link, error } = await service.auth.admin.generateLink({ type: 'magiclink', email });
    if (error || !link?.properties?.hashed_token) return reply({ status: 'gone' }, 500);
    return reply({ status: 'approved', token_hash: link.properties.hashed_token });
  }

  return reply({ error: 'bad_request' }, 400);
});
