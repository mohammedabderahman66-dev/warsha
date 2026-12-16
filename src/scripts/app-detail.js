import { getSupabaseClient, safeImageUrl } from '../lib/supabase.js';

const base = document.querySelector('meta[name="warsha-base"]')?.content || '/';
const params = new URLSearchParams(location.search);
const projectId = params.get('id');
const status = document.getElementById('page-status');
const view = document.getElementById('project-view');
const main = document.querySelector('.app-detail');
const text = {
  ar: {
    about: 'عن التطبيق', install: 'طريقة التثبيت', installSteps: ['اضغط زر التحميل وانتظر انتهاء التنزيل.', 'افتح ملف APK من إشعار التحميل أو من مجلد التنزيلات.', 'إذا طلب الهاتف ذلك، اسمح بالتثبيت من هذا المتصفح ثم اضغط تثبيت.'],
    rating: 'تقييم المستخدمين', comments: 'التعليقات', noComments: 'لا توجد تعليقات معتمدة بعد.',
    signIn: 'سجّل الدخول للتقييم وإضافة تعليق', google: 'المتابعة باستخدام Google', github: 'المتابعة باستخدام GitHub',
    commentLabel: 'اكتب تعليقك', commentPlaceholder: 'شارك ملاحظتك عن التطبيق', send: 'إرسال للمراجعة', pending: 'وصل تعليقك وسيظهر بعد مراجعته.',
    rate: 'احفظ التقييم', average: 'من 5', count: 'تقييم', missing: 'لم نعثر على هذا التطبيق أو أنه غير منشور.',
    commentRequired: 'اكتب تعليقك قبل الإرسال.',
    loadError: 'تعذّر تحميل التطبيق. تحقق من اتصالك ثم أعد المحاولة.', signInError: 'تعذّر تسجيل الدخول. حاول مرة أخرى.',
    rateError: 'تعذّر حفظ التقييم. حاول مرة أخرى.', commentError: 'تعذّر إرسال التعليق. حاول مرة أخرى.',
    rateLimited: 'أرسلت تعليقات كثيرة خلال وقت قصير. انتظر قليلًا ثم حاول مجددًا.', dailyLimit: 'وصلت إلى حد التعليقات اليومي. حاول غدًا.',
    size: 'الحجم', version: 'الإصدار', unknown: 'غير متاح', stars: (value) => `${value} من 5 نجوم`,
  },
  en: {
    about: 'About the app', install: 'How to install', installSteps: ['Tap Download and wait for the file to finish.', 'Open the APK from your download notification or Downloads folder.', 'If asked, allow installs from this browser, then tap Install.'],
    rating: 'User rating', comments: 'Comments', noComments: 'No approved comments yet.',
    signIn: 'Sign in to rate or comment', google: 'Continue with Google', github: 'Continue with GitHub',
    commentLabel: 'Write a comment', commentPlaceholder: 'Share a note about this app', send: 'Send for review', pending: 'Your comment was sent and will appear after review.',
    rate: 'Save rating', average: 'out of 5', count: 'ratings', missing: 'This app was not found or is not published.',
    commentRequired: 'Write a comment before sending it.',
    loadError: 'Could not load this app. Check your connection and try again.', signInError: 'Sign-in failed. Please try again.',
    rateError: 'Could not save your rating. Please try again.', commentError: 'Could not send your comment. Please try again.',
    rateLimited: 'You have posted comments too quickly. Wait a little and try again.', dailyLimit: 'You have reached today’s comment limit. Try again tomorrow.',
    size: 'Size', version: 'Version', unknown: 'Unavailable', stars: (value) => `${value} out of 5 stars`,
  },
};

let language = document.documentElement.lang === 'en' ? 'en' : 'ar';
let supabase;
let project;
let user;
let selectedStars = 0;

function copy() { return text[language]; }
function el(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value !== undefined) node.textContent = value;
  return node;
}
function setStatus(message, isError = false) {
  status.hidden = !message;
  status.textContent = message;
  status.classList.toggle('is-error', isError);
}
function sectionTitle(label) {
  return el('h2', 'detail-section-title', label);
}
function formatSize(bytes) {
  if (!Number(bytes)) return copy().unknown;
  return language === 'ar'
    ? `${(Number(bytes) / 1048576).toFixed(1).replace('.', '٫')} م.ب`
    : `${(Number(bytes) / 1048576).toFixed(1)} MB`;
}
function formatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(language === 'ar' ? 'ar' : 'en', { dateStyle: 'long', timeZone: 'UTC' }).format(date);
}
function safeHttps(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : '';
  } catch { return ''; }
}
function relation(row) { return Array.isArray(row) ? row[0] : row; }
function localizedError(error, fallback) {
  const message = String(error?.message || '');
  if (message.includes('comment_rate_limited')) return copy().rateLimited;
  if (message.includes('comment_daily_limit')) return copy().dailyLimit;
  return fallback;
}

function renderComment(comment) {
  const item = el('article', 'comment-item');
  const profile = relation(comment.profiles);
  const heading = el('div', 'comment-heading');
  const name = el('strong', 'comment-name', profile?.display_name || (language === 'ar' ? 'مستخدم' : 'User'));
  const date = el('time', 'comment-date', formatDate(comment.created_at));
  heading.append(name, date);
  const body = el('p', 'comment-body', comment.body || '');
  const avatarUrl = safeImageUrl(profile?.avatar_url);
  if (avatarUrl) {
    item.classList.add('has-avatar');
    const avatar = document.createElement('img');
    avatar.className = 'comment-avatar';
    avatar.src = avatarUrl;
    avatar.alt = '';
    avatar.width = 36;
    avatar.height = 36;
    avatar.loading = 'lazy';
    item.append(avatar);
  }
  item.append(heading, body);
  return item;
}

function renderRatingControls() {
  const ratingArea = document.getElementById('rating-controls');
  if (!ratingArea) return;
  ratingArea.replaceChildren();
  if (!user) {
    ratingArea.append(el('p', 'muted', copy().signIn));
    return;
  }
  const stars = el('div', 'star-picker');
  stars.setAttribute('role', 'group');
  stars.setAttribute('aria-label', copy().rating);
  for (let value = 1; value <= 5; value += 1) {
    const button = el('button', `star-button${value <= selectedStars ? ' is-selected' : ''}`);
    button.type = 'button';
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z" /></svg>';
    button.setAttribute('aria-label', copy().stars(value));
    button.setAttribute('aria-pressed', String(value === selectedStars));
    button.addEventListener('click', () => {
      selectedStars = value;
      renderRatingControls();
    });
    stars.append(button);
  }
  const save = el('button', 'button button-primary rating-save', copy().rate);
  save.type = 'button';
  save.disabled = !selectedStars;
  save.addEventListener('click', saveRating);
  ratingArea.append(stars, save);
}

function renderAuthControls() {
  const authArea = document.getElementById('auth-controls');
  if (!authArea) return;
  authArea.replaceChildren();
  if (user) {
    const label = el('p', 'signed-in-label', user.email || (language === 'ar' ? 'تم تسجيل الدخول' : 'Signed in'));
    authArea.append(label);
    return;
  }
  authArea.append(el('p', 'muted', copy().signIn));
  for (const [provider, label] of [['google', copy().google], ['github', copy().github]]) {
    const button = el('button', 'button button-secondary auth-button', label);
    button.type = 'button';
    button.addEventListener('click', () => signIn(provider));
    authArea.append(button);
  }
}

function renderProject(data, rating, comments, currentUserRating) {
  project = data;
  view.replaceChildren();
  const header = el('section', 'detail-hero');
  const iconWrap = el('div', 'detail-icon-wrap');
  const iconUrl = safeImageUrl(data.icon_url);
  if (iconUrl) {
    const icon = document.createElement('img');
    icon.src = iconUrl;
    icon.alt = '';
    icon.width = 80;
    icon.height = 80;
    icon.decoding = 'async';
    iconWrap.append(icon);
  } else {
    iconWrap.textContent = (data.name || data.id || 'و').slice(0, 1);
  }
  const identity = el('div', 'detail-identity');
  const title = el('h1', 'detail-title', data.name || data.id);
  title.dir = 'auto';
  const meta = el('p', 'detail-meta');
  const metaParts = [];
  if (data.version) metaParts.push(`${copy().version} ${data.version}`);
  if (data.size_bytes) metaParts.push(`${copy().size} ${formatSize(data.size_bytes)}`);
  if (data.updated_at) metaParts.push(formatDate(data.updated_at));
  meta.textContent = metaParts.join(' · ');
  identity.append(title, meta);
  header.append(iconWrap, identity);

  const download = document.createElement('a');
  download.className = 'button button-primary detail-download';
  download.textContent = language === 'ar' ? `تنزيل ${data.name || 'التطبيق'}` : `Download ${data.name || 'app'}`;
  download.href = safeHttps(data.apk_url) || '#';
  download.hidden = download.href === '#';

  const about = el('section', 'detail-section');
  about.append(sectionTitle(copy().about), el('p', 'detail-description', data.description || ''));
  if (data.changelog) {
    const changelogTitle = sectionTitle(language === 'ar' ? 'ما الجديد' : "What's new");
    about.append(changelogTitle, el('p', 'detail-description', data.changelog));
  }
  const install = el('section', 'detail-section');
  install.append(sectionTitle(copy().install));
  const steps = document.createElement('ol');
  steps.className = 'install-steps';
  copy().installSteps.forEach((step) => steps.append(el('li', '', step)));
  install.append(steps);

  const ratingSection = el('section', 'detail-section rating-section');
  ratingSection.append(sectionTitle(copy().rating));
  const ratingSummary = el('p', 'rating-summary', `${Number(rating?.average || 0).toFixed(1)} ${copy().average} · ${Number(rating?.total || 0)} ${copy().count}`);
  ratingSummary.dir = 'auto';
  const ratingControls = el('div', 'rating-controls');
  ratingControls.id = 'rating-controls';
  ratingSection.append(ratingSummary, ratingControls);

  const commentSection = el('section', 'detail-section comments-section');
  commentSection.append(sectionTitle(copy().comments));
  const authControls = el('div', 'auth-controls');
  authControls.id = 'auth-controls';
  commentSection.append(authControls);
  const form = document.createElement('form');
  form.className = 'comment-form';
  form.id = 'comment-form';
  form.hidden = !user;
  const label = el('label', '', copy().commentLabel);
  label.htmlFor = 'comment-body';
  const textarea = document.createElement('textarea');
  textarea.id = 'comment-body';
  textarea.name = 'body';
  textarea.required = true;
  textarea.maxLength = 3000;
  textarea.rows = 4;
  textarea.placeholder = copy().commentPlaceholder;
  textarea.setAttribute('aria-describedby', 'comment-status');
  const submit = el('button', 'button button-primary', copy().send);
  submit.type = 'submit';
  const formStatus = el('p', 'form-status');
  formStatus.id = 'comment-status';
  form.append(label, textarea, submit, formStatus);
  form.addEventListener('submit', submitComment);
  commentSection.append(form);
  const list = el('div', 'comment-list');
  list.id = 'comment-list';
  if (comments.length) comments.forEach((comment) => list.append(renderComment(comment)));
  else list.append(el('p', 'muted', copy().noComments));
  commentSection.append(list);

  view.append(header, download, about, install, ratingSection, commentSection);
  view.hidden = false;
  status.hidden = true;
  main.setAttribute('aria-busy', 'false');
  selectedStars = currentUserRating || 0;
  renderAuthControls();
  renderRatingControls();
}

async function signIn(provider) {
  const { error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: `${location.origin}${location.pathname}${location.search}` },
  });
  if (error) setStatus(copy().signInError, true);
}

async function saveRating() {
  if (!user || !selectedStars) return;
  const existing = await supabase.from('ratings').select('stars').eq('project_id', project.id).eq('user_id', user.id).maybeSingle();
  if (existing.error) {
    setStatus(copy().rateError, true);
    return;
  }
  const result = existing.data
    ? await supabase.from('ratings').update({ stars: selectedStars }).eq('project_id', project.id).eq('user_id', user.id)
    : await supabase.from('ratings').insert({ project_id: project.id, stars: selectedStars });
  if (result.error) setStatus(copy().rateError, true);
  else setStatus(language === 'ar' ? 'حُفظ تقييمك.' : 'Your rating was saved.');
}

async function submitComment(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const body = String(new FormData(form).get('body') || '').trim();
  if (!user) return;
  if (!body) {
    const formStatus = document.getElementById('comment-status');
    formStatus.textContent = copy().commentRequired;
    formStatus.classList.add('is-error');
    return;
  }
  const submit = form.querySelector('button[type="submit"]');
  const formStatus = document.getElementById('comment-status');
  submit.disabled = true;
  formStatus.textContent = '';
  const { error } = await supabase.from('comments').insert({ project_id: project.id, body });
  submit.disabled = false;
  if (error) {
    formStatus.textContent = localizedError(error, copy().commentError);
    formStatus.classList.add('is-error');
    return;
  }
  form.reset();
  formStatus.textContent = copy().pending;
  formStatus.classList.remove('is-error');
}

async function load() {
  if (!projectId) {
    setStatus(copy().missing, true);
    main.setAttribute('aria-busy', 'false');
    return;
  }
  try {
    supabase = await getSupabaseClient();
    const [{ data, error }, { data: ratings }, { data: comments }, { data: authData }] = await Promise.all([
      supabase.from('projects').select('id,name,version,version_code,size_bytes,apk_url,accent,icon_url,description,changelog,updated_at').eq('id', projectId).eq('is_published', true).maybeSingle(),
      supabase.from('project_rating').select('project_id,average,total').eq('project_id', projectId).maybeSingle(),
      supabase.from('comments').select('id,body,created_at,profiles(display_name,avatar_url)').eq('project_id', projectId).eq('status', 'approved').order('created_at', { ascending: false }),
      supabase.auth.getUser(),
    ]);
    if (error) throw error;
    if (!data) {
      setStatus(copy().missing, true);
      main.setAttribute('aria-busy', 'false');
      return;
    }
    user = authData.data?.user || null;
    const currentRating = user
      ? await supabase.from('ratings').select('stars').eq('project_id', projectId).eq('user_id', user.id).maybeSingle()
      : { data: null };
    renderProject(data, ratings, comments || [], currentRating.data?.stars || 0);
  } catch {
    setStatus(copy().loadError, true);
    main.setAttribute('aria-busy', 'false');
  }
}

document.addEventListener('warsha:languagechange', (event) => {
  language = event.detail.language;
  if (project) load();
});

load();
