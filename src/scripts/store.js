import { copy } from '../data/copy.js';
import { getSupabaseClient, publicQuery, safeImageUrl } from '../lib/supabase.js';
import { icon } from './store/icons.js';
import { loginScreen, initLogin } from './store/gate.js';
import { BASE, GROUPS, peekApps, loadApps, favs, dls, recent, clearLocal } from './store/data.js';

const view = document.getElementById('view');
const nav = document.getElementById('nav');
const overlay = document.getElementById('overlay');
const toastEl = document.getElementById('toast');
const splash = document.getElementById('splash');
const OWNER_LINKS = { github: 'https://github.com/mohammedabderahman66-dev', support: 'mailto:mohammedabderahman66@gmail.com' };

let apps = peekApps();
const byId = (id) => apps.find((a) => a.id === id);

/* ---------- helpers ---------- */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dateText = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('ar-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });
};
const ago = (iso) => {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (!(s > 60)) return copy.time.now;
  const m = Math.floor(s / 60);
  if (m < 60) return copy.time.minutes(m);
  const h = Math.floor(m / 60);
  if (h < 24) return copy.time.hours(h);
  const d = Math.floor(h / 24);
  return d <= 30 ? copy.time.days(d) : dateText(iso);
};
const sizeText = (b) => (b ? copy.mb(b / 1048576) : '—');
const groupIcon = { games: 'games', apps: 'apps', tools: 'gear' };
const count = (g) => apps.filter((a) => a.category === g).length;

function toast(msg) {
  toastEl.textContent = msg;
  toastEl.hidden = false;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => { toastEl.hidden = true; }, 2600);
}

const appIcon = (a, lg = false) => (a.icon
  ? `<img class="app-icon${lg ? ' lg' : ''}" src="${esc(a.icon)}" alt="" width="${lg ? 96 : 56}" height="${lg ? 96 : 56}" loading="lazy">`
  : `<span class="app-icon${lg ? ' lg' : ''}" aria-hidden="true">${esc(a.name.trim()[0] || '؟')}</span>`);

const appRow = (a, extra = '', sub = a.short) => `
  <div class="card app-row">
    <a class="main" href="#/app/${esc(a.id)}">${appIcon(a)}<span class="app-text"><span class="app-name">${esc(a.name)}</span><span class="app-sub">${esc(sub)}</span></span></a>${extra}
  </div>`;

const topbar = (title, { back = true, end = '' } = {}) => `
  <header class="topbar">${back ? `<button class="iconbtn back" type="button" data-back aria-label="${copy.back}">${icon('arrow')}</button>` : ''}<h1>${title}</h1>${end}</header>`;

const empty = (text, ic = 'info') => `<div class="empty">${icon(ic)}<p>${esc(text)}</p></div>`;

/* ---------- screens ---------- */
const screens = {
  home() {
    const cats = GROUPS.filter(count);
    const latest = apps.slice(0, 6);
    return `
      <header class="topbar home-bar">
        <a class="iconbtn" href="#/account" aria-label="${copy.account.title}">${icon('user')}</a>
        <a class="logo" href="#/"><span class="logo-mark">${icon('home').replace(/<path[^>]*\/>/, '<path d="M5 7l3.5 11L12 11l3.5 7L19 7"/>')}</span>${copy.brand} <small>${copy.brandEn}</small></a>
        <a class="iconbtn" href="#/notifications" aria-label="${copy.notifications.title}">${icon('bell')}</a>
      </header>
      <section class="banner">
        <span class="glow-lines" aria-hidden="true"></span>
        <h2>${copy.home.bannerTitle}</h2>
        <p>${copy.home.bannerText}</p>
      </section>
      ${cats.length > 1 ? `
      <div class="section-head"><h2>${copy.home.sections}</h2></div>
      <div class="cat-grid">${cats.map((g) => `
        <a class="card cat-tile" href="#/categories/${g}"><span class="ico">${icon(groupIcon[g])}</span>${copy.categories.list[g]}<small>${copy.categories.count(count(g))}</small></a>`).join('')}
      </div>` : ''}
      <div class="section-head"><h2>${copy.home.latest}</h2></div>
      <div class="stack">${latest.length ? latest.map((a) => appRow(a)).join('') : empty(copy.home.empty)}</div>`;
  },

  categories(group) {
    const live = GROUPS.filter(count);
    const g = GROUPS.includes(group) ? group : live.length === 1 ? live[0] : 'all';
    const chips = ['all', ...GROUPS.filter(count)].map((x) => `<button class="chip" type="button" data-cat="${x}" aria-pressed="${x === g}">${x === 'all' ? copy.categories.all : copy.categories.list[x]}</button>`).join('');
    let body;
    if (g === 'all') {
      body = GROUPS.filter(count).map((x) => `
        <a class="card cat-row" href="#/categories/${x}"><span class="ico">${icon(groupIcon[x])}</span><span class="grow"><b>${copy.categories.list[x]}</b><small>${copy.categories.count(count(x))}</small></span>${icon('back', 'chev')}</a>`).join('');
    } else {
      const list = apps.filter((a) => a.category === g);
      body = list.length ? list.map((a) => appRow(a)).join('') : empty(copy.categories.empty);
    }
    return `${topbar(copy.categories.title, { back: false })}${live.length > 1 ? `<div class="chips" role="group">${chips}</div>` : ''}<div class="stack">${body}</div>`;
  },

  search(_, q) {
    const term = (q.get('q') || '').trim();
    const rec = recent.all();
    let body;
    if (term) {
      const t = term.toLowerCase();
      const hits = apps.filter((a) => `${a.name} ${a.desc}`.toLowerCase().includes(t));
      body = hits.length ? `<div class="stack">${hits.map((a) => appRow(a)).join('')}</div>` : empty(copy.search.none(term), 'search');
    } else {
      body = `${rec.length ? `<div class="section-head"><h2>${copy.search.recent}</h2><button class="btn-text btn" type="button" data-clear-recent>${copy.search.clear}</button></div>
        <div class="tag-list">${rec.map((r) => `<a class="tag" href="#/search?q=${encodeURIComponent(r)}">${esc(r)}</a>`).join('')}</div>` : `<p class="status">${copy.search.hint}</p>`}
`;
    }
    return `${topbar(copy.search.title, { back: false })}
      <form class="searchbox" data-search role="search">${icon('search')}<input type="search" name="q" value="${esc(term)}" placeholder="${copy.search.placeholder}" aria-label="${copy.search.placeholder}" autocomplete="off" enterkeyhint="search"></form>
      <div style="margin-top:16px">${body}</div>`;
  },

  app(id, q) {
    const a = byId(id);
    if (!a) return `${topbar('')}${empty(copy.app.missing)}`;
    const tab = ['about', 'info', 'reviews'].includes(q.get('tab')) ? q.get('tab') : 'about';
    const fav = favs.has(a.id);
    const rating = a.rating ? a.rating.avg.toFixed(1).replace('.', '٫') : '—';
    const tabs = ['about', 'info', 'reviews'].map((t) => `<button class="tab" type="button" role="tab" data-tab="${t}" aria-selected="${t === tab}">${copy.app.tabs[t]}</button>`).join('');
    let panel = '';
    if (tab === 'about') {
      panel = `<p class="prose">${esc(a.desc)}</p>
        <h3 class="sub">${copy.app.installTitle}</h3>
        <ol class="steps">${copy.app.installSteps.map((s) => `<li>${s}</li>`).join('')}</ol>
        <p class="status">${copy.app.installNote}</p>`;
    } else if (tab === 'info') {
      panel = `<dl class="info-list">
        <div><dt>${copy.app.version}</dt><dd dir="ltr">${esc(a.version)}</dd></div>
        <div><dt>${copy.app.size}</dt><dd>${sizeText(a.size)}</dd></div>
        <div><dt>${copy.app.updated}</dt><dd>${dateText(a.updated)}</dd></div>
        <div><dt>${copy.app.rating}</dt><dd>${a.rating ? `${rating} (${a.rating.total})` : copy.app.noRating}</dd></div>
      </dl>${a.changelog ? `<h3 class="sub">${copy.app.whatsNew}</h3><p class="prose">${esc(a.changelog)}</p>` : ''}`;
    } else {
      panel = '<div id="rv"></div>';
    }
    const install = a.apkUrl
      ? `<a class="btn btn-primary btn-block" href="${esc(a.apkUrl)}" rel="noopener" data-install="${esc(a.id)}">${icon('download')}${copy.app.install}</a>`
      : `<span class="btn btn-block" aria-disabled="true">${copy.app.unavailable}</span>`;
    return `
      <header class="topbar"><button class="iconbtn back" type="button" data-back aria-label="${copy.back}">${icon('arrow')}</button><span class="spacer"></span>
        <button class="iconbtn" type="button" data-share aria-label="${copy.app.share}">${icon('share')}</button>
        <button class="iconbtn${fav ? ' is-on' : ''}" type="button" data-fav="${esc(a.id)}" aria-pressed="${fav}" aria-label="${fav ? copy.app.unfav : copy.app.fav}">${icon('heart')}</button></header>
      <section class="detail-head">${appIcon(a, true)}<h2>${esc(a.name)}</h2><p class="app-sub">${copy.categories.list[a.category] || ''}</p></section>
      <div class="card facts"><div><b>${rating}</b><span>${copy.app.rating}</span></div><div><b>${sizeText(a.size)}</b><span>${copy.app.size}</span></div><div><b dir="ltr">${esc(a.version)}</b><span>${copy.app.version}</span></div></div>
      <div class="install-bar">${install}</div>
      <div class="tabs" role="tablist">${tabs}</div>
      <section>${panel}</section>`;
  },

  downloads() {
    const list = dls.all().map((r) => ({ r, a: byId(r.id) })).filter((x) => x.a);
    return `${topbar(copy.downloads.title, { back: false })}<p class="status">${copy.downloads.note}</p>
      <div class="stack" style="margin-top:12px">${list.length ? list.map(({ r, a }) => appRow(a,
        `<a class="row-btn" href="${esc(a.apkUrl)}" data-install="${esc(a.id)}" aria-label="${copy.downloads.again}" title="${copy.downloads.again}">${icon('download')}</a>
         <button class="row-btn danger" type="button" data-dl-remove="${esc(a.id)}" aria-label="${copy.downloads.remove}" title="${copy.downloads.remove}">${icon('close')}</button>`,
        copy.downloads.at(dateText(r.at)))).join('') : empty(copy.downloads.empty, 'download')}</div>`;
  },

  favorites() {
    const list = favs.all().map((r) => ({ r, a: byId(r.id) })).filter((x) => x.a);
    return `${topbar(copy.favorites.title)}<div class="stack">${list.length ? list.map(({ r, a }) => appRow(a,
      `<button class="row-btn is-on" type="button" data-fav-remove="${esc(a.id)}" aria-label="${copy.favorites.remove}" title="${copy.favorites.remove}">${icon('heart')}</button>`,
      copy.favorites.added(dateText(r.at)))).join('') : empty(copy.favorites.empty, 'heart')}</div>`;
  },

  notifications() {
    const seen = new Map([...dls.all(), ...favs.all()].map((r) => [r.id, r.v]));
    const items = apps.filter((a) => seen.has(a.id) && seen.get(a.id) !== a.version);
    return `${topbar(copy.notifications.title)}<div class="stack">${items.length ? items.map((a) => `
      <a class="card notif" href="#/app/${esc(a.id)}"><span class="dot">${icon('bell')}</span><span class="grow" style="flex:1;display:grid"><b>${esc(copy.notifications.update(a.name))}</b><small>${ago(a.updated)}</small></span>${icon('back', 'chev')}</a>`).join('') : empty(copy.notifications.empty, 'bell')}</div>`;
  },

  login(_arg, qs) { return loginScreen(qs.get('mode') === 'signup' ? 'signup' : 'login'); },
  account() {
    return `${topbar(copy.account.title)}<div id="acct"></div>`;
  },

  settings() {
    const theme = localStorage.getItem('warsha:theme');
    const label = theme === 'light' ? copy.appearance.light : theme === 'auto' ? copy.appearance.auto.split(' ')[0] : copy.appearance.dark;
    const item = (ic, text, href, val = '') => `<a class="list-item" href="${href}">${icon(ic)}<span class="grow">${text}</span><small>${val}</small>${icon('back', 'chev')}</a>`;
    return `${topbar(copy.settings.title, { back: false })}
      <div class="card list">
        ${item('user', copy.account.title, '#/account')}
        ${item('moon', copy.settings.appearance, '#/appearance', label)}
        ${item('heart', copy.settings.favorites, '#/favorites')}
        ${item('bell', copy.settings.notifications, '#/notifications')}
        ${item('info', copy.settings.about, '#/about')}
        <a class="list-item" href="${OWNER_LINKS.support}">${icon('headset')}<span class="grow">${copy.settings.help}</span>${icon('back', 'chev')}</a>
        <button class="list-item" type="button" data-clear>${icon('close')}<span class="grow" style="color:var(--danger)">${copy.settings.clear}</span></button>
      </div>`;
  },

  appearance() {
    const cur = localStorage.getItem('warsha:theme') || 'dark';
    const opt = (v, text) => `<button class="list-item" type="button" role="radio" aria-checked="${cur === v}" data-theme="${v}"><span class="grow">${text}</span><span class="radio"></span></button>`;
    return `${topbar(copy.appearance.title)}<div class="card list" role="radiogroup">${opt('dark', copy.appearance.dark)}${opt('light', copy.appearance.light)}${opt('auto', copy.appearance.auto)}</div>`;
  },

  about() {
    return `${topbar(copy.about.title)}<section class="about-box">
      <span class="logo-mark" style="width:72px;height:72px;border-radius:20px"><svg viewBox="0 0 24 24" style="width:46px;height:46px"><path d="M5 7l3.5 11L12 11l3.5 7L19 7"/></svg></span>
      <h2>${copy.brand}</h2><small class="muted" dir="ltr">${copy.brandEn}</small>
      <p class="prose">${copy.about.text}</p><span class="chip">${copy.about.version}</span>
      <div class="chips" style="margin-top:8px"><a class="btn" href="${OWNER_LINKS.github}" target="_blank" rel="noopener">${icon('github')}${copy.about.links.github}</a>
      <a class="btn" href="${OWNER_LINKS.support}">${icon('headset')}${copy.about.support}</a></div></section>`;
  },
};

const activeTab = { login: 'home', home: 'home', app: 'home', account: 'home', favorites: 'settings', notifications: 'settings', categories: 'categories', search: 'search', downloads: 'downloads', settings: 'settings', appearance: 'settings', about: 'settings' };
const navItems = [['home', '#/', 'home'], ['categories', '#/categories', 'grid'], ['search', '#/search', 'search'], ['downloads', '#/downloads', 'download'], ['settings', '#/settings', 'gear']];
nav.innerHTML = navItems.map(([k, href, ic]) => `<a href="${href}" data-nav="${k}">${icon(ic)}<span>${copy.nav[k]}</span></a>`).join('');

/* ---------- router ---------- */
function route() {
  const [path, qs = ''] = (location.hash.replace(/^#/, '') || '/').split('?');
  const [name = 'home', arg] = path.split('/').filter(Boolean);
  const key = screens[name] ? name : 'home';
  const signedIn = hasStoredSession();
  if (key !== 'login' && !signedIn) return go('#/login', true);
  if (key === 'login' && signedIn) return go('#/', true);
  nav.hidden = key === 'login';
  view.innerHTML = `<div class="screen enter${key === 'login' ? ' no-nav' : ''}">${screens[key](arg, new URLSearchParams(qs))}</div>`;
  nav.querySelectorAll('a').forEach((a) => (a.dataset.nav === activeTab[key] ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  document.title = key === 'app' && byId(arg) ? `${byId(arg).name} | ${copy.brand}` : `${copy.brand} | ${copy.tagline}`;
  if (key === 'app') { track(arg); initReviews(byId(arg)); }
  if (key === 'account') initAccount();
  if (key === 'login') initLogin(qs.includes('mode=signup') ? 'signup' : 'login');
}

function go(hash, replace = false) {
  if (replace) location.replace(hash); else location.hash = hash;
}

function track() { window.scrollTo(0, 0); }

/* ---------- auth and reviews ---------- */
function hasStoredSession() {
  try { return Object.keys(localStorage).some((k) => /^sb-.*-auth-token$/.test(k)); } catch { return false; }
}

async function currentSession() {
  if (!hasStoredSession()) return null;
  const c = await getSupabaseClient();
  return (await c.auth.getSession()).data.session;
}

async function initReviews(a) {
  const box = document.getElementById('rv');
  if (!box || !a) return;
  box.innerHTML = `<div class="rating-big"><b id="rv-avg">—</b><span class="app-sub" id="rv-total"></span></div>
    <div id="rv-auth"></div><div class="section-head"><h2>${copy.reviews.comments}</h2></div><div class="stack" id="rv-list"><div class="skeleton"></div></div>`;

  const refreshSummary = async () => {
    try {
      const [r] = await publicQuery('project_rating', { select: 'average,total', project_id: `eq.${a.id}` });
      box.querySelector('#rv-avg').textContent = r ? Number(r.average).toFixed(1).replace('.', '٫') : '—';
      box.querySelector('#rv-total').textContent = r ? `(${r.total})` : copy.app.noRating;
    } catch { box.querySelector('#rv-total').textContent = copy.app.noRating; }
  };
  const loadComments = async () => {
    const list = box.querySelector('#rv-list');
    try {
      const rows = await publicQuery('comments', { select: 'id,body,created_at,profiles(display_name,avatar_url)', project_id: `eq.${a.id}`, status: 'eq.approved', order: 'created_at.desc', limit: '30' });
      list.innerHTML = rows.length ? rows.map((c) => `<article class="card comment"><header><b>${esc(c.profiles?.display_name || copy.reviews.user)}</b><time datetime="${esc(c.created_at)}">${ago(c.created_at)}</time></header><p class="prose">${esc(c.body)}</p></article>`).join('') : `<p class="status">${copy.reviews.none}</p>`;
    } catch { list.innerHTML = `<p class="status err">${copy.app.loadError}</p>`; }
  };
  const drawAuth = async () => {
    const holder = box.querySelector('#rv-auth');
    let session = null;
    try { session = await currentSession(); } catch { /* treat as signed out */ }
    if (!session) {
      holder.innerHTML = `<p class="prose">${copy.reviews.signIn}</p><a class="btn btn-primary" style="margin-top:10px" href="#/login">${copy.login.signIn}</a>`;
      return;
    }
    const client = await getSupabaseClient();
    const { data: mine } = await client.from('ratings').select('stars').eq('project_id', a.id).eq('user_id', session.user.id).maybeSingle();
    let stars = mine?.stars || 0;
    holder.innerHTML = `<div class="stars" role="radiogroup" aria-label="${copy.app.rating}">${[1, 2, 3, 4, 5].map((n) => `<button class="star${n <= stars ? ' is-on' : ''}" type="button" role="radio" aria-checked="${n === stars}" data-star="${n}" aria-label="${copy.reviews.stars(n)}">${icon('star')}</button>`).join('')}</div>
      <button class="btn" type="button" data-save-rating style="margin-top:10px">${copy.reviews.saveRating}</button>
      <form data-comment style="margin-top:18px"><label class="lbl" for="cbody">${copy.reviews.commentLabel}</label>
      <textarea id="cbody" maxlength="500" placeholder="${copy.reviews.commentPlaceholder}"></textarea>
      <button class="btn btn-primary" type="submit" style="margin-top:10px">${copy.reviews.send}</button></form><p class="status" id="rv-msg" role="status"></p>`;
    const msg = holder.querySelector('#rv-msg');
    holder.querySelectorAll('[data-star]').forEach((b) => b.addEventListener('click', () => {
      stars = Number(b.dataset.star);
      holder.querySelectorAll('[data-star]').forEach((x) => { const on = Number(x.dataset.star) <= stars; x.classList.toggle('is-on', on); x.setAttribute('aria-checked', String(Number(x.dataset.star) === stars)); });
    }));
    holder.querySelector('[data-save-rating]').addEventListener('click', async () => {
      msg.className = 'status'; msg.textContent = '';
      if (!stars) return;
      const res = mine || (await client.from('ratings').select('stars').eq('project_id', a.id).eq('user_id', session.user.id).maybeSingle()).data
        ? await client.from('ratings').update({ stars }).eq('project_id', a.id).eq('user_id', session.user.id)
        : await client.from('ratings').insert({ project_id: a.id, stars });
      if (res.error) { msg.className = 'status err'; msg.textContent = copy.reviews.ratingError; return; }
      msg.className = 'status ok'; msg.textContent = copy.reviews.ratingSaved; refreshSummary();
    });
    holder.querySelector('[data-comment]').addEventListener('submit', async (e) => {
      e.preventDefault();
      const body = holder.querySelector('#cbody').value.trim();
      msg.className = 'status';
      if (body.length < 2) { msg.textContent = copy.reviews.commentRequired; return; }
      const { error } = await client.from('comments').insert({ project_id: a.id, body });
      if (!error) { holder.querySelector('#cbody').value = ''; msg.className = 'status ok'; msg.textContent = copy.reviews.pending; return; }
      msg.className = 'status err';
      const m = error.message || '';
      msg.textContent = m.includes('comment_rate_limited') ? copy.reviews.rateLimited : m.includes('comment_daily_limit') ? copy.reviews.dailyLimit : copy.reviews.commentError;
    });
  };
  refreshSummary(); loadComments(); drawAuth();
}

async function initAccount() {
  const box = document.getElementById('acct');
  let session = null;
  try { session = await currentSession(); } catch { /* signed out */ }
  if (!session) {
    box.innerHTML = `<p class="prose">${copy.account.text}</p><a class="btn btn-primary btn-block" style="margin-top:12px" href="#/login">${copy.login.signIn}</a>`;
    return;
  }
  const u = session.user;
  const meta = u.user_metadata || {};
  const name = meta.full_name || meta.name || meta.user_name || (u.email || '').split('@')[0] || copy.reviews.user;
  const pic = safeImageUrl(meta.avatar_url || meta.picture || '');
  const avatar = pic
    ? `<img class="avatar" src="${esc(pic)}" alt="" width="72" height="72" referrerpolicy="no-referrer">`
    : `<span class="avatar" aria-hidden="true">${esc(name.trim()[0] || '؟')}</span>`;
  const row = (ic, text, href, n) => `<a class="list-item" href="${href}">${icon(ic)}<span class="grow">${text}</span>${n ? `<small>${n}</small>` : ''}${icon('back', 'chev')}</a>`;
  box.innerHTML = `
    <section class="profile">${avatar}<h2>${esc(name)}</h2><p dir="ltr">${esc(u.email || '')}</p></section>
    <div class="card list">
      ${row('heart', copy.settings.favorites, '#/favorites', favs.all().length)}
      ${row('download', copy.downloads.title, '#/downloads', dls.all().length)}
      ${row('bell', copy.settings.notifications, '#/notifications')}
    </div>
    <div class="card list" style="margin-top:12px"><button class="list-item" type="button" data-signout>${icon('close')}<span class="grow" style="color:var(--danger)">${copy.settings.signOut}</span></button></div>`;
}

async function oauth(provider, btn) {
  btn.disabled = true;
  try {
    sessionStorage.setItem('warsha:return', location.hash || '#/');
    const c = await getSupabaseClient();
    const { error } = await c.auth.signInWithOAuth({ provider, options: { redirectTo: location.origin + location.pathname, ...(provider === 'azure' ? { scopes: 'email' } : {}) } });
    if (error) throw error;
  } catch {
    btn.disabled = false;
    const msg = document.getElementById('rv-msg') || document.getElementById('gate-msg');
    if (msg) { msg.className = 'status err'; msg.textContent = copy.reviews.signInError; }
  }
}

/* ---------- overlays ---------- */
function openSheet(html) {
  overlay.innerHTML = `<div class="sheet-wrap" data-wrap><div class="sheet" role="dialog" aria-modal="true">${html}</div></div>`;
  overlay.querySelector('button, a')?.focus();
}
const closeSheet = () => { overlay.innerHTML = ''; };

/* ---------- events ---------- */
document.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-back],[data-cat],[data-tab],[data-fav],[data-fav-remove],[data-dl-remove],[data-install],[data-share],[data-oauth],[data-clear-recent],[data-clear],button[data-theme],[data-signout],[data-close],[data-wrap]');
  if (!t) { if (e.target.closest('a[href^="#/"]')) closeSheet(); return; }
  const d = t.dataset;
  if (t.hasAttribute('data-wrap')) { if (e.target === t) closeSheet(); return; }
  if ('close' in d) return closeSheet();
  if ('back' in d) return history.length > 1 ? history.back() : go('#/');
  if ('cat' in d) return go(d.cat === 'all' ? '#/categories' : `#/categories/${d.cat}`, true);
  if ('tab' in d) return go(`#/app/${location.hash.split('/')[2].split('?')[0]}?tab=${d.tab}`, true);
  if ('fav' in d) { const a = byId(d.fav); const on = favs.toggle(a); t.classList.toggle('is-on', on); t.setAttribute('aria-pressed', String(on)); return; }
  if ('favRemove' in d) { favs.remove(d.favRemove); return route(); }
  if ('dlRemove' in d) { dls.remove(d.dlRemove); return route(); }
  if ('install' in d) { const a = byId(d.install); if (a) dls.add(a); return; }
  if ('share' in d) {
    const data = { title: document.title, url: location.href };
    try { if (navigator.share) await navigator.share(data); else { await navigator.clipboard.writeText(location.href); toast(copy.app.copied); } } catch { /* cancelled */ }
    return;
  }
  if ('oauth' in d) return oauth(d.oauth, t);
  if ('clearRecent' in d) { recent.clear(); return route(); }
  if ('signout' in d) { try { await (await getSupabaseClient()).auth.signOut(); } catch { /* ignore */ } return route(); }
  if ('theme' in d) {
    localStorage.setItem('warsha:theme', d.theme);
    if (d.theme === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = d.theme;
    return route();
  }
  if ('clear' in d) {
    return openSheet(`<h2>${copy.settings.clear}</h2><p class="prose">${copy.settings.clearConfirm}</p>
      <button class="btn btn-danger" type="button" data-clear-ok>${copy.settings.confirm}</button><button class="btn" type="button" data-close>${copy.settings.cancel}</button>`);
  }
});
document.addEventListener('click', (e) => {
  if (!e.target.closest('[data-clear-ok]')) return;
  clearLocal(); closeSheet(); toast(copy.settings.clearDone); route();
});
document.addEventListener('submit', (e) => {
  const f = e.target.closest('[data-search]');
  if (!f) return;
  e.preventDefault();
  const q = new FormData(f).get('q').trim();
  if (q) recent.add(q);
  go(q ? `#/search?q=${encodeURIComponent(q)}` : '#/search', true);
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });
window.addEventListener('hashchange', () => { closeSheet(); route(); });

/* ---------- start ---------- */
async function boot() {
  if (new URLSearchParams(location.search).has('code')) {
    try { await (await getSupabaseClient()).auth.getSession(); } catch { /* ignore */ }
    const back = sessionStorage.getItem('warsha:return') || '#/';
    history.replaceState(null, '', location.pathname + back);
  }
  route();
  const seen = sessionStorage.getItem('warsha:splash');
  sessionStorage.setItem('warsha:splash', '1');
  setTimeout(() => { splash.classList.add('is-done'); setTimeout(() => splash.remove(), 450); }, seen ? 0 : 900);
  const { apps: fresh, live } = await loadApps();
  if (live) {
    apps = fresh;
    if (!document.activeElement?.matches?.('input, textarea')) route();
  }
}
boot();
