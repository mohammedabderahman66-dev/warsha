# Phase 1 design brief

## Direction

Warsha is a quiet, premium Arabic app catalog. Its home screen uses a short brand-led hero, one featured app with a direct APK action, then compact rows for the rest of the library. Layered near-black surfaces, fine borders, generous Arabic type, and one mint site accent keep the catalog calm while making the main download easy to find.

The UI Pro Max search returned Minimalism & Swiss Style as a low-cost, fully RTL-compatible style. Its generated palette came back light with a gold accent, so that palette was not used: the project brief requires dark surfaces and one non-yellow Warsha accent. The search skill explicitly says its results are recommendations and do not override project rules.

## Palette and contrast

Ratios use WCAG relative luminance. Each pair is the foreground against the named background.

| Pair | Ratio | Use |
| --- | ---: | --- |
| `#F4F6F7` on `#080B0E` | 18.20:1 | Main text |
| `#B5C0CA` on `#10151A` | 9.93:1 | Supporting copy on cards |
| `#8996A1` on `#080B0E` | 6.52:1 | Metadata |
| `#88E4C4` on `#080B0E` | 13.10:1 | Warsha accent text and mark |
| `#08251D` on `#88E4C4` | 10.78:1 | Primary button label |
| `#D9E0E4` on `#080B0E` | 14.78:1 | Secondary hero line |

The project icon art supplies its own accent; the home page does not tint app cards with project colors.

## Type pairing

Use Noto Naskh Arabic for the oversized Arabic heading and Noto Sans Arabic for descriptions, controls, and metadata. The Arabic font pairing is recommended by UI Pro Max for readable Arabic RTL sites. Both families are self-hosted as Arabic and Latin WOFF2 subsets; `font-display: swap` prevents invisible text while they load. The fonts are SIL Open Font License, with license copies included alongside the site assets.

## Type and spacing scale

- Body: 16px / 1.65; compact card copy: 13–14px / 1.7.
- Labels: 12px; card titles: 15–16px; section headings: 20–29px; hero: 54–100px responsive.
- Spacing: 4, 8, 12, 16, 24, 32, 48px.
- Featured card radius: 19–22px; compact app rows: 15–17px; buttons: 12px; compact brand mark: 11px.
- Content width: 1060px maximum with responsive side padding and safe-area insets.

## Motion rules

- Intent: reveal the brand and cards gently without delaying access to downloads.
- Entry: opacity plus a 10px vertical transform, 480–520ms, soft spring-like deceleration; cards stagger by 60ms.
- Interaction: 140ms feedback, 240ms card movement; button press scale is 0.96.
- Only transform and opacity are animated. `prefers-reduced-motion` disables movement and transitions.
- The icon wrappers reserve `app-icon-<slug>` names. Astro's client router and matching project page names are deferred until Phase 3 so this phase does not add client runtime to static pages.

## Ambient backgrounds and motion refinement

- Keep the near-black canvas and mint accent. Use static, low-opacity radial fields for depth; keep fine workshop linework inside the hero and featured-app artwork rather than repeating a grid across the page.
- The hero uses the Warsha mark as a quiet focal point. The featured-app artwork shows the real app icon already present in the catalog data; it stays decorative to assistive technology because the same app name and action are available in the card content.
- The hero copy, hero art, and featured card enter once with opacity and a 10px transform, staggered within 120ms. Catalog rows stay still when they arrive from the live API.
- One ring in the hero artwork makes a single 4.2-second drift of at most 4px and 2 degrees. Animate only `transform` and `opacity`; stop movement under `prefers-reduced-motion`.
- Keep the same ambient canvas on app and admin routes through the shared stylesheet. Do not add a motion library, backdrop blur, or animation of large background gradients.

## Do / don't

**Do:** keep Arabic first and RTL, use shared mint only for Warsha controls, use app icons to carry project colors, retain visible focus, provide a skip link, keep actions at least 44px tall, and keep all content present without JavaScript.

**Don't:** add a light theme, yellow CTA, blur-heavy glass, deep card shadows, hover-only information, color-only status, large animation libraries, or animation of layout and paint properties.

## Rejected alternatives

1. **Pure black and bright white:** too harsh for a long catalog view; layered charcoal surfaces keep depth without flattening the page.
2. **Yellow primary button:** explicitly disliked in the project brief and would compete with the varied app icon colors.
3. **Blurred glass cards:** costly on low-end Android GPUs and less legible over a dark background; fine borders provide structure at lower cost.
