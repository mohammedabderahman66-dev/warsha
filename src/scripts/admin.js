import { getSupabaseClient, safeImageUrl, functionUrl } from '../lib/supabase.js';
import { icon } from './store/icons.js';

const MARK = 'M5 7l3.5 11L12 11l3.5 7L19 7';
const BASE = document.querySelector('meta[name="warsha-base"]')?.content || '/';
const root = document.getElementById('admin');
const toastEl = document.getElementById('toast');
const MB = 1048576;
const CATS = { games: 'ألعاب', apps: 'تطبيقات', tools: 'أدوات' };
const COMMENT_STATES = { pending: 'بانتظار المراجعة', approved: 'معتمدة', hidden: 'مخفية' };

const T = {
  loading: 'جارٍ التحميل',
  denied: 'هذا الحساب غير مخوّل لإدارة ورشة.',
  deniedHint: 'سجّل الدخول بحساب آخر، أو اطلب من مالك الموقع إضافة هذا الحساب.',
  config: 'تعذر الاتصال بالخدمة. حاول مرة أخرى.',
  signOut: 'تسجيل الخروج', site: 'الموقع',
  stats: { apps: 'التطبيقات', published: 'المنشورة', pending: 'تنتظر المراجعة' },
  tabs: { apps: 'التطبيقات', comments: 'التعليقات' },
  add: 'إضافة تطبيق', edit: 'تعديل', publish: 'نشر', unpublish: 'إخفاء',
  published: 'منشور', draft: 'مسودة',
  noApps: 'لا توجد تطبيقات بعد.', noComments: 'لا توجد تعليقات في هذه القائمة.',
  formAdd: 'إضافة تطبيق', formEdit: 'تعديل التطبيق', back: 'رجوع',
  fields: {
    name: 'اسم التطبيق', id: 'المعرّف', idHint: 'أحرف إنجليزية صغيرة وأرقام وشرطات. لا يتغير بعد الحفظ.',
    category: 'التصنيف', package: 'اسم الحزمة', version: 'الإصدار', code: 'رقم الإصدار', size: 'الحجم (م.ب)',
    apk: 'رابط APK', apkHint: 'رابط مباشر يبدأ بـ https', icon: 'رابط الأيقونة', iconFile: 'أو ارفع صورة (PNG أو JPG أو WebP، حتى 5 م.ب)',
    accent: 'اللون الأساسي', description: 'الوصف', changelog: 'الجديد في هذا الإصدار', published: 'منشور في المتجر',
  },
  save: 'حفظ', cancel: 'إلغاء', saving: 'جارٍ الحفظ',
  saved: 'تم الحفظ.', saveError: 'تعذر الحفظ. راجع البيانات والصلاحيات.',
  idTaken: 'هذا المعرّف مستخدم لتطبيق آخر.', idInvalid: 'المعرّف: أحرف إنجليزية صغيرة وأرقام وشرطات فقط.',
  urlError: 'رابط APK والأيقونة يجب أن يبدأ بـ https.', imageError: 'اختر صورة صالحة لا يتجاوز حجمها 5 م.ب.',
  approve: 'اعتماد', hide: 'إخفاء', remove: 'حذف', confirmRemove: 'حذف هذا التعليق نهائيًا؟',
  actionError: 'تعذر تنفيذ الإجراء.', user: 'مستخدم',
  gate: { title: 'دخول الإدارة', text: 'اطلب الدخول، وتصل رسالة موافقة إلى المشرف.', request: 'طلب الدخول',
    waiting: 'أُرسل الطلب. بانتظار موافقة المشرف.', wait: 'انتظر دقيقة ثم حاول مرة أخرى.', sendFail: 'تعذر إرسال الطلب. حاول بعد قليل.',
    denied: 'رُفض الطلب.', expired: 'انتهى الطلب. اطلب الدخول من جديد.', failed: 'تعذر فتح الجلسة. اطلب الدخول من جديد.' },
};

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rel = (r) => (Array.isArray(r) ? r[0] : r);
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('ar-u-nu-latn', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
const httpsOnly = (v) => { try { const u = new URL(v); return u.protocol === 'https:' ? u.href : ''; } catch { return ''; } };
const PENCIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>';
const EYE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 6.2A10 10 0 0 1 12 6c6.5 0 10 6 10 6a17 17 0 0 1-3.2 3.9M6.3 7.7C3.6 9.5 2 12 2 12s3.5 6.5 10 6.5c1.5 0 2.9-.3 4.1-.9"/><path d="M9.9 9.9A3 3 0 0 0 14.1 14.1"/></svg>';
const LOGOUT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4H5v16h4"/><path d="M16 8l4 4-4 4M20 12H9"/></svg>';

let sb;
let toastTimer;
const state = { tab: 'apps', view: 'list', projects: [], editing: null, cstatus: 'pending', comments: [], pending: 0 };

function toast(message) {
  toastEl.textContent = message;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastEl.hidden = true; }, 3200);
}

const page = (html) => { root.innerHTML = `<div class="screen no-nav adm">${html}</div>`; };
const logo = `<a class="logo" href="${BASE}"><span class="logo-mark"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${MARK}"/></svg></span>ورشة <small>الإدارة</small></a>`;

/* ---------- الدخول ---------- */
const REQ_KEY = 'warsha:adm-req';

function showLogin(note = '') {
  page(`<div class="adm-center">${logo}
    <section class="card adm-denied">
      <h1>${T.gate.title}</h1><p class="gate-sub">${T.gate.text}</p>
      <p class="status" id="req-msg" role="status">${note}</p>
      <button class="btn btn-primary btn-block" type="button" id="req-btn">${T.gate.request}</button>
    </section></div>`);
  const btn = document.getElementById('req-btn');
  const msg = document.getElementById('req-msg');
  const stop = (text, err = true) => { msg.className = err ? 'status err' : 'status'; msg.textContent = text; btn.disabled = false; };
  const call = (payload) => fetch(functionUrl('admin-gate'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });

  let timer = null;
  const watch = (req) => {
    clearInterval(timer);
    btn.disabled = true;
    msg.className = 'status'; msg.textContent = T.gate.waiting;
    const until = Date.now() + 10 * 60_000;
    let busy = false;
    const finish = (text) => { clearInterval(timer); removeEventListener('visibilitychange', tick); removeEventListener('focus', tick); removeEventListener('pageshow', tick); sessionStorage.removeItem(REQ_KEY); if (text) stop(text); };
    const tick = async () => {
      if (busy) return;
      if (Date.now() > until) return finish(T.gate.expired);
      busy = true;
      try {
        let result;
        try { result = await (await call({ action: 'poll', id: req.id, poll: req.poll })).json(); } catch { return; }
        if (result.status === 'approved' && result.token_hash) {
          finish();
          const { error } = await sb.auth.verifyOtp({ token_hash: result.token_hash, type: 'magiclink' });
          if (error) return stop(T.gate.failed);
          return init();
        }
        if (result.status === 'denied') return finish(T.gate.denied);
        if (['expired', 'used', 'gone'].includes(result.status)) finish(T.gate.expired);
      } finally { busy = false; }
    };
    timer = setInterval(tick, 2000);
    addEventListener('visibilitychange', tick);
    addEventListener('focus', tick);
    addEventListener('pageshow', tick);
    tick();
  };

  btn.addEventListener('click', async () => {
    btn.disabled = true; msg.className = 'status'; msg.textContent = '';
    try {
      const response = await call({ action: 'request' });
      if (response.status === 429) return stop(T.gate.wait);
      const req = await response.json();
      if (!response.ok || !req.id) return stop(T.gate.sendFail);
      sessionStorage.setItem(REQ_KEY, JSON.stringify(req));
      watch(req);
    } catch { stop(T.gate.sendFail); }
  });

  try {
    const saved = JSON.parse(sessionStorage.getItem(REQ_KEY) || 'null');
    if (saved?.id && saved?.poll) watch(saved);
  } catch { /* no saved request */ }
}

function showDenied() {
  page(`<div class="adm-center">${logo}
    <div class="card adm-denied"><h1>${T.denied}</h1><p class="prose">${T.deniedHint}</p>
    <button class="btn btn-block" type="button" data-act="signout">${T.signOut}</button></div></div>`);
}

/* ---------- الأدوات ---------- */
function renderTools() {
  const published = state.projects.filter((p) => p.is_published).length;
  const body = state.view === 'form' ? formView() : state.tab === 'apps' ? appsView() : commentsView();
  page(`<header class="topbar">${logo}<span class="spacer"></span>
      <a class="iconbtn" href="${BASE}" aria-label="${T.site}">${icon('home')}</a>
      <button class="iconbtn" type="button" data-act="signout" aria-label="${T.signOut}">${LOGOUT}</button></header>
    ${state.view === 'form' ? '' : `<div class="adm-stats">
      <div class="card"><b>${state.projects.length}</b><span>${T.stats.apps}</span></div>
      <div class="card"><b>${published}</b><span>${T.stats.published}</span></div>
      <div class="card"><b>${state.pending}</b><span>${T.stats.pending}</span></div></div>
    <div class="tabs" role="tablist">
      <button class="tab" role="tab" type="button" data-act="tab" data-tab="apps" aria-selected="${state.tab === 'apps'}">${T.tabs.apps}</button>
      <button class="tab" role="tab" type="button" data-act="tab" data-tab="comments" aria-selected="${state.tab === 'comments'}">${T.tabs.comments}</button></div>`}
    ${body}`);
}

const iconOf = (p) => { const url = safeImageUrl(p.icon_url); return url ? `<img class="app-icon" src="${esc(url)}" alt="" width="56" height="56" loading="lazy">` : `<span class="app-icon" aria-hidden="true">${esc([...(p.name || '?')][0])}</span>`; };

function appsView() {
  const rows = state.projects.map((p) => `<div class="card app-row">
      <div class="main">${iconOf(p)}<div class="app-text"><span class="app-name">${esc(p.name)}</span>
        <span class="app-sub"><span class="adm-dot${p.is_published ? ' on' : ''}"></span>${p.is_published ? T.published : T.draft} · ${esc(p.version)} · ${CATS[p.category] || ''}</span></div></div>
      <button class="row-btn" type="button" data-act="toggle" data-id="${esc(p.id)}" aria-label="${p.is_published ? T.unpublish : T.publish}">${p.is_published ? EYE_OFF : EYE}</button>
      <button class="row-btn" type="button" data-act="edit" data-id="${esc(p.id)}" aria-label="${T.edit}">${PENCIL}</button></div>`).join('');
  return `<button class="btn btn-primary btn-block" type="button" data-act="add">${T.add}</button>
    <div class="stack adm-list">${rows || `<p class="empty">${T.noApps}</p>`}</div>`;
}

function commentsView() {
  const chips = Object.entries(COMMENT_STATES).map(([k, label]) => `<button class="chip" type="button" data-act="cstatus" data-s="${k}" aria-pressed="${state.cstatus === k}">${label}</button>`).join('');
  const cards = state.comments.map((c) => {
    const project = rel(c.projects); const profile = rel(c.profiles);
    const actions = [
      c.status !== 'approved' ? `<button class="btn btn-primary" type="button" data-act="cset" data-s="approved" data-id="${esc(c.id)}">${T.approve}</button>` : '',
      c.status !== 'hidden' ? `<button class="btn" type="button" data-act="cset" data-s="hidden" data-id="${esc(c.id)}">${T.hide}</button>` : '',
      `<button class="btn btn-danger" type="button" data-act="cdel" data-id="${esc(c.id)}">${T.remove}</button>`,
    ].join('');
    return `<article class="card comment"><header><b>${esc(c.author_name || profile?.display_name || T.user)}</b><span>${esc(project?.name || c.project_id)} · ${fmtDate(c.created_at)}</span></header>
      <p class="prose">${esc(c.body)}</p><div class="adm-actions">${actions}</div></article>`;
  }).join('');
  return `<div class="chips">${chips}</div><div class="stack">${cards || `<p class="empty">${T.noComments}</p>`}</div>`;
}

function formView() {
  const p = state.editing;
  const v = (k, d = '') => esc(p?.[k] ?? d);
  const cat = p?.category || 'tools';
  return `<header class="topbar"><button class="iconbtn back" type="button" data-act="back" aria-label="${T.back}">${icon('back')}</button><h1>${p ? T.formEdit : T.formAdd}</h1></header>
  <form id="project-form" class="stack adm-form" novalidate>
    <label class="fld"><span>${T.fields.name}</span><input name="name" required value="${v('name')}"></label>
    <label class="fld"><span>${T.fields.id}</span><input name="id" dir="ltr" required pattern="[a-z0-9-]{2,60}" value="${v('id')}" ${p ? 'readonly' : ''}><small>${T.fields.idHint}</small></label>
    <label class="fld"><span>${T.fields.category}</span><select name="category">${Object.entries(CATS).map(([k, l]) => `<option value="${k}"${k === cat ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
    <label class="fld"><span>${T.fields.package}</span><input name="package_name" dir="ltr" value="${v('package_name')}"></label>
    <div class="fld-grid">
      <label class="fld"><span>${T.fields.version}</span><input name="version" dir="ltr" required value="${v('version')}"></label>
      <label class="fld"><span>${T.fields.code}</span><input name="version_code" type="number" inputmode="numeric" min="1" required value="${v('version_code')}"></label></div>
    <label class="fld"><span>${T.fields.size}</span><input name="size_mb" type="number" inputmode="decimal" step="0.1" min="0" value="${p?.size_bytes ? (p.size_bytes / MB).toFixed(1) : ''}"></label>
    <label class="fld"><span>${T.fields.apk}</span><input name="apk_url" type="url" dir="ltr" inputmode="url" required value="${v('apk_url')}"><small>${T.fields.apkHint}</small></label>
    <label class="fld"><span>${T.fields.icon}</span><input name="icon_url" type="url" dir="ltr" inputmode="url" value="${v('icon_url')}"></label>
    <label class="fld"><span>${T.fields.iconFile}</span><input name="icon_file" type="file" accept="image/png,image/jpeg,image/webp,image/avif"></label>
    <label class="fld"><span>${T.fields.accent}</span><input name="accent" type="color" class="adm-color" value="${v('accent', '#ff8a1f')}"></label>
    <label class="fld"><span>${T.fields.description}</span><textarea name="description" rows="4">${v('description')}</textarea></label>
    <label class="fld"><span>${T.fields.changelog}</span><textarea name="changelog" rows="3">${v('changelog')}</textarea></label>
    <label class="adm-switch"><input name="is_published" type="checkbox" ${p ? (p.is_published ? 'checked' : '') : 'checked'}><span>${T.fields.published}</span></label>
    <p class="status" id="form-status" role="status"></p>
    <button class="btn btn-primary btn-block" type="submit">${T.save}</button>
    <button class="btn btn-block" type="button" data-act="back">${T.cancel}</button>
  </form>`;
}

/* ---------- البيانات ---------- */
async function loadProjects() {
  const { data, error } = await sb.from('projects')
    .select('id,name,category,package_name,version,version_code,size_bytes,apk_url,accent,icon_url,description,changelog,is_published,updated_at')
    .order('updated_at', { ascending: false });
  if (error) throw error;
  state.projects = data || [];
}
async function loadComments() {
  const { data, error } = await sb.from('comments')
    .select('id,project_id,body,status,created_at,author_name,profiles(display_name),projects(name)')
    .eq('status', state.cstatus).order('created_at', { ascending: false }).limit(100);
  if (error) throw error;
  state.comments = data || [];
}
async function loadPending() {
  const { count } = await sb.from('comments').select('id', { count: 'exact', head: true }).eq('status', 'pending');
  state.pending = count || 0;
}

async function uploadIcon(file, id) {
  if (!file || !file.size) return '';
  const ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/avif': 'avif' }[file.type];
  if (!ext || file.size > 5 * MB) throw new Error('invalid_image');
  const path = `${id}/${crypto.randomUUID()}.${ext}`;
  const { error } = await sb.storage.from('warsha-assets').upload(path, file, { cacheControl: '31536000', contentType: file.type, upsert: false });
  if (error) throw error;
  return safeImageUrl(sb.storage.from('warsha-assets').getPublicUrl(path).data.publicUrl);
}

async function saveProject(form) {
  const status = document.getElementById('form-status');
  const submit = form.querySelector('[type="submit"]');
  const fail = (message) => { status.className = 'status err'; status.textContent = message; };
  const f = new FormData(form);
  const id = String(f.get('id') || '').trim();
  const apk = httpsOnly(String(f.get('apk_url') || '').trim());
  const iconInput = String(f.get('icon_url') || '').trim();
  if (!/^[a-z0-9-]{2,60}$/.test(id)) return fail(T.idInvalid);
  if (!apk || (iconInput && !httpsOnly(iconInput))) return fail(T.urlError);
  submit.disabled = true; status.className = 'status'; status.textContent = T.saving;
  try {
    const uploaded = await uploadIcon(f.get('icon_file'), id);
    const payload = {
      id, name: String(f.get('name') || '').trim(), category: String(f.get('category') || 'tools'),
      package_name: String(f.get('package_name') || '').trim() || null,
      version: String(f.get('version') || '').trim(), version_code: Number(f.get('version_code')),
      size_bytes: Math.round(Number(f.get('size_mb') || 0) * MB), apk_url: apk,
      accent: String(f.get('accent') || '#ff8a1f'), icon_url: uploaded || safeImageUrl(iconInput) || (state.editing?.icon_url ?? null),
      description: String(f.get('description') || '').trim(), changelog: String(f.get('changelog') || '').trim(),
      is_published: f.get('is_published') === 'on',
    };
    if (state.editing) {
      const { error } = await sb.from('projects').update(payload).eq('id', id);
      if (error) throw error;
    } else {
      const exists = await sb.from('projects').select('id').eq('id', id).maybeSingle();
      if (exists.error) throw exists.error;
      if (exists.data) { submit.disabled = false; return fail(T.idTaken); }
      const { error } = await sb.from('projects').insert(payload);
      if (error) throw error;
    }
    await loadProjects();
    state.view = 'list'; state.editing = null; renderTools(); toast(T.saved);
  } catch (error) {
    fail(error.message === 'invalid_image' ? T.imageError : T.saveError);
    submit.disabled = false;
  }
}

async function run(task) {
  try { await task(); } catch { toast(T.actionError); }
}

async function onClick(event) {
  const oauth = event.target.closest('[data-oauth]');
  if (oauth) {
    oauth.disabled = true;
    const provider = oauth.dataset.oauth;
    const { error } = await sb.auth.signInWithOAuth({ provider, options: { redirectTo: location.origin + location.pathname, ...(provider === 'azure' ? { scopes: 'email' } : {}) } });
    if (error) { oauth.disabled = false; const m = document.getElementById('gate-msg'); if (m) m.textContent = T.config; }
    return;
  }
  const el = event.target.closest('[data-act]');
  if (!el) return;
  const { act, id, s, tab } = el.dataset;
  if (act === 'signout') { await sb.auth.signOut(); location.replace(BASE + 'admin/'); return; }
  if (act === 'tab') { state.tab = tab; if (tab === 'comments') await run(loadComments); return renderTools(); }
  if (act === 'add') { state.editing = null; state.view = 'form'; return renderTools(); }
  if (act === 'edit') { state.editing = state.projects.find((p) => p.id === id) || null; state.view = 'form'; return renderTools(); }
  if (act === 'back') { state.view = 'list'; state.editing = null; return renderTools(); }
  if (act === 'toggle') {
    const p = state.projects.find((x) => x.id === id);
    return run(async () => {
      const { error } = await sb.from('projects').update({ is_published: !p.is_published }).eq('id', id);
      if (error) throw error;
      p.is_published = !p.is_published; renderTools();
    });
  }
  if (act === 'cstatus') { state.cstatus = s; await run(loadComments); return renderTools(); }
  if (act === 'cset') {
    return run(async () => {
      const { error } = await sb.from('comments').update({ status: s }).eq('id', id);
      if (error) throw error;
      await Promise.all([loadComments(), loadPending()]); renderTools();
    });
  }
  if (act === 'cdel') {
    if (!window.confirm(T.confirmRemove)) return;
    return run(async () => {
      const { error } = await sb.from('comments').delete().eq('id', id);
      if (error) throw error;
      await Promise.all([loadComments(), loadPending()]); renderTools();
    });
  }
}

async function init() {
  root.innerHTML = `<div class="screen no-nav"><p class="empty">${T.loading}</p></div>`;
  try {
    sb = await getSupabaseClient();
    const { data: current } = await sb.auth.getSession();
    if (/[?&]code=/.test(location.search)) history.replaceState(null, '', location.pathname);
    const { data, error } = current.session ? await sb.auth.getUser() : { data: { user: null }, error: null };
    if (error || !data.user) return showLogin();
    const status = await sb.rpc('admin_status');
    if (status.error || status.data === 'none') return showDenied();
    if (status.data !== 'ok') { await sb.auth.signOut(); return showLogin(); }
    await Promise.all([loadProjects(), loadPending()]);
    renderTools();
  } catch {
    root.innerHTML = `<div class="screen no-nav"><p class="empty">${T.config}</p><button class="btn btn-block" type="button" onclick="location.reload()">إعادة المحاولة</button></div>`;
  }
}

document.addEventListener('click', onClick);
document.addEventListener('submit', (event) => {
  const form = event.target.closest('#project-form');
  if (form) { event.preventDefault(); saveProject(form); }
});
init();
