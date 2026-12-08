<!--
  Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
  mydesignnexus
-->

# Design Skills Used (`aiwithrakshi-dev/claude-design-skills`)

Cloned into sandbox reference directory (`/tmp/claude-design-skills`) and applied across phases:

| Category | Skills Applied | Where Applied |
|---|---|---|
| **Design Foundations** | `no-ai-design-slop`, `design-taste-frontend`, `beautiful-shadows`, `ux-color`, `ux-typography`, `ux-layout-spacing-grids`, `ux-iconography` | `DESIGN.md`, `client/src/styles/tokens.css`, Tailwind scale replacement, charcoal + kesar palette, layered neutral shadows (`--shadow-1`, `--shadow-2`, `--shadow-lift`), anti-slop discipline |
| **Motion & 3D** | `gsap-core`, `gsap-react`, `gsap-timeline`, `gsap-scrolltrigger`, `gsap-plugins`, `gsap-performance`, `animation-systems`, `cinematic-gsap-lenis-motion-system`, `3d-feature-objects`, `emil-design-eng` | `client/src/motion/` (`useGSAP`, `gsap.matchMedia()` reduced motion, Flip script fan, playhead sweep, SplitText hero), `ReelWall3D.tsx` (R3F instanced frames with WebP fallback), Lenis on `/` |
| **Screens & Components** | `ux-login-signup`, `ux-onboarding`, `ux-dashboard`, `ux-tables`, `ux-cards`, `ux-inputs-and-forms`, `ux-buttons`, `ux-navigation`, `ux-modals-and-dialogs`, `ux-empty-states`, `ux-loaders-and-progress`, `ux-error-recovery`, `ux-landing-page`, `product-proof-saas` | All application screens, auth flows with demo chips, empty/loading/error states, virtualised tables, full-bleed timeline editor, client review portal |
| **Audit & Verification** | `ux-heuristics-audit`, `ux-accessibility-audit`, `ux-mobile-responsiveness-audit`, `audit-ai-design-slop`, `stitched-full-page-capture`, `workflow-score-to-target`, `audit-verify-explain-grade-5`, `iterate-until-verified`, `break-ui` | `scripts/ui-audit.ts`, `scripts/click-audit.ts`, `docs/UI_AUDIT_REPORT.md`, `docs/FEATURE_AUDIT_REPORT.md` |

Skipped: `ux-checkout-payment` (no payments/billing in Kathana).
