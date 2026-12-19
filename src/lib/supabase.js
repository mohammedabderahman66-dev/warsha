export const configuration = {
  url: import.meta.env.PUBLIC_SUPABASE_URL || 'https://tswumyjonfezqbajozke.supabase.co',
  key: import.meta.env.PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_H4yQCXt7HRFDXTkS-9MSjQ_81l07YDe',
};

let clientPromise;

export async function publicQuery(resource, parameters = {}) {
  const endpoint = new URL(`/rest/v1/${resource}`, configuration.url);
  for (const [key, value] of Object.entries(parameters)) endpoint.searchParams.set(key, value);
  const response = await fetch(endpoint, {
    headers: {
      apikey: configuration.key,
      authorization: `Bearer ${configuration.key}`,
    },
  });
  if (!response.ok) throw new Error(`Supabase request returned ${response.status}`);
  return response.json();
}

// ترتيب الأزرار في شاشة الدخول. يظهر منها ما فُعّل في Supabase فقط.
export const SUPPORTED_PROVIDERS = ['google', 'github', 'azure', 'twitter', 'discord', 'facebook', 'apple', 'gitlab', 'linkedin_oidc'];

let providersPromise;

// مزودو الدخول المفعّلون في Supabase. تُعرض أزرارهم فقط عند تفعيلهم، فلا يظهر زر لا يعمل.
export function enabledProviders() {
  providersPromise ??= fetch(new URL('/auth/v1/settings', configuration.url), { headers: { apikey: configuration.key } })
    .then((response) => (response.ok ? response.json() : null))
    .then((settings) => SUPPORTED_PROVIDERS.filter((name) => settings?.external?.[name]))
    .catch(() => []);
  return providersPromise;
}

export function getSupabaseClient() {
  if (!configuration.key) return Promise.reject(new Error('Supabase public key is not configured.'));
  clientPromise ??= import('@supabase/supabase-js').then(({ createClient }) => createClient(
    configuration.url,
    configuration.key,
    { auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } },
  ));
  return clientPromise;
}

export function safeImageUrl(value) {
  if (typeof value !== 'string') return '';
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : '';
  } catch {
    return '';
  }
}

export const functionUrl = (name) => new URL(`/functions/v1/${name}`, configuration.url).href;
