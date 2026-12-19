import { functionUrl } from '../lib/supabase.js';

const root = document.getElementById('approve');
const q = new URLSearchParams(location.search);
const id = q.get('r') || '';
const token = q.get('t') || '';
const choice = q.get('d') === 'no' ? false : true;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const T = {
  title: 'طلب دخول إلى الإدارة',
  from: 'المتصفح', ip: 'العنوان', where: 'الموقع', at: 'الوقت',
  yes: 'نعم، أوافق', no: 'لا، ارفض',
  done: 'تمت الموافقة. عد إلى المتصفح الذي طلب الدخول.',
  refused: 'تم رفض الطلب.',
  expired: 'انتهى هذا الطلب.',
  handled: 'سبق البتّ في هذا الطلب.',
  invalid: 'الرابط غير صالح.',
  error: 'تعذر تنفيذ الإجراء. حاول مرة أخرى.',
};

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const show = (html) => { root.innerHTML = `<div class="screen no-nav adm"><div class="adm-center"><section class="card adm-denied">${html}</section></div></div>`; };

const call = async (body) => {
  const res = await fetch(functionUrl('admin-gate'), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
};

async function main() {
  if (!UUID.test(id) || !token) return show(`<h1>${T.invalid}</h1>`);
  const { data } = await call({ action: 'info', id, t: token });
  if (data.status === 'expired') return show(`<h1>${T.expired}</h1>`);
  if (data.status !== 'pending') return show(`<h1>${data.status && data.status !== 'gone' ? T.handled : T.invalid}</h1>`);

  const when = data.at ? new Date(data.at).toLocaleString('ar-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' }) : '—';
  const label = choice ? T.yes : T.no;
  show(`<h1>${T.title}</h1>
    <dl class="info-list">
      <div><dt>${T.from}</dt><dd dir="ltr">${esc(data.device || '—')}</dd></div>
      <div><dt>${T.ip}</dt><dd dir="ltr">${esc(data.ip || '—')}</dd></div>
      <div><dt>${T.where}</dt><dd>${esc(data.where || '—')}</dd></div>
      <div><dt>${T.at}</dt><dd>${esc(when)}</dd></div>
    </dl>
    <p class="status err" id="msg" role="status"></p>
    <button class="btn ${choice ? 'btn-primary' : ''} btn-block" type="button" id="go">${label}</button>`);

  const btn = document.getElementById('go');
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    const r = await call({ action: 'decide', id, t: token, ok: choice }).catch(() => null);
    if (!r || r.status >= 400 || r.data.status === 'gone') {
      document.getElementById('msg').textContent = T.error;
      btn.disabled = false;
      return;
    }
    show(`<h1>${choice ? T.done : T.refused}</h1>`);
  });
}

main().catch(() => show(`<h1>${T.error}</h1>`));
