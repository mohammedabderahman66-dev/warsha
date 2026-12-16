import bundledProjects from './projects.json';

function fromDatabase(row) {
  const bundled = bundledProjects.find((project) => project.slug === row.id);
  const previousRelease = bundled?.releases?.[0] ?? {};
  const size = Number(row.size_bytes) || previousRelease.sizeMb * 1_000_000 || 0;

  return {
    slug: row.id,
    name: row.name || bundled?.name || row.id,
    nameEn: bundled?.nameEn || row.name || row.id,
    category: bundled?.category || 'android',
    accent: row.accent || bundled?.accent || '#88e4c4',
    icon: bundled?.icon || row.icon_url || '',
    shortDescription: row.description || bundled?.shortDescription || '',
    shortDescriptionEn: bundled?.shortDescriptionEn || row.description || '',
    longDescription: row.description || bundled?.longDescription || '',
    releases: [{
      version: row.version || previousRelease.version || '',
      sizeMb: size / 1_000_000,
      date: row.updated_at?.slice(0, 10) || previousRelease.date || '',
      apkUrl: row.apk_url || previousRelease.apkUrl || '',
      notes: bundled?.releases?.[0]?.notes || '',
      minAndroid: bundled?.releases?.[0]?.minAndroid ?? null,
    }],
  };
}

/** Use build-time content as the first paint and offline fallback. */
export function loadCatalog() {
  return bundledProjects;
}

export { fromDatabase };
