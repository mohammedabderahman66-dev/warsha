# Security

Report security issues privately to the repository owner. Do not open a public issue containing credentials or exploitable details.

Never commit service-role keys, Cloudflare API tokens, passwords, or access tokens. Store deployment credentials with GitHub Actions secrets or `wrangler secret put`. The browser-visible Supabase publishable key is not an authorization boundary; database RLS and the API Worker enforce access.

If a credential is exposed, revoke or rotate it immediately, then review repository history and deployment logs.
