<!--
  Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
  mydesignnexus
-->

# Kathana Design System — "Edit suite, kesar light"

## 1. Visual Thesis & Principles
A focused night-time edit suite: charcoal surfaces that let vertical videos glow, one kesar (saffron) orange for action and the playhead, and a lime flag reserved exclusively for statistically proven winning hooks. The content is colourful; the chrome is calm.

- **Default theme:** Dark (`html.dark`). Full light theme (`html:not(.dark)` / `html.light`) with WCAG 2.2 AA contrast.
- **Strict prohibitions:** No surface gradients, glassmorphism, neon glows, purple accents, emoji icons, stock influencer photos, or decorative 01/02/03 section numbers.
- **Playhead motif:** A thin kesar line (`--primary`) with a small triangle head, used for the timeline playhead, render progress bars, page-header dividers, and landing section markers.

## 2. Colour Tokens (`client/src/styles/tokens.css`)

| Token | Dark (default) | Light | Role |
|---|---|---|---|
| `--paper` | `#0E1014` | `#F6F5F2` | App background, video canvas |
| `--surface` | `#161920` | `#FFFFFF` | Panels, cards |
| `--surface-2` | `#1E222B` | `#EEECE7` | Hover, timeline tracks, inputs at rest |
| `--line` | `#2B303B` | `#DCD9D2` | Hairlines, track dividers |
| `--ink` | `#EEF0F3` | `#14161A` | Primary text |
| `--ink-2` | `#A3A9B4` | `#5B606A` | Secondary text, credit line |
| `--primary` | `#FF8A3D` | `#B4490C` | Primary buttons, links, focus ring, playhead |
| `--on-primary` | `#1A0B02` | `#FFFFFF` | Text on primary |
| `--winner` | `#C6F432` | `#4C6B00` | Statistically proven winning hooks only |
| `--info` | `#7FB2F5` | `#2457A8` | Queued and rendering |
| `--ok` | `#5CC98F` | `#2E7D4F` | Ready, approved, exported |
| `--warn` | `#F2C14E` | `#8A5D00` | Needs review, unsupported claim |
| `--error` | `#F47067` | `#B42318` | Failed renders, errors, destructive actions |

Chart series order: `--primary`, `--info`, `--ok`, `--ink-2`.

## 3. Typography
- **Headings & Landing:** Bricolage Grotesque (600, 700)
- **Interface:** Manrope (400, 500, 600, 700)
- **Timecodes & Variant Codes:** JetBrains Mono (400, 500, `font-variant-ligatures: none`, `tabular-nums`)
- **Ad Captions (5 scripts):** Baloo 2 (Latin & Devanagari), Baloo Tamma 2 (Kannada), Baloo Thambi 2 (Tamil), Baloo Tammudu 2 (Telugu)

Type scale:
- `display`: `clamp(40px, 5vw, 64px)` / `66px`, 700 (Landing hero only)
- `h1`: 28px / 34px, 700
- `h2`: 21px / 28px, 600
- `h3`: 17px / 24px, 600
- `body`: 15px / 24px, 400
- `body-sm`: 13px / 20px, 400
- `label`: 12px / 16px, 600 (sentence case)
- `timecode`: 12px / 16px, 500, tabular mono
- `figure-xl`: 40px / 44px, 700, tabular

## 4. Space, Layout, Shape & Shadows
- **Spacing tokens:** 4, 8, 12, 16, 20, 24, 32, 40, 56, 80 px
- **Page padding:** 24px desktop, 16px mobile; 24px header-to-content; 32px between sections; 16px inside cards; 8px icon-to-label
- **Control heights:** 32px (sm), 40px (default), 48px (lg); 44×44px min touch target on phones
- **Radii:** 6px (inputs, pills), 10px (buttons, cards), 16px (dialogs, sheets), 22px (phone-frame previews)
- **Shadows (from `beautiful-shadows`):** `--shadow-1` (popovers), `--shadow-2` (dialogs, demo frame), `--shadow-lift` (dragged clips)

## 5. Motion (GSAP 3 + `@gsap/react`)
Tokens in `client/src/motion/tokens.ts`:
- `dur.xs`: 0.1s, `dur.sm`: 0.18s, `dur.md`: 0.3s, `dur.lg`: 0.5s, `dur.hero`: 0.9–1.2s
- `ease.enter`: `power3.out`, `ease.exit`: `power2.in`, `ease.snap`: `expo.out`
- `stagger`: 0.035s (max 20 items), `distance`: 8–16px
- Reduced motion respected via `gsap.matchMedia()`.

## 6. 3D System (React Three Fiber)
- **"A wall of reels":** Gently curved wall of vertical phone frames displaying Kathana renderer frames. Used ONLY on `/`, `/login`, `/signup`, and onboarding completion. Lazy-loaded with WebP poster fallback.

## 7. Credits & Watermark
- Single source of truth: `shared/credits.ts` (`Designed and developed by MyDesignNexus`, `https://www.mydesignnexus.in/`, watermark `mydesignnexus`).
- Verified by `npm run check:credits` and `npm run lint:design`.
