import { publicQuery, safeImageUrl } from '../lib/supabase.js';

const base = document.querySelector('meta[name="warsha-base"]')?.content || '/';
const featured = document.querySelector('.featured-card');
const more = document.querySelector('.app-list');
const count = document.querySelector('.count-number');
const detailHref = (id) => `${base}app/?id=${encodeURIComponent(id)}`;
let liveRows = [];

function safeDownload(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : '';
  } catch {
    return '';
  }
}

function updateFeatured(project) {
  if (!featured) return;
  const identity = featured.querySelector('.featured-identity');
  const icon = featured.querySelector('img');
  const artIcon = featured.querySelector('[data-featured-art]');
  const name = featured.querySelector('.app-name');
  const meta = featured.querySelector('.app-meta [dir="ltr"]');
  const description = featured.querySelector('.featured-description');
  const details = featured.querySelector('[data-details]');
  const download = featured.querySelector('[data-download]');
  const target = detailHref(project.id);
  if (identity) identity.href = target;
  if (details) details.href = target;
  if (download) {
    const href = safeDownload(project.apk_url);
    download.hidden = !href;
    if (href) download.href = href;
  }
  if (name) {
    name.dataset.ar = project.name || project.id;
    name.dataset.en = project.name || project.id;
    name.textContent = project.name || project.id;
  }
  if (meta) meta.textContent = `v${project.version || ''}`;
  if (description) {
    description.dataset.ar = project.description || '';
    description.dataset.en = project.description || '';
    description.textContent = project.description || '';
  }
  const image = safeImageUrl(project.icon_url);
  if (image) {
    if (icon) icon.src = image;
    if (artIcon) artIcon.src = image;
  }
  if (icon) icon.alt = '';
}

function makeRow(project, index) {
  const article = document.createElement('article');
  article.className = 'app-row';
  article.style.setProperty('--row-order', String(index));

  const identity = document.createElement('a');
  identity.className = 'app-identity';
  identity.href = detailHref(project.id);

  const icon = document.createElement('span');
  icon.className = 'app-icon-wrap';
  const iconUrl = safeImageUrl(project.icon_url);
  if (iconUrl) {
    const image = document.createElement('img');
    image.className = 'app-icon';
    image.src = iconUrl;
    image.alt = '';
    image.width = 52;
    image.height = 52;
    image.loading = 'lazy';
    image.decoding = 'async';
    icon.append(image);
  } else {
    icon.textContent = (project.name || project.id || 'و').slice(0, 1);
  }

  const title = document.createElement('span');
  title.className = 'app-title-wrap';
  const name = document.createElement('span');
  name.className = 'app-name';
  name.dir = 'auto';
  name.textContent = project.name || project.id;
  const description = document.createElement('span');
  description.className = 'app-description';
  description.textContent = project.description || '';
  title.append(name, description);
  identity.append(icon, title);

  const actions = document.createElement('div');
  actions.className = 'row-actions';
  const details = document.createElement('a');
  details.className = 'row-details';
  details.href = detailHref(project.id);
  details.textContent = document.documentElement.lang === 'en' ? 'Details' : 'التفاصيل';
  actions.append(details);
  const downloadUrl = safeDownload(project.apk_url);
  if (downloadUrl) {
    const download = document.createElement('a');
    download.className = 'row-download';
    download.href = downloadUrl;
    download.setAttribute('aria-label', `${document.documentElement.lang === 'en' ? 'Download ' : 'تنزيل '}${project.name || project.id}`);
    download.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v9m0 0 3.5-3.5M10 12 6.5 8.5M4 13.5v2A1.5 1.5 0 0 0 5.5 17h9a1.5 1.5 0 0 0 1.5-1.5v-2" /></svg>';
    actions.append(download);
  }
  article.append(identity, actions);
  return article;
}

function updateCount(total) {
  if (count) count.textContent = String(total).padStart(2, '0');
}

async function loadLiveCatalog() {
  try {
    const [projects, ratings] = await Promise.all([
      publicQuery('projects', {
        select: 'id,name,version,version_code,size_bytes,apk_url,accent,icon_url,description,changelog,updated_at',
        is_published: 'eq.true',
        order: 'updated_at.desc',
      }),
      publicQuery('project_rating', { select: 'project_id,average,total' }),
    ]);
    if (!Array.isArray(projects) || !projects.length) return;
    const ratingsByProject = new Map((ratings || []).map((rating) => [rating.project_id, rating]));
    liveRows = projects.map((project) => ({ ...project, rating: ratingsByProject.get(project.id) }));
    renderCatalog();
  } catch {
    // The bundled Astro catalog remains visible when the public API is offline.
  }
}

function renderCatalog() {
  if (!liveRows.length) return;
  updateCount(liveRows.length);
  updateFeatured(liveRows[0]);
  if (more) {
    more.replaceChildren(...liveRows.slice(1).map(makeRow));
    const section = more.closest('.more-apps');
    if (section) section.hidden = liveRows.length < 2;
  }
}

document.addEventListener('warsha:languagechange', renderCatalog);
loadLiveCatalog();
