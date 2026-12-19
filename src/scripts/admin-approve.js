import { createClient } from '@supabase/supabase-js';
import { configuration } from '../lib/supabase.js';

const root = document.getElementById('approve');
const id = new URLSearchParams(location.search).get('r') || '';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const T = {
  title: 'طلب دخول إلى الإدارة',
  from: 'الجهاز', ip: 'العنوان', at: 'الوقت',
  yes: 'موافق', no: 'رفض',
  done: 'تمت الموافقة. عد إلى المتصفح الذي طلب الدخول.',
  refused: 'تم رفض الطلب.',
  expired: 'انتهى هذا الطلب.',
  handled: 'سبق البتّ في هذا الطلب.',
  denied: 'لا تملك صلاحية هذه الصفحة.',
  error: 'تعذر تنفيذ الإجراء. حاول مرة أخرى.',
};

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const show = (html) => { root.innerHTML = `<div class="screen no-nav adm"><div class="adm-center"><section class="card adm-denied">${html}</section></div></div>`; };

async function main() {
  if (!UUID.test(id)) return show(`<h1>${T.denied}</h1>`);
  const client = createClient(configuration.url, configuration.key, { auth: { flowType: 'implicit', detectSessionInUrl: true, persistSession: true } });
  await client.auth.getSession();
  history.replaceState(null, '', location.pathname + `?r=${id}`);

  const { data, error } = await client.rpc('admin_request_info', { p_id: id });
  const info = Array.isArray(data) ? data[0] : null;
  if (error || !info) return show(`<h1>${T.denied}</h1>`);
  if (info.expired) return show(`<h1>${T.expired}</h1>`);
  if (info.status !== 'pending') return show(`<h1>${T.handled}</h1>`);

  const when = new Date(info.created_at).toLocaleString('ar-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' });
  show(`<h1>${T.title}</h1>
    <dl class="info-list">
      <div><dt>${T.from}</dt><dd dir="ltr">${esc(info.ua || '—')}</dd></div>
      <div><dt>${T.ip}</dt><dd dir="ltr">${esc(info.ip || '—')}</dd></div>
      <div><dt>${T.at}</dt><dd>${esc(when)}</dd></div>
    </dl>
    <p class="status err" id="msg" role="status"></p>
    <button class="btn btn-primary btn-block" type="button" id="yes">${T.yes}</button>
    <button class="btn btn-block" type="button" id="no">${T.no}</button>`);

  const decide = async (ok) => {
    document.getElementById('yes').disabled = true;
    document.getElementById('no').disabled = true;
    const res = await client.rpc('admin_decide', { p_id: id, p_ok: ok });
    if (res.error || !res.data) {
      document.getElementById('msg').textContent = T.error;
      document.getElementById('yes').disabled = false;
      document.getElementById('no').disabled = false;
      return;
    }
    show(`<h1>${ok ? T.done : T.refused}</h1>`);
  };
  document.getElementById('yes').addEventListener('click', () => decide(true));
  document.getElementById('no').addEventListener('click', () => decide(false));
}

main().catch(() => show(`<h1>${T.error}</h1>`));
