import { createClient } from 'npm:@supabase/supabase-js@2';

const SITE = 'https://mohammedabderahman66-dev.github.io/warsha/';
const ORIGIN = 'https://mohammedabderahman66-dev.github.io';
const url = Deno.env.get('SUPABASE_URL')!;
const resendKey = Deno.env.get('RESEND_API_KEY') || '';
const service = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

const cors = {
  'Access-Control-Allow-Origin': ORIGIN,
  'Access-Control-Allow-Headers': 'content-type, apikey, authorization',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Vary': 'Origin',
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function sha256(text: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

async function adminEmail(): Promise<string | null> {
  const { data } = await service.from('admin_users').select('user_id').limit(1).maybeSingle();
  if (!data) return null;
  const { data: user } = await service.auth.admin.getUserById(data.user_id);
  return user?.user?.email ?? null;
}

async function place(ip: string): Promise<string> {
  if (!ip) return '';
  try {
    const response = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}?fields=success,city,country`, { signal: AbortSignal.timeout(3000) });
    const data = await response.json();
    if (!data.success) return '';
    return [data.city, data.country].filter(Boolean).join('، ');
  } catch { return ''; }
}

function browser(ua: string) {
  const name = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox'
    : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'متصفح غير معروف';
  const os = /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Windows/.test(ua) ? 'Windows'
    : /Mac OS/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'نظام غير معروف';
  return `${name} على ${os}`;
}

function mail(info: { device: string; ip: string; where: string; when: string }, yes: string, no: string) {
  const row = (k: string, v: string) => v ? `<tr><td style="padding:6px 0;color:#777">${k}</td><td style="padding:6px 0;text-align:left" dir="ltr">${esc(v)}</td></tr>` : '';
  return `<div dir="rtl" style="font-family:Arial,sans-serif;max-width:420px;margin:auto;padding:16px">
<h2 style="margin:0 0 12px">طلب دخول إلى إدارة ورشة</h2>
<table style="width:100%;border-collapse:collapse;border-top:1px solid #ddd;border-bottom:1px solid #ddd;margin-bottom:18px">
${row('المتصفح', info.device)}${row('العنوان IP', info.ip)}${row('الموقع', info.where)}${row('الوقت', info.when)}
</table>
<p style="margin:0 0 12px">هل هذا أنت؟</p>
<a href="${yes}" style="display:inline-block;background:#ff8a1f;color:#1b0f00;padding:12px 28px;border-radius:10px;text-decoration:none;font-weight:bold;margin-left:8px">نعم</a>
<a href="${no}" style="display:inline-block;background:#eee;color:#222;padding:12px 28px;border-radius:10px;text-decoration:none;font-weight:bold">لا</a>
<p style="color:#888;font-size:13px;margin-top:18px">ينتهي الطلب بعد 10 دقائق. إن لم تطلب الدخول فاضغط «لا» أو تجاهل الرسالة.</p></div>`;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method === 'GET') return reply({ ok: true, mail: Boolean(resendKey) });
  if (req.method !== 'POST') return reply({ error: 'method' }, 405);

  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch { return reply({ error: 'bad_request' }, 400); }

  if (body.action === 'request') {
    if (!resendKey) return reply({ error: 'unconfigured' }, 500);
    await service.from('admin_requests').delete().lt('expires_at', new Date(Date.now() - 3600_000).toISOString());
    const since = new Date(Date.now() - 60_000).toISOString();
    const { data: recent } = await service.from('admin_requests').select('id').gt('created_at', since).limit(1);
    if (recent?.length) return reply({ error: 'wait' }, 429);

    const email = await adminEmail();
    if (!email) return reply({ error: 'unavailable' }, 500);

    const poll = randomToken();
    const approve = randomToken();
    const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim().slice(0, 64);
    const ua = (req.headers.get('user-agent') || '').slice(0, 200);
    const where = await place(ip);
    const { data: row, error } = await service.from('admin_requests')
      .insert({ poll_hash: await sha256(poll), approve_hash: await sha256(approve), ua, ip, location: where })
      .select('id, created_at').single();
    if (error || !row) return reply({ error: 'unavailable' }, 500);

    const link = (d: string) => `${SITE}admin/approve/?r=${row.id}&t=${approve}&d=${d}`;
    const when = new Date(row.created_at).toLocaleString('ar-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }) + ' UTC';
    const sent = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: 'ورشة <onboarding@resend.dev>',
        to: [email],
        subject: 'طلب دخول إلى إدارة ورشة',
        html: mail({ device: browser(ua), ip, where, when }, link('yes'), link('no')),
      }),
    });
    if (!sent.ok) {
      await service.from('admin_requests').delete().eq('id', row.id);
      return reply({ error: 'mail' }, 502);
    }
    return reply({ id: row.id, poll });
  }

  if (body.action === 'info' || body.action === 'decide') {
    const id = String(body.id || '');
    const token = String(body.t || '');
    if (!UUID.test(id) || token.length < 20) return reply({ status: 'gone' }, 404);
    const { data: row } = await service.from('admin_requests')
      .select('approve_hash,status,expires_at,ua,ip,location,created_at').eq('id', id).maybeSingle();
    if (!row || row.approve_hash !== await sha256(token)) return reply({ status: 'gone' }, 404);
    if (new Date(row.expires_at).getTime() <= Date.now()) return reply({ status: 'expired' });
    if (row.status !== 'pending') return reply({ status: row.status });
    if (body.action === 'info') {
      return reply({ status: 'pending', device: browser(row.ua || ''), ip: row.ip, where: row.location, at: row.created_at });
    }
    const next = body.ok === true ? 'approved' : 'denied';
    const { data: done } = await service.from('admin_requests')
      .update({ status: next }).eq('id', id).eq('status', 'pending').select('id');
    return reply({ status: done?.length ? next : 'gone' });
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
