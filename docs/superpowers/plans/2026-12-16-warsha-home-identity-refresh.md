# Warsha Home Identity Refresh Implementation Plan

> **For agentic workers:** Implement the static Astro page in one native pass, using the existing project architecture.

**Goal:** Refresh the Warsha homepage so its dark Arabic app-catalog identity feels more distinctive through its layout, background art, and restrained motion.

**Architecture:** Keep `src/pages/index.astro` as the static content source, `src/styles/home.css` as its existing visual system, and the bundled catalog/Supabase enhancement unchanged. Use the existing app icons as real product imagery and CSS shapes for ambient depth; add no UI framework, image dependency, or animation library.

**Tech Stack:** Astro 7, semantic HTML, local CSS, Playwright, Chrome DevTools Protocol.

**Spec:** `AGENTS.md`, `DESIGN.md`, `design-system/MASTER.md`, and the prior homepage plan at `docs/superpowers/plans/2026-12-14-warsha-home-redesign.md`.

## Global Constraints

- Preserve Arabic-first RTL, dark surfaces, Warsha mint accent, local Noto fonts, and English toggle.
- Keep Astro static with minimal JavaScript and keep the catalog's bundled fallback and existing download/detail URLs.
- Animate `transform` and `opacity` only; honor `prefers-reduced-motion` and render useful content before JavaScript.
- Keep text contrast at least 4.5:1, focus visible, touch controls at least 44×44px, and avoid horizontal overflow at 360px.
- Use only supplied app icons; no external stock photos, remote fonts, heavy effects, or new libraries.

## Review Focus

- At 360×800, the brand, main action, and featured app remain readable without clipping.
- Long Arabic descriptions and Latin app names wrap without breaking the card layout.
- The English toggle preserves LTR order and gives each icon-only link an accessible name.
- Reduced-motion mode removes ambient and entrance movement without hiding content.
- The mobile page remains lightweight under a throttled Chrome trace and needs no added browser runtime.

## Files

- Modify `src/pages/index.astro` for the brand-led hero and app-catalog visual.
- Modify `src/styles/home.css` for the responsive layout, atmospheric CSS background, and motion.
- Modify `DESIGN.md` only to document the resulting visual direction and motion values.

## Tasks

### Task 1: Refine the static homepage hierarchy

- [x] Preserve current content, language data attributes, links, download URLs, and semantic landmarks.
- [x] Make the library and featured app feel like one intentional catalog, using the actual icon and version metadata already in project data.
- [x] Keep English and Arabic content variants paired in markup.

### Task 2: Add the Warsha background and motion signature

- [x] Keep the near-black and mint tokens; use static radial depth and fine workshop linework only within the hero visual.
- [x] Use one quiet premium entrance and one subtle 4px transform drift, disabled for reduced motion.
- [x] Keep all content visible without JavaScript and all interaction motion on transform/opacity.

### Task 3: Review and document

- [x] Build the static site; `npm run build` completed and `git diff --check` was clean.
- [ ] Inspect the rendered homepage at 360×800 with Playwright. Deferred: Playwright's ARM64 headless Chrome closes before creating a page; the design-taste gate could not find a working Chrome binary.
- [ ] Capture a throttled Chrome DevTools performance trace. Deferred for the same Chrome startup failure; the implementation adds no dependencies or browser runtime and limits motion to transform/opacity.
- [x] Review the source against accessibility and interface guidelines with `web-design-guidelines`; keep a visible focus ring, skip link, semantic links, sized app art, and accessible names for icon-only download links.
- [x] Add one quoted rule and applied location for each skill used to the phase report; explain why unused skills do not apply.
