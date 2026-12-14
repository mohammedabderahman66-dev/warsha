import bundledProjects from './projects.json';

const projectFields = 'id,name,version,size_bytes,updated_at,apk_url,icon_url,description,accent,is_published';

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

/** Read the published catalog at build time; bundled copy keeps builds usable offline. */
export async function loadCatalog(url, publishableKey) {
  if (!url || !publishableKey) return bundledProjects;

  try {
    const endpoint = new URL('/rest/v1/projects', url);
    endpoint.searchParams.set('select', projectFields);
    endpoint.searchParams.set('is_published', 'eq.true');
    endpoint.searchParams.set('order', 'updated_at.desc');

    const response = await fetch(endpoint, {
      headers: {
        apikey: publishableKey,
        authorization: `Bearer ${publishableKey}`,
      },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error(`Catalog request returned ${response.status}`);

    const rows = await response.json();
    if (!Array.isArray(rows)) throw new Error('Catalog response was not a list');
    if (rows.length === 0) return bundledProjects;
    return rows.map(fromDatabase);
  } catch (error) {
    console.warn('Supabase catalog unavailable during build; using bundled catalog.');
    return bundledProjects;
  }
}
