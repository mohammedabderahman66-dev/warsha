import { publicQuery, safeImageUrl } from '../../lib/supabase.js';
import local from '../../data/projects.json';

export const BASE = document.querySelector('meta[name="warsha-base"]')?.content || '/';
export const GROUPS = ['games', 'apps', 'tools'];

const localById = new Map(local.map((p) => [p.slug, p]));

const firstSentence = (text = '') => {
  const s = text.split(/[.\n]/)[0].trim();
  return s.length > 70 ? `${s.slice(0, 67)}…` : s;
};

function fromLocal(p) {
  const r = p.releases[0];
  return {
    id: p.slug, name: p.name, version: r.version, size: Math.round(r.sizeMb * 1048576), apkUrl: r.apkUrl,
    accent: p.accent, icon: BASE + p.icon.replace(/^\//, ''), desc: p.longDescription, short: p.shortDescription,
    changelog: r.notes || '', updated: r.date, category: p.category || 'tools', rating: null,
  };
}

function fromRow(row) {
  const l = localById.get(row.id);
  return {
    id: row.id, name: row.name, version: row.version, size: row.size_bytes, apkUrl: row.apk_url,
    accent: row.accent, icon: safeImageUrl(row.icon_url) || (l ? BASE + l.icon.replace(/^\//, '') : ''),
    desc: row.description || l?.longDescription || '', short: l?.shortDescription || firstSentence(row.description),
    changelog: row.changelog || '', updated: row.updated_at, category: GROUPS.includes(row.category) ? row.category : (l?.category || 'tools'), rating: null,
  };
}

const KEY = 'warsha:apps';

// بيانات أول عرض: آخر استجابة حية في الجلسة، وإلا الكتالوج المضمّن
export function peekApps() {
  try { const c = JSON.parse(sessionStorage.getItem(KEY)); if (Array.isArray(c) && c.length) return c; } catch { /* no cache */ }
  return local.map(fromLocal);
}

export async function loadApps() {
  try {
    const [rows, ratings] = await Promise.all([
      publicQuery('projects', {
        select: 'id,name,version,version_code,size_bytes,apk_url,accent,icon_url,description,changelog,updated_at,category',
        is_published: 'eq.true', order: 'updated_at.desc',
      }),
      publicQuery('project_rating', { select: 'project_id,average,total' }).catch(() => []),
    ]);
    if (Array.isArray(rows) && rows.length) {
      const byId = new Map(ratings.map((r) => [r.project_id, { avg: Number(r.average), total: r.total }]));
      const apps = rows.map((r) => ({ ...fromRow(r), rating: byId.get(r.id) || null }));
      try { sessionStorage.setItem(KEY, JSON.stringify(apps)); } catch { /* ignore */ }
      return { apps, live: true };
    }
  } catch { /* offline or backend unavailable */ }
  return { apps: peekApps(), live: false };
}

/* local lists */
const get = (k) => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } };
const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };

export const favs = {
  all: () => get('warsha:fav'),
  has: (id) => get('warsha:fav').some((x) => x.id === id),
  toggle(app) {
    const list = get('warsha:fav');
    const i = list.findIndex((x) => x.id === app.id);
    if (i >= 0) list.splice(i, 1); else list.unshift({ id: app.id, v: app.version, at: new Date().toISOString() });
    put('warsha:fav', list);
    return i < 0;
  },
  remove: (id) => put('warsha:fav', get('warsha:fav').filter((x) => x.id !== id)),
};

export const dls = {
  all: () => get('warsha:dl'),
  add(app) {
    put('warsha:dl', [{ id: app.id, v: app.version, at: new Date().toISOString() }, ...get('warsha:dl').filter((x) => x.id !== app.id)]);
  },
  remove: (id) => put('warsha:dl', get('warsha:dl').filter((x) => x.id !== id)),
};

export const recent = {
  all: () => get('warsha:recent'),
  add(q) { put('warsha:recent', [q, ...get('warsha:recent').filter((x) => x !== q)].slice(0, 8)); },
  clear: () => put('warsha:recent', []),
};

export function clearLocal() {
  ['warsha:fav', 'warsha:dl', 'warsha:recent'].forEach((k) => { try { localStorage.removeItem(k); } catch { /* ignore */ } });
}
