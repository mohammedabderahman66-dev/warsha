import { copy } from '../../data/copy.js';
import { getSupabaseClient, enabledProviders } from '../../lib/supabase.js';
import { icon } from './icons.js';

const L = copy.login;
const MARK = 'M5 7l3.5 11L12 11l3.5 7L19 7';

const PROVIDER_ICONS = {
  google: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.56-5.17 3.56-8.81Z"/><path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.88-3A7.2 7.2 0 0 1 5.36 14.3H1.4v3.1A12 12 0 0 0 12 24Z"/><path fill="#FBBC05" d="M5.36 14.32a7.2 7.2 0 0 1 0-4.64v-3.1H1.4a12 12 0 0 0 0 10.84l3.96-3.1Z"/><path fill="#EA4335" d="M12 4.77c1.76 0 3.34.6 4.58 1.79l3.43-3.43A11.5 11.5 0 0 0 12 0 12 12 0 0 0 1.4 6.58l3.96 3.1A7.2 7.2 0 0 1 12 4.77Z"/></svg>',
  github: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="currentColor"><path d="M12 .5A11.5 11.5 0 0 0 .5 12c0 5.08 3.29 9.39 7.86 10.92.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.58.23 2.75.11 3.04.74.81 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.73 18.27.5 12 .5Z"/></svg>',
};

PROVIDER_ICONS.azure = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="#F25022" d="M2 2h9.5v9.5H2z"/><path fill="#7FBA00" d="M12.5 2H22v9.5h-9.5z"/><path fill="#00A4EF" d="M2 12.5h9.5V22H2z"/><path fill="#FFB900" d="M12.5 12.5H22V22h-9.5z"/></svg>';
PROVIDER_ICONS.twitter = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="currentColor"><path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.65l-5.21-6.82-5.97 6.82H1.68l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-6.23Zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64Z"/></svg>';
const BADGES = { discord: ['#5865F2', 'D'], facebook: ['#1877F2', 'f'], apple: ['#8a8a8a', 'A'], gitlab: ['#FC6D26', 'G'], linkedin_oidc: ['#0A66C2', 'in'] };
const providerIcon = (name) => PROVIDER_ICONS[name] || (BADGES[name] ? `<span class="prov-badge" style="background:${BADGES[name][0]}" aria-hidden="true">${BADGES[name][1]}</span>` : '');

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));


export function loginScreen(mode, opts = {}) {
  const admin = Boolean(opts.admin);
  const signup = !admin && mode === 'signup';
  const other = signup ? '#/login' : '#/login?mode=signup';
  return `
  <div class="gate">
    <header class="gate-top">
      <a class="logo" href="${admin ? opts.home : '#/'}"><span class="logo-mark"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${MARK}"/></svg></span>${copy.brand} <small>${admin ? 'Admin' : copy.brandEn}</small></a>
    </header>
    <section class="gate-card">
      <div class="gate-body">
        <form id="gate-form" novalidate>
          <h1>${admin ? L.adminTitle : signup ? L.signupTitle : L.title}</h1>
          <p class="gate-sub">${admin ? L.adminSubtitle : signup ? L.signupSubtitle : L.subtitle}</p>
          <div class="gate-providers" id="gate-providers"></div>
          <div class="gate-or" id="gate-or" hidden><span>${L.or}</span></div>
          <div class="gate-field">
            <label class="lbl" for="gate-email">${L.email}</label>
            <input id="gate-email" name="email" type="email" inputmode="email" autocomplete="email" dir="ltr" placeholder="${L.placeholder}" required>
          </div>
          <p class="status err" id="gate-msg" role="status"></p>
          <button class="btn btn-primary btn-block" type="submit" id="gate-submit"><span>${L.next}</span>${icon('arrow')}</button>
        </form>
        <div id="gate-sent" hidden>
          <h1>${L.sentTitle}</h1>
          <p class="gate-sub" id="gate-sent-text"></p>
          <form id="gate-code-form" class="gate-code" novalidate>
            <label class="lbl" for="gate-code">${L.codeLabel}</label>
            <input id="gate-code" name="code" type="text" inputmode="numeric" autocomplete="one-time-code" dir="ltr" maxlength="10" placeholder="${L.codePlaceholder}">
            <p class="status err" id="gate-code-msg" role="status"></p>
            <button class="btn btn-primary btn-block" type="submit" id="gate-code-submit"><span>${L.verify}</span></button>
          </form>
          <p class="status ok" id="gate-sent-msg" role="status"></p>
          <div class="stack">
            <button class="btn btn-block" type="button" id="gate-resend">${L.resend}</button>
            <button class="btn-text" type="button" id="gate-change">${L.change}</button>
          </div>
        </div>
      </div>
      ${admin ? '' : `<footer class="gate-foot">${signup ? L.haveAccount : L.noAccount} <a href="${other}">${signup ? L.signIn : L.create}</a></footer>`}
    </section>
    <p class="gate-note">${admin ? L.adminNote : L.note}</p>
  </div>`;
}

export async function initLogin(mode, opts = {}) {
  const signup = mode === 'signup';
  const form = document.getElementById('gate-form');
  if (!form) return;
  const input = document.getElementById('gate-email');
  const msg = document.getElementById('gate-msg');
  const submit = document.getElementById('gate-submit');
  const sent = document.getElementById('gate-sent');
  let email = '';

  const send = async () => {
    const client = await getSupabaseClient();
    try { sessionStorage.setItem('warsha:return', '#/'); } catch { /* ignore */ }
    const { error } = await client.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: signup, emailRedirectTo: location.origin + location.pathname },
    });
    if (error) throw error;
  };
  const failure = (error) => {
    const m = String(error?.message || '').toLowerCase();
    if (m.includes('signups not allowed') || m.includes('not allowed for otp')) return L.noUser;
    if (error?.status === 429 || m.includes('rate limit') || m.includes('after') || m.includes('seconds')) return L.rate;
    return L.failed;
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    msg.textContent = '';
    email = input.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { msg.textContent = L.invalid; input.focus(); return; }
    submit.disabled = true;
    submit.firstElementChild.textContent = L.sending;
    try {
      await send();
      document.getElementById('gate-sent-text').textContent = L.sentText(email);
      form.hidden = true;
      sent.hidden = false;
      document.getElementById('gate-resend').focus();
    } catch (error) {
      msg.textContent = failure(error);
    } finally {
      submit.disabled = false;
      submit.firstElementChild.textContent = L.next;
    }
  });

  document.getElementById('gate-resend').addEventListener('click', async (event) => {
    const note = document.getElementById('gate-sent-msg');
    note.className = 'status'; note.textContent = '';
    event.currentTarget.disabled = true;
    try { await send(); note.className = 'status ok'; note.textContent = L.resent; } catch (error) { note.className = 'status err'; note.textContent = failure(error); }
    event.currentTarget.disabled = false;
  });
  document.getElementById('gate-code-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const codeMsg = document.getElementById('gate-code-msg');
    const button = document.getElementById('gate-code-submit');
    const token = document.getElementById('gate-code').value.replace(/\s+/g, '');
    codeMsg.textContent = '';
    if (!/^\d{6,10}$/.test(token)) { codeMsg.textContent = L.codeFormat; return; }
    button.disabled = true;
    try {
      const client = await getSupabaseClient();
      let result = await client.auth.verifyOtp({ email, token, type: 'email' });
      if (result.error) result = await client.auth.verifyOtp({ email, token, type: 'signup' });
      if (result.error) throw result.error;
      history.replaceState(null, '', location.pathname + (opts.admin ? '' : '#/'));
      location.reload();
    } catch {
      codeMsg.textContent = L.codeInvalid;
      button.disabled = false;
    }
  });
  document.getElementById('gate-change').addEventListener('click', () => { sent.hidden = true; form.hidden = false; input.focus(); });

  const providers = await enabledProviders();
  const box = document.getElementById('gate-providers');
  if (providers.length && box) {
    box.innerHTML = providers.map((p) => `<button class="prov" type="button" data-oauth="${p}">${providerIcon(p)}<span>${esc(L.provider[p])}</span></button>`).join('');
    document.getElementById('gate-or').hidden = false;
  }
}
