import { getSupabaseClient, safeImageUrl, enabledProviders } from '../lib/supabase.js';

const base = document.querySelector('meta[name="warsha-base"]')?.content || '/';
const status = document.getElementById('admin-status');
const login = document.getElementById('admin-login');
const tools = document.getElementById('admin-tools');
const form = document.getElementById('project-form');
const comments = document.getElementById('pending-comments');
let supabase;
let language = document.documentElement.lang === 'en' ? 'en' : 'ar';
const messages = {
  ar: {
    linkSent: 'أرسلنا رابط الدخول إلى بريدك. افتحه من هذا المتصفح نفسه.', emailInvalid: 'اكتب بريدًا إلكترونيًا صحيحًا.', linkFailed: 'تعذر إرسال الرابط. حاول بعد قليل.',
    checking: 'جارٍ التحقق من الحساب…', signIn: 'سجّل الدخول بحساب مخوّل لإدارة ورشة.',
    denied: 'هذا الحساب غير مخوّل لإدارة ورشة.', ready: 'تم التحقق من صلاحية الإدارة.',
    config: 'تعذّر الاتصال بخدمة الإدارة. راجع إعداد الاتصال.',
    saved: 'حُفظ التطبيق.', saveError: 'تعذّر حفظ التطبيق. راجع البيانات والصلاحيات.',
    imageError: 'اختر صورة صالحة لا يتجاوز حجمها 5 م.ب.', urlError: 'يجب أن يبدأ رابط APK والأيقونة بـ HTTPS.',
    commentsError: 'تعذّر تحميل التعليقات المعلّقة.', noComments: 'لا توجد تعليقات تنتظر المراجعة.',
    approved: 'اعتماد', hidden: 'إخفاء', actionError: 'تعذّر تحديث حالة التعليق.',
    pending: 'بانتظار المراجعة', working: 'جارٍ الحفظ…', loading: 'جارٍ تحميل التعليقات…', editLoaded: 'تم تحميل بيانات التطبيق الموجود للتعديل.',
  },
  en: {
    linkSent: 'We sent a sign-in link to your email. Open it in this same browser.', emailInvalid: 'Enter a valid email address.', linkFailed: 'Could not send the link. Try again shortly.',
    checking: 'Checking account…', signIn: 'Sign in with an account authorized to manage Warsha.',
    denied: 'This account is not authorized to manage Warsha.', ready: 'Admin access verified.',
    config: 'Could not connect to the admin service. Check the connection settings.',
    saved: 'App saved.', saveError: 'Could not save the app. Check the values and permissions.',
    imageError: 'Choose a valid image under 5 MB.', urlError: 'APK and icon links must use HTTPS.',
    commentsError: 'Could not load pending comments.', noComments: 'No comments are waiting for review.',
    approved: 'Approve', hidden: 'Hide', actionError: 'Could not update comment status.',
    pending: 'Awaiting review', working: 'Saving…', loading: 'Loading comments…', editLoaded: 'Loaded the existing app for editing.',
  },
};
const copy = () => messages[language];

function setStatus(message, error = false) {
  status.textContent = message;
  status.classList.toggle('is-error', error);
}
function safeHttps(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : '';
  } catch { return ''; }
}
function relation(row) { return Array.isArray(row) ? row[0] : row; }
function imageExtension(file) {
  const known = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/avif': 'avif' };
  return known[file.type] || '';
}

async function signInWithEmail(event) {
  event.preventDefault();
  const email = event.currentTarget.elements.email.value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setStatus(copy().emailInvalid, true); return; }
  const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: `${location.origin}${base}admin/` } });
  if (error) setStatus(copy().linkFailed, true); else setStatus(copy().linkSent);
}

async function signIn(provider) {
  const { error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: `${location.origin}${base}admin/` },
  });
  if (error) setStatus(copy().config, true);
}

async function uploadIcon(file, id) {
  if (!file) return '';
  const extension = imageExtension(file);
  if (!extension || file.size > 5 * 1024 * 1024) throw new Error('invalid_image');
  const path = `${id}/${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage.from('warsha-assets').upload(path, file, {
    cacheControl: '31536000',
    contentType: file.type,
    upsert: false,
  });
  if (error) throw error;
  const publicUrl = supabase.storage.from('warsha-assets').getPublicUrl(path).data.publicUrl;
  return safeImageUrl(publicUrl);
}

async function saveProject(event) {
  event.preventDefault();
  const submit = form.querySelector('button[type="submit"]');
  const result = document.getElementById('project-form-status');
  const values = new FormData(form);
  const id = String(values.get('id') || '').trim();
  const apkUrl = safeHttps(values.get('apk_url'));
  const iconInput = String(values.get('icon_url') || '').trim();
  if (!apkUrl || (iconInput && !safeHttps(iconInput))) {
    result.textContent = copy().urlError;
    result.classList.add('is-error');
    return;
  }
  submit.disabled = true;
  result.textContent = copy().working;
  result.classList.remove('is-error');
  try {
    const uploadedIcon = await uploadIcon(values.get('icon_file'), id);
    const payload = {
      id,
      name: String(values.get('name') || '').trim(),
      package_name: String(values.get('package_name') || '').trim() || null,
      version: String(values.get('version') || '').trim(),
      version_code: Number(values.get('version_code')),
      size_bytes: Number(values.get('size_bytes')) || 0,
      apk_url: apkUrl,
      accent: String(values.get('accent') || '#88e4c4'),
      icon_url: uploadedIcon || safeImageUrl(iconInput) || null,
      description: String(values.get('description') || '').trim(),
      changelog: String(values.get('changelog') || '').trim(),
      is_published: values.get('is_published') === 'on',
    };
    const existing = await supabase.from('projects').select('id').eq('id', id).maybeSingle();
    if (existing.error) throw existing.error;
    const saved = existing.data
      ? await supabase.from('projects').update(payload).eq('id', id)
      : await supabase.from('projects').insert(payload);
    if (saved.error) throw saved.error;
    result.textContent = copy().saved;
    form.reset();
    form.elements.accent.value = '#88e4c4';
    form.elements.is_published.checked = true;
  } catch (error) {
    result.textContent = error.message === 'invalid_image' ? copy().imageError : copy().saveError;
    result.classList.add('is-error');
  } finally {
    submit.disabled = false;
  }
}

function makePendingComment(comment) {
  const card = document.createElement('article');
  card.className = 'pending-comment';
  const title = document.createElement('h3');
  const project = relation(comment.projects);
  title.textContent = project?.name || comment.project_id || '';
  const author = document.createElement('p');
  const profile = relation(comment.profiles);
  author.className = 'pending-author';
  author.textContent = profile?.display_name || (language === 'ar' ? 'مستخدم' : 'User');
  const body = document.createElement('p');
  body.className = 'pending-body';
  body.textContent = comment.body || '';
  const actions = document.createElement('div');
  actions.className = 'admin-actions';
  for (const [nextStatus, label] of [['approved', copy().approved], ['hidden', copy().hidden]]) {
    const button = document.createElement('button');
    button.className = 'button button-secondary';
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', () => setCommentStatus(comment.id, nextStatus, card));
    actions.append(button);
  }
  card.append(title, author, body, actions);
  return card;
}

async function loadComments() {
  comments.replaceChildren();
  const loading = document.createElement('p');
  loading.className = 'muted';
  loading.textContent = copy().loading;
  comments.append(loading);
  const { data, error } = await supabase.from('comments')
    .select('id,project_id,body,created_at,profiles(display_name),projects(name)')
    .eq('status', 'pending')
    .order('created_at', { ascending: true });
  if (error) {
    loading.textContent = copy().commentsError;
    loading.classList.add('is-error');
    return;
  }
  comments.replaceChildren();
  if (!data?.length) {
    const empty = document.createElement('p');
    empty.className = 'muted';
    empty.textContent = copy().noComments;
    comments.append(empty);
    return;
  }
  data.forEach((comment) => comments.append(makePendingComment(comment)));
}

async function loadProjectForEdit() {
  const id = String(form.elements.id.value || '').trim();
  if (!/^[a-z0-9-]+$/.test(id)) return;
  const { data, error } = await supabase.from('projects')
    .select('id,name,package_name,version,version_code,size_bytes,apk_url,accent,icon_url,description,changelog,is_published')
    .eq('id', id)
    .maybeSingle();
  if (error || !data) return;
  for (const field of ['id', 'name', 'package_name', 'version', 'version_code', 'size_bytes', 'apk_url', 'accent', 'icon_url', 'description', 'changelog']) {
    form.elements[field].value = data[field] ?? '';
  }
  form.elements.is_published.checked = Boolean(data.is_published);
  document.getElementById('project-form-status').textContent = copy().editLoaded;
}

async function setCommentStatus(id, nextStatus, card) {
  const { error } = await supabase.from('comments').update({ status: nextStatus }).eq('id', id);
  if (error) {
    setStatus(copy().actionError, true);
    return;
  }
  card.remove();
  if (!comments.children.length) loadComments();
}

async function initialize() {
  try {
    supabase = await getSupabaseClient();
    const { data: current } = await supabase.auth.getSession();
    const { data, error } = current.session ? await supabase.auth.getUser() : { data: { user: null }, error: null };
    if (error) throw error;
    if (!data.user) {
      login.hidden = false;
      setStatus(copy().signIn);
      document.getElementById('admin-email-form').addEventListener('submit', signInWithEmail);
      const enabled = await enabledProviders();
      document.querySelectorAll('[data-provider]').forEach((button) => {
        button.style.display = enabled.includes(button.dataset.provider) ? '' : 'none';
        button.addEventListener('click', () => signIn(button.dataset.provider));
      });
      return;
    }
    const adminCheck = await supabase.from('admin_users').select('user_id').eq('user_id', data.user.id).maybeSingle();
    if (adminCheck.error || !adminCheck.data) {
      setStatus(copy().denied, true);
      return;
    }
    tools.hidden = false;
    setStatus(copy().ready);
    form.addEventListener('submit', saveProject);
    form.elements.id.addEventListener('change', loadProjectForEdit);
    form.elements.id.addEventListener('blur', loadProjectForEdit);
    document.getElementById('refresh-comments').addEventListener('click', loadComments);
    await loadComments();
  } catch {
    setStatus(copy().config, true);
  } finally {
    document.querySelector('.admin-main').setAttribute('aria-busy', 'false');
  }
}

document.addEventListener('warsha:languagechange', (event) => {
  language = event.detail.language;
  if (!tools.hidden && supabase) loadComments();
});

initialize();
