# Warsha design system

This file is the source of truth for Warsha's shared visual language. Page specific decisions may extend it, but must preserve Arabic RTL, the dark palette, the single Warsha accent, and low-end Android performance.

## Product and audience

- Arabic-first static catalog for Android apps published by a small team.
- Primary use is a phone screen; make actions clear to older users and people using lower-end Android phones.
- The interface is calm and premium, with Apple-like restraint: layered near-black surfaces, fine borders, generous spacing, and strong Arabic typography.
- Each app's own color belongs on its icon and its project page header glow. Use the shared Warsha accent for shared navigation and primary actions.

## Color tokens

| Token | Value | Use |
| --- | --- | --- |
| `--color-bg` | `#080B0E` | Main near-black background |
| `--color-surface` | `#10151A` | App cards and quiet surfaces |
| `--color-surface-raised` | `#171D24` | Secondary controls and raised surfaces |
| `--color-line` | `#29323A` | Low contrast structural borders |
| `--color-text` | `#F4F6F7` | Main text |
| `--color-muted` | `#B5C0CA` | Supporting text |
| `--color-quiet` | `#8996A1` | Metadata on the main background |
| `--color-accent` | `#88E4C4` | Shared Warsha accent |
| `--color-on-accent` | `#08251D` | Text on accent controls |

Project accents are data owned by each project. Do not use them for site-wide actions or category meaning.

## Typography

- Headings: self-hosted Noto Naskh Arabic, 500–700. It adds a distinct Arabic display voice without turning the catalog into a decorative editorial page.
- Body and controls: self-hosted Noto Sans Arabic, 400–700. It stays clear at small phone sizes and supports the English toggle.
- Files are Arabic and Latin WOFF2 subsets under `src/assets/fonts/`, use `font-display: swap`, and include their SIL Open Font License files under `public/fonts/`.
- Body text starts at 16px on general pages. Compact card copy may use 13–14px when line-height stays at least 1.6. Never use body text below 12px.

## Layout and surfaces

- Mobile first, 4px spacing base, 8px as the common spacing increment.
- Main content max width: 1060px. Keep page padding inside safe areas.
- Touch targets are at least 44×44px. Primary buttons use a 12px radius; app cards use 20–22px.
- Use thin borders for structure, not heavy outlines or offset shadows. Keep card surfaces close to the page background.
- No backdrop blur. Use simple solid fallbacks and static gradients only where they help depth.
- Keep Arabic reading order right to left, mirror directional icons where needed, and use logical CSS properties.

## Motion

- Motion personality: quiet premium. Quick feedback is 140ms; standard transitions are 240ms; hero entrance is 520ms.
- Use a soft spring-like entrance curve and the shared decelerating curve for interaction feedback. Animate transform and opacity only.
- Limit the home entrance to the hero and two cards. Keep movement under 12px, make it non-blocking, and retain visible content without JavaScript.
- Use `prefers-reduced-motion` to remove entrance and interaction movement.
- Project card icons reserve the `app-icon-<slug>` transition names. Add Astro's `ClientRouter` and matching project page names when project pages move to Astro in Phase 3.

## Accessibility

- Normal text contrast is at least 4.5:1. The palette ratios and text pairs are in `DESIGN.md`.
- Use semantic header, main, sections, and footer; provide a skip link and visible keyboard focus.
- Give icon-only controls an accessible label. Decorative icons use `aria-hidden`; duplicated app icons use empty alt text beside the visible app name.
- Never use color alone to explain status. Preserve keyboard access and support reduced motion.

## Do

- Keep the brand and actions on the shared mint accent.
- Use app icons as the only app-colored element on the catalog cards.
- Prefer concise Arabic copy, visible labels, and generous line-height.
- Keep static content in Astro components and data in `src/data/projects.json`.

## Do not

- Add light mode, yellow buttons, heavy card shadows, glass blur, or a second site-wide accent.
- Hide important content behind animation or hover.
- Add a front-end framework runtime to static content.
- Animate layout, color, blur, or shadow properties.

## Rejected directions

See `DESIGN.md` for the three alternatives rejected for this release and why.
