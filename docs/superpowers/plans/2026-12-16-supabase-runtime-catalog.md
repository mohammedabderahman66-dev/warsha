# Warsha Runtime Catalog Implementation Plan

> **For agentic workers:** Native implementation in the active session.

**Goal:** Implement the frontend behavior in `t.md` using the existing Astro static site and hosted Supabase project.

**Architecture:** Keep Astro output static. Preserve bundled catalog rows for first paint and offline fallback, then use a lazily loaded browser Supabase client for live projects, app detail, comments, ratings, and admin operations. Do not change Supabase schema or policies.

**Tech Stack:** Astro 7 static output, `@supabase/supabase-js` v2, vanilla browser JavaScript, existing CSS tokens.

**Spec:** `/root/t.md`, `AGENTS.md`, `design-system/MASTER.md`.

## Global Constraints

- Arabic RTL, dark surfaces, existing mint shared accent, static Astro, minimal JS.
- Animate transform and opacity only; honor reduced motion.
- Use only a publishable key in browser code; never use service-role or secret keys.
- Use `textContent` for user content and only render HTTPS images.
- Do not modify Supabase schema or backend.

## Review Focus

- Supabase is unavailable: keep bundled project list visible and provide readable detail error.
- Project fields are absent or nullable: preserve safe fallbacks without broken routes.
- Comment/rating write errors include rate limits and approval state.
- OAuth returns to the static GitHub Pages base path and PKCE session persists.
- Non-admin signed-in user cannot reach admin operations; storage uploads use the `warsha-assets` bucket.

### Task 1: Shared config and runtime home catalog

**Files:** `src/lib/supabase.js`, `src/data/catalog.js`, `src/pages/index.astro`, `src/scripts/catalog.js`, `src/styles/home.css`, `.bashrc`, `docs/superpowers/plans/2026-12-16-supabase-runtime-catalog.md`.

- [x] Define URL/key once in the shared config, create a PKCE client lazily, append public shell variables to `.bashrc`.
- [x] Keep bundled catalog in build HTML; fetch published `projects` and `project_rating` at runtime and safely render results.

### Task 2: Runtime app detail

**Files:** `src/pages/app/index.astro`, `src/scripts/app-detail.js`, `src/styles/app.css`.

- [x] Add `/app/?id=slug` with runtime project/rating/comments/profile reads, safe HTTPS icon handling, English/Arabic toggle, install instructions, OAuth, rating read-then-update/insert, and pending comment submission.

### Task 3: Hidden admin surface

**Files:** `src/pages/admin/index.astro`, `src/scripts/admin.js`, `src/styles/admin.css`.

- [x] Gate on `auth.getUser()` and `admin_users` lookup before showing tools.
- [x] Support project insert/update, HTTPS icon upload to `warsha-assets`, and comment approve/hide actions.

### Task 4: Build and source review

- [x] Build static output; inspected generated routes and verified only a publishable key is configured.
- [ ] Render 360×800 screenshot and collect a throttled Chrome DevTools trace. The screenshot launcher could not start Chrome as root without `--no-sandbox`; no connected Playwright or DevTools tools are available.
