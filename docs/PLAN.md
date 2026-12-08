<!--
  Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
  mydesignnexus
-->

# Kathana Implementation Plan

## Phase 1: Skills and Plan
- [x] Read full specification and clone `claude-design-skills` for reference
- [x] Write `docs/PLAN.md`, `docs/SKILLS_USED.md`, `docs/DECISIONS.md`

## Phase 2: Design System & Credits
- [x] Create `shared/credits.ts`, `NOTICE`, `client/public/humans.txt`
- [ ] Create `DESIGN.md`, `client/src/styles/tokens.css`, Tailwind token bindings, Google Fonts (Bricolage Grotesque, Manrope, JetBrains Mono, Baloo 2 / Tamma 2 / Thambi 2 / Tammudu 2)
- [ ] Build core UI & domain components (`client/src/components/ui/`, `Credit`, `Playhead`, `StatusPill`, `PhoneFramePreview`, `SafeZoneOverlay`, `WinnerFlag`)
- [ ] Build GSAP motion primitives (`client/src/motion/`) and 3D Reel Wall (`client/src/components/ReelWall3D.tsx`)
- [ ] Build Living Style Guide at `/app/design-system`
- [ ] Create `scripts/lint-design.ts` (`lint:design`) and `scripts/check-credits.ts` (`check:credits`), plus Vite/esbuild banners and `X-Built-By` header

## Phase 3: Data Model & Seed (Manus MySQL + Drizzle ORM)
- [ ] Define full multi-tenant Drizzle schema in `drizzle/schema.ts` (organizations, users, sessions, memberships, invites, password_resets, brands, products, product_facts, hook_archetypes, scripts, claims, voices, presenters, consents, templates, timelines, jobs, renders, batches, exports, review_links, review_comments, approvals, ad_imports, ad_metrics, hook_stats, recommendations, integrations, outbox, usage_events, notifications, audit_log, job_runs, demo_video)
- [ ] Generate and apply migrations to Manus managed MySQL
- [ ] Build deterministic, idempotent `server/src/db/seed.ts` (`npm run seed`) with Kesari Creative Co. (agency), Nimbe Naturals (brand-direct), 6 demo accounts, 8 demo-store products, 40 multilingual hook archetypes, 320+ scripts, 140 renders, 6 batches, 3 CSV imports over 8 weeks
- [ ] Build `/demo-store/*` product pages with real JSON-LD and OG tags

## Phase 4: Auth, Roles & Tenant Isolation
- [ ] Implement bcryptjs password hashing, 10+ char policy, 5-attempt 15-min lockout, SHA-256 session cookies (`kt_session`, `HttpOnly`, `SameSite=None; Secure` for Preview compatibility)
- [ ] Implement `/api/v1/auth/*` (login, signup, logout, me, forgot-password, reset-password, invite accept)
- [ ] Implement `requireAuth`, `requireOrg`, `requireRole` middleware matching Section 3.2 matrix
- [ ] Build Login (with "Try a demo account" chips), Signup, Forgot Password, Reset Password, Invite pages

## Phase 5: Brands, Kits & Product Import
- [ ] Implement `/api/v1/brands/*` and `/api/v1/products/*`
- [ ] Implement SSRF-protected URL importer (`cheerio`, `robots.txt` check, JSON-LD/OG/visible text extraction, fact proposal with sources) + CSV & manual entry
- [ ] Build Brands, Brand Kit Editor (live 5-script caption preview, disclosures, substantiation), Products, Product Import & Fact Confirmation screens

## Phase 6: Hook Library, Language Packs, Script Writing & Claims Guard
- [ ] Build `shared/languages/` pacing & native templates for EN, HI, KN, TA, TE
- [ ] Build pure domain `claimsGuard` (hard rule: numbers, percentages, prices, durations, superlatives, therapeutic words, comparisons; stricter lists for beauty/health/kids; Creative Lead/Owner override with audit note)
- [ ] Build script generator (20 variants per language, <=3 per archetype, fact-linked claims)
- [ ] Build Script Board (language tabs, hook grouping, GSAP Flip fan-out, ClaimMarks, bulk approve, "Write 20 more") and Script Detail

## Phase 7: Voices, Presenters & Consents
- [ ] Build local TTS adapter (`espeak-ng` + ffmpeg normalization) and browser microphone recording upload
- [ ] Build stylised AI presenters (animated 2D SVG/GSAP characters, no real faces) and consented creator footage
- [ ] Build AES-256-GCM encrypted consent records, consent revocation blocking renders, and "Made with AI" labeling rules
- [ ] Build Presenters and Voices screens with consent management and in-browser recorder

## Phase 8: Templates, Renderer, Job Queue & Timeline Editor
- [ ] Build 6 ad templates (`render/templates/`) in 9:16, 4:5, 1:1 with Reels/Shorts safe zones, disclosures, AI label, and `mydesignnexus` watermark
- [ ] Build DB-backed job queue (`jobs` table with row locking, concurrency 2, retries 2, SSE progress stream `/api/v1/renders/stream`)
- [ ] Build headless Chromium + ffmpeg real MP4/WebVTT/thumbnail renderer (`render/worker.ts`)
- [ ] Build Timeline Editor (`/app/editor/:variantId`) with PhoneFramePreview, SafeZoneOverlay, 5-track Timeline, Inspector, keyboard shortcuts (Space, J, K, L, arrows, I/O), undo/redo

## Phase 9: Batches, Exports & Client Review
- [ ] Build Batch management, naming convention ZIP export (`archiver` with `CREDITS.txt`), and immutable approval locking
- [ ] Build tokenized public Client Review page (`/review/:token`) with timecoded comments and approve/request-changes flow

## Phase 10: Results Import, Simulated Meta Sync & Learning Board
- [ ] Build Ads Manager CSV import wizard (column mapping remembered, variant code matching, unmatched rows) and simulated Meta sync
- [ ] Build Beta-Binomial posterior calculator (90% credible interval vs category+language baseline, min 5,000 impressions)
- [ ] Build Hook Learning Board with WinnerFlags and "Create next batch" generator

## Phase 11: Settings, Team, Admin, Activity & Jobs
- [ ] Build Settings (workspace, languages, naming convention, integrations, team, data reset/export/delete, account), Activity, About (`/app/about`), Privacy, Terms
- [ ] Build Platform Admin console (`/admin`, `/admin/hooks`, `/admin/watermark`, `/admin/organizations`, `/admin/users`, `/admin/system`)
- [ ] Configure `node-cron` scheduled jobs with `job_runs` logging

## Phase 12: Landing Page
- [ ] Build `/` landing page in exact Section 12.1 order: Hero with 3D reel wall & SplitText -> Product Demo Video (`#demo`) -> Problem -> Pinned Scroll Story -> Interactive Script Fan -> 5-Language Renders -> Learning Board Demo -> Trust -> For Agencies & FAQ -> CTA -> Footer with MyDesignNexus credit

## Phase 13: Tests, Performance & Hardening
- [ ] Write Vitest unit tests (claims guard, pacing, naming, consent/AI label, winner stats, CSV mapping, SSRF guard, credits check)
- [ ] Write Supertest API tests (auth, lockout, roles, tenant isolation, review links)
- [ ] Write `docs/TEST_REPORT.md`

## Phase 14 & 15: Post-Build UI Audit & Feature Execution Audit
- [ ] Create `docs/SCREEN_INVENTORY.md`, `scripts/ui-audit.ts`, `docs/UI_AUDIT_REPORT.md`
- [ ] Create `docs/FEATURE_MATRIX.md`, `scripts/click-audit.ts`, `docs/FEATURE_AUDIT_REPORT.md`
- [ ] Fix any findings and re-verify

## Phase 16: Product Demo Video (Section 13)
- [ ] Write `demo-video/script.md` and `demo-video/narration.md`
- [ ] Generate narration audio with Manus TTS (`generate_speech`)
- [ ] Record finished app with Playwright/Chromium (`demo-video/record.ts`)
- [ ] Mix audio, burn in `mydesignnexus` watermark and 4s closing card, export 1080p MP4, 720p MP4, 1080p WebM, poster.webp, captions.en.vtt, chapters.vtt (`demo-video/build.ts`)
- [ ] Embed on `/` directly after hero and log `demo-video/QA.md`

## Phase 17: Final Acceptance Checklist & Deliverables
- [ ] Verify all Section 20 items in `docs/ACCEPTANCE.md`
- [ ] Update `README.md` with full documentation
- [ ] Save checkpoint and report deliverables
