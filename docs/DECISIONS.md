<!--
  Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
  mydesignnexus
-->

# Architectural & Product Decisions

1. **Database Engine (Manus Managed MySQL + Drizzle ORM):** Uses the Manus-provisioned MySQL database via `DATABASE_URL` and `drizzle-orm/mysql2` with the idle-timeout connection pool (`maxIdle: 5`, `idleTimeout: 240_000`) to prevent dropped connections. Zero external databases.
2. **Custom Email/Password Auth & Preview Compatibility:** Replaced starter Manus OAuth with built-in email/password authentication (`bcryptjs` cost 12, 10+ char policy, 5-attempt 15-min lockout, SHA-256 hashed 32-byte `kt_session` cookie). Cookie sets `HttpOnly`, `Secure`, `SameSite=None` when served over HTTPS (including Manus Preview iframe) and `SameSite=Lax` on plain localhost HTTP, ensuring login works seamlessly in both embedded Preview and standalone tabs.
3. **API Architecture:** All application endpoints live under `/api/v1/*` with Express + Zod validation + `X-Built-By: MyDesignNexus` header, served from the same origin as the React SPA.
4. **Offline Local TTS & Video Rendering:** Uses `espeak-ng` + `ffmpeg` for zero-API-key local voice synthesis in all 5 languages, plus in-browser microphone recording. Video rendering uses headless Chromium (`/usr/bin/chromium` via `playwright-core`) driving GSAP timelines frame-by-frame piped into `ffmpeg` (H.264 High, AAC, `+faststart`, WebVTT captions, thumbnail).
5. **Product Demo Video Voiceover:** Generated using Manus's built-in TTS (`generate_speech`) with warm Indian-English voice, mixed with an app-generated music bed normalized to -16 LUFS, and labeled "Voiceover generated with AI."
6. **Honest Advertising & Safety:** Claims guard is deterministic and strict on beauty, health, and kids categories. No likeness cloning, no real faces in AI presenters (original stylised vector characters only), mandatory "Made with AI" safe-zone label, and AES-256-GCM encryption for creator contact details and consent records.
7. **Workspace Layout Compatibility:** Keeps Manus starter root structure (`client/`, `server/`, `shared/`, `drizzle/`) and adds `render/`, `demo-video/`, `docs/`, `scripts/` so `Dockerfile` and `pnpm build` work out of the box on Manus Cloud Hosting.
