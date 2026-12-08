# Kathana

**MDN-DEMO-SW-05** · demo project by [MyDesignNexus](https://github.com/aiwithrakshi-dev)

| | |
|---|---|
| Demo number | MDN-DEMO-SW-05 |
| Live demo | https://kathana-egqganna.manus.space/ |
| Prompt | https://drive.google.com/file/d/1nVLhxD4Y_nBZPmvEwyETGzEJraPT47vM/view?usp=sharing |
| Source archive | https://drive.google.com/file/d/1JNnJOzHIIwU57Dt8oDKQ-R5jWDX3hsg5/view?usp=sharing |
| Platform | manus.im |
| Developer | Rakshith |
| Licence | [MIT](LICENSE) |

---

# Kathana (ಕಥನ / कथन)

**Regional AI UGC Ad Studio for Indian D2C Brands & Agencies**

> Designed and developed by [MyDesignNexus](https://www.mydesignnexus.in/)

Kathana turns a single product URL into twenty hook-led video ad scripts across five Indian languages (**English, Hindi, Kannada, Tamil, and Telugu**) under a deterministic claims guard, renders real vertical (`9:16`), feed (`4:5`), and square (`1:1`) H.264 MP4 ads with native Baloo script captions and voiceover, enables private client approval links without account sign-up, and imports Ads Manager CSV results to crown statistically proven winning hooks via Beta-Binomial credible intervals.

## Demo Accounts (Password: `Demo@12345`)

| Role | Email | Workspace |
| --- | --- | --- |
| Owner | `owner@kesari.demo` | Kesari Creative Co. (4 brands) |
| Creative Lead | `creative@kesari.demo` | Kesari Creative Co. |
| Editor | `editor@kesari.demo` | Kesari Creative Co. |
| Analyst | `analyst@kesari.demo` | Kesari Creative Co. |
| Brand Owner | `owner@nimbe.demo` | Nimbe Naturals (strict claims guard) |
| Platform Admin | `admin@kathana.demo` | Platform Admin Console (`/admin`) |

## Key Routes

- `/` — Landing page with 3D Reel Wall, narrated product demo (`/#demo`), interactive 5-language script fan, and live rendered sample ads.
- `/demo-store` — Eight fictional Indian D2C product pages with real Product JSON-LD for live import testing.
- `/review/kesari-review-demo-2026` — Private tokenised Client Review Portal (no login required).
- `/app` — Studio Dashboard, Brands, Products, Script Studio, Timeline Editor (`/app/editor/:variantCode`), Render Queue (SSE), Batches & ZIP Export, Presenters & Encrypted Consents, Voices, Templates, Results & Hook Learning Board, Settings, Activity Log, and Living Style Guide (`/app/design-system`).
- `/admin` — Platform Admin Console.

## Verification & Documentation

- [Design System (`DESIGN.md`)](DESIGN.md)
- [Architecture & Decisions (`docs/DECISIONS.md`)](docs/DECISIONS.md)
- [Test Report (`docs/TEST_REPORT.md`)](docs/TEST_REPORT.md)
- [Post-Build UI Audit (`docs/UI_AUDIT_REPORT.md`)](docs/UI_AUDIT_REPORT.md)
- [Feature Execution Audit (`docs/FEATURE_AUDIT_REPORT.md`)](docs/FEATURE_AUDIT_REPORT.md)
- [Demo Video QA (`demo-video/QA.md`)](demo-video/QA.md)
- [Final Acceptance (`docs/ACCEPTANCE.md`)](docs/ACCEPTANCE.md)

## Commands

```bash
pnpm dev            # Start Express + Vite dev server on port 3000
pnpm build          # Production client + server build
pnpm check          # TypeScript check (tsc --noEmit)
pnpm test           # Run Vitest domain & API integration suite
pnpm seed           # Deterministic idempotent database + media seed
pnpm lint:design    # Enforce Kathana design system tokens
pnpm check:credits  # Verify MyDesignNexus attribution across files
```
