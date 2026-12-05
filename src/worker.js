const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };

function response(data, status, headers) {
  return new Response(JSON.stringify(data), { status: status || 200, headers: Object.assign({}, JSON_HEADERS, headers || {}) });
}

function cors(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allowed = [env.PUBLIC_ORIGIN, env.ADMIN_ORIGIN, "http://localhost:8788", "http://127.0.0.1:8788"].filter(Boolean);
  if (!origin || !allowed.includes(origin)) return {};
  return {
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "GET,POST,PUT,OPTIONS",
    "access-control-allow-headers": "authorization,content-type",
    "access-control-max-age": "86400",
    "vary": "Origin"
  };
}

function supabaseHeaders(env, token) {
  return {
    apikey: env.SUPABASE_ANON_KEY,
    authorization: "Bearer " + (token || env.SUPABASE_SERVICE_ROLE_KEY),
    "content-type": "application/json"
  };
}

async function db(env, path, init) {
  return fetch(env.SUPABASE_URL.replace(/\/$/, "") + "/rest/v1/" + path, init);
}

async function requireAdmin(request, env) {
  const token = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const userResponse = await fetch(env.SUPABASE_URL.replace(/\/$/, "") + "/auth/v1/user", {
    headers: { apikey: env.SUPABASE_ANON_KEY, authorization: "Bearer " + token }
  });
  if (!userResponse.ok) return null;
  const user = await userResponse.json();
  const check = await db(env, "admin_users?user_id=eq." + encodeURIComponent(user.id) + "&select=user_id", {
    headers: supabaseHeaders(env)
  });
  if (!check.ok || !(await check.json()).length) return null;
  return { user, token };
}

function publicProject(row, stats) {
  return {
    id: row.id, name: row.name, package: row.package_name || "", version: row.version || "",
    versionCode: row.version_code || 0, size: row.size_bytes || 0,
    updated: row.updated_at ? row.updated_at.slice(0, 10) : "",
    apk: row.apk_url || "", accent: row.accent || "#f2b01e", icon: row.icon_url || "",
    page: row.page_url || "", description: row.description || "", changelog: row.changelog || "",
    views: stats ? stats.views : 0, downloads: stats ? stats.downloads : 0
  };
}

const PROJECT_COLUMNS = "id,name,package_name,version,version_code,size_bytes,updated_at,apk_url,accent,icon_url,page_url,description,changelog,is_published";

async function publicProjects(env) {
  const [projectResponse, statsResponse] = await Promise.all([
    db(env, "projects?is_published=eq.true&select=" + PROJECT_COLUMNS + "&order=updated_at.desc", { headers: supabaseHeaders(env) }),
    db(env, "project_stats?select=project_id,views,downloads", { headers: supabaseHeaders(env) })
  ]);
  if (!projectResponse.ok || !statsResponse.ok) return response({ error: "database_unavailable" }, 502);
  const stats = new Map((await statsResponse.json()).map(row => [row.project_id, row]));
  const projects = (await projectResponse.json()).map(row => publicProject(row, stats.get(row.id)));
  return response({ projects });
}

async function incrementMetric(env, id, metric) {
  const result = await fetch(env.SUPABASE_URL.replace(/\/$/, "") + "/rest/v1/rpc/increment_project_metric", {
    method: "POST", headers: supabaseHeaders(env), body: JSON.stringify({ p_project_id: id, p_metric: metric })
  });
  if (!result.ok) return response({ error: "metric_unavailable" }, 502);
  return response(await result.json());
}

function validProject(body) {
  const safeInteger = value => value === undefined || value === null || value === "" ||
    (Number.isSafeInteger(Number(value)) && Number(value) >= 0);
  const isString = (value, max) => value === undefined || value === null ||
    (typeof value === "string" && value.length <= max);
  return typeof body.id === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(body.id) &&
    typeof body.name === "string" && body.name.trim().length > 0 && body.name.length <= 160 &&
    ["package_name", "version", "apk_url", "icon_url", "page_url", "description", "changelog"].every((key, i) =>
      isString(body[key], [255, 80, 2048, 2048, 2048, 10000, 10000][i])) &&
    ["version_code", "size_bytes"].every(key => safeInteger(body[key])) &&
    (body.accent === undefined || /^#[0-9a-f]{6}$/i.test(body.accent)) &&
    (body.is_published === undefined || typeof body.is_published === "boolean") &&
    (body.apk_url === undefined || body.apk_url === "" || /^https:\/\//.test(body.apk_url)) &&
    (body.icon_url === undefined || body.icon_url === "" || /^https:\/\//.test(body.icon_url)) &&
    (body.page_url === undefined || body.page_url === "" || /^https:\/\//.test(body.page_url));
}

async function adminRoute(request, env, url, corsHeaders) {
  const admin = await requireAdmin(request, env);
  if (!admin) return response({ error: "unauthorized" }, 401, corsHeaders);
  const headers = supabaseHeaders(env);
  const path = url.pathname;
  if (path === "/v1/admin/projects" && request.method === "GET") {
    const r = await db(env, "projects?select=" + PROJECT_COLUMNS + "&order=updated_at.desc", { headers });
    if (!r.ok) return response({ error: "database_unavailable" }, 502, corsHeaders);
    return response({ projects: await r.json() }, 200, corsHeaders);
  }
  if (path === "/v1/admin/projects" && request.method === "POST") {
    const body = await request.json();
    if (!validProject(body)) return response({ error: "invalid_project" }, 400, corsHeaders);
    const r = await db(env, "projects?on_conflict=id", {
      method: "POST", headers: Object.assign({}, headers, { Prefer: "resolution=merge-duplicates,return=representation" }),
      body: JSON.stringify({
        id: body.id, name: body.name.trim(), package_name: body.package_name || "", version: body.version || "",
        version_code: Number(body.version_code || 0), size_bytes: Number(body.size_bytes || 0),
        apk_url: body.apk_url || "", accent: body.accent || "#f2b01e", icon_url: body.icon_url || "",
        page_url: body.page_url || "", description: body.description || "", changelog: body.changelog || "",
        is_published: Boolean(body.is_published)
      })
    });
    return response(r.ok ? { project: (await r.json())[0] } : { error: "save_failed" }, r.ok ? 200 : 400, corsHeaders);
  }
  const uploadMatch = path.match(/^\/v1\/admin\/upload\/([a-z0-9-]+)$/);
  if (uploadMatch && request.method === "POST") {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File) || file.size < 1 || file.size > 100 * 1024 * 1024) return response({ error: "invalid_file" }, 400, corsHeaders);
    const ext = file.name.split(".").pop().toLowerCase();
    if (!["apk", "png", "jpg", "jpeg", "webp"].includes(ext)) return response({ error: "invalid_file_type" }, 400, corsHeaders);
    const mime = ext === "apk" ? "application/vnd.android.package-archive" :
      ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
    const filePath = "projects/" + uploadMatch[1] + "/" + crypto.randomUUID() + "." + ext;
    const upload = await fetch(env.SUPABASE_URL.replace(/\/$/, "") + "/storage/v1/object/warsha-assets/" + filePath, {
      method: "POST", headers: { apikey: env.SUPABASE_ANON_KEY, authorization: "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY, "content-type": mime, "x-upsert": "false" },
      body: file.stream()
    });
    if (!upload.ok) return response({ error: "upload_failed" }, 502, corsHeaders);
    return response({ path: filePath, url: env.SUPABASE_URL.replace(/\/$/, "") + "/storage/v1/object/public/warsha-assets/" + filePath }, 201, corsHeaders);
  }
  return response({ error: "not_found" }, 404, corsHeaders);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const corsHeaders = cors(request, env);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });
    if (url.pathname === "/health" && request.method === "GET") return response({ status: "ok" }, 200, corsHeaders);
    if (url.pathname === "/v1/projects" && request.method === "GET") {
      const r = await publicProjects(env);
      return new Response(r.body, { status:r.status, headers:Object.assign({}, r.headers, corsHeaders) });
    }
    const metric = url.pathname.match(/^\/v1\/metrics\/([a-z0-9-]+)\/(view|download)$/);
    if (metric && request.method === "POST") {
      const ip = request.headers.get("CF-Connecting-IP") || "unknown";
      const limit = await env.METRIC_LIMITER.limit({ key: ip + ":" + metric[1] + ":" + metric[2] });
      if (!limit.success) return response({ error: "rate_limited" }, 429, corsHeaders);
      const r = await incrementMetric(env, metric[1], metric[2]);
      return new Response(r.body, { status:r.status, headers:Object.assign({}, r.headers, corsHeaders) });
    }
    if (url.pathname === "/v1/auth/login" && request.method === "POST") {
      const ip = request.headers.get("CF-Connecting-IP") || "unknown";
      const limit = await env.LOGIN_LIMITER.limit({ key: ip });
      if (!limit.success) return response({ error: "rate_limited" }, 429, corsHeaders);
      const body = await request.json();
      if (typeof body.email !== "string" || typeof body.password !== "string") return response({ error: "invalid_credentials" }, 400, corsHeaders);
      const auth = await fetch(env.SUPABASE_URL.replace(/\/$/, "") + "/auth/v1/token?grant_type=password", {
        method: "POST", headers: { apikey: env.SUPABASE_ANON_KEY, "content-type": "application/json" },
        body: JSON.stringify({ email: body.email, password: body.password })
      });
      if (!auth.ok) return response({ error: "login_failed" }, 401, corsHeaders);
      const session = await auth.json();
      const admin = await requireAdmin(new Request(request.url, { headers: { authorization: "Bearer " + session.access_token } }), env);
      if (!admin) return response({ error: "not_admin" }, 403, corsHeaders);
      return response({ access_token: session.access_token, refresh_token: session.refresh_token, expires_in: session.expires_in, user: admin.user }, 200, corsHeaders);
    }
    if (url.pathname.startsWith("/v1/admin/")) return adminRoute(request, env, url, corsHeaders);
    return response({ error: "not_found" }, 404, corsHeaders);
  }
};
