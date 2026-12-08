<!-- Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/) · mydesignnexus -->

# Kathana Test Report

- **Runner:** Vitest (`pnpm test`)
- **Suite:** `server/src/kathana.test.ts`
- **Result:** **13 / 13 PASSED (100%)**

## Domain Unit Tests (6 / 6 PASS)
1. **Claims Guard (Strict Block):** Flags unsubstantiated numbers, medical phrases, superlatives, and brand-configured banned words.
2. **Claims Guard (Honest Grounded Copy):** Passes scripts grounded in confirmed product facts.
3. **Beta-Binomial Hook Learning:** Enforces the 5,000-impression minimum (`insufficient_data` below floor) and crowns `winner` when the 90% credible interval exceeds baseline.
4. **SSRF Protection:** Rejects metadata (`169.254.169.254`), private RFC1918 (`10.0.0.5`, `192.168.1.1`), and loopback (`127.0.0.1`) addresses.
5. **Creator Consent Encryption:** AES-256-GCM encrypts and decrypts PII accurately without leaking plaintext.
6. **Variant Naming & Extraction:** Round-trips `KTH-Vxxxx` codes through underscore-delimited Ads Manager export filenames.

## Live API Integration, RBAC & Multi-Tenant Isolation Tests (7 / 7 PASS)
7. **`GET /api/health`:** Reports `Kathana` built by `MyDesignNexus`.
8. **RBAC Enforcement:** `analyst@kesari.demo` receives `403` on `POST /api/v1/brands` and `403` on `GET /api/v1/admin/overview`.
9. **Platform Admin Access:** `admin@kathana.demo` retrieves cross-org overview (`200`).
10. **Multi-Tenant Isolation:** `owner@nimbe.demo` receives `404` when attempting to read Kesari Creative Co.'s brand IDs.
11. **Claims Guard Enforcement:** Attempting to approve a flagged Nimbe script returns `409 Conflict`.
12. **Client Review Portal:** `GET /api/v1/review/kesari-review-demo-2026` returns `200` without authentication; unknown tokens return `404`.
13. **Batch ZIP Export:** `POST /api/v1/batches/:id/export` builds and streams a valid `application/zip` archive containing `CREDITS.txt`, rendered MP4s, and WebVTT captions.

## Static & Design Gates
- `pnpm check` (`tsc --noEmit`): **0 errors**
- `pnpm lint:design`: **PASSED (0 warnings)**
- `pnpm check:credits`: **PASSED**


---
*Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/) · mydesignnexus*
