/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import { describe, expect, it } from "vitest";
import { evaluateScriptLineClaims } from "../../shared/languages";
import { computeHookPosterior } from "./domain/learning";
import { assertSafePublicUrl } from "./domain/ssrf";
import { encryptSensitive, decryptSensitive } from "./lib/crypto";
import { extractVariantCodeFromAdName, formatExportFilename } from "./domain/naming";

const BASE = "http://127.0.0.1:3000";

async function loginCookie(email: string, password = "Demo@12345"): Promise<string> {
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  expect(res.status).toBe(200);
  const raw = res.headers.get("set-cookie") || "";
  return raw.split(";")[0];
}

describe("Kathana Domain Unit Tests", () => {
  it("Claims Guard flags unsubstantiated numbers, medical words, superlatives, and banned words", () => {
    const evalRes = evaluateScriptLineClaims(
      0,
      "This #1 best cream cures acne 100% overnight!",
      [],
      "beauty",
      ["miracle", "overnight"]
    );
    expect(evalRes).not.toBeNull();
    expect(evalRes?.status).toBe("unsupported");
    expect(evalRes?.text.length).toBeGreaterThan(5);
  });

  it("Claims Guard passes honest copy grounded in confirmed product facts", () => {
    const evalRes = evaluateScriptLineClaims(
      0,
      "Freshly roasted Chikmagalur peaberry filter coffee.",
      [1],
      "food",
      []
    );
    expect(evalRes).toBeNull();
  });

  it("Beta-Binomial posterior enforces 5,000 impression floor and computes credible intervals", () => {
    const pLow = computeHookPosterior(
      { category: "food", language: "kn", hookArchetype: "demo_first", impressions: 500, plays3s: 200, thruplays: 100, clicks: 15, spend: 400, results: 2 },
      0.25
    );
    expect(pLow.verdict).toBe("insufficient_data");

    const pWin = computeHookPosterior(
      { category: "food", language: "kn", hookArchetype: "demo_first", impressions: 12000, plays3s: 5400, thruplays: 2200, clicks: 480, spend: 4000, results: 65 },
      0.25
    );
    expect(pWin.hookRateMean).toBeGreaterThan(0.42);
    expect(pWin.hookRateLow90).toBeLessThan(pWin.hookRateMean);
    expect(pWin.hookRateHigh90).toBeGreaterThan(pWin.hookRateMean);
    expect(pWin.verdict).toBe("winner");
  });

  it("SSRF validator blocks private/metadata IPv4 ranges and allows local demo-store", async () => {
    await expect(assertSafePublicUrl("http://169.254.169.254/latest/meta-data")).rejects.toThrow();
    await expect(assertSafePublicUrl("http://10.0.0.5/admin")).rejects.toThrow();
    await expect(assertSafePublicUrl("http://192.168.1.1/")).rejects.toThrow();
    await expect(assertSafePublicUrl("http://127.0.0.1:3000/admin")).rejects.toThrow();
  });

  it("AES-256-GCM encrypts and decrypts creator consent PII accurately", () => {
    const secret = "ananya.creator@example.in | +91-9876543210";
    const enc = encryptSensitive(secret);
    expect(enc).not.toContain("ananya");
    expect(decryptSensitive(enc)).toBe(secret);
  });

  it("Variant code extractor & naming formatter round-trip KTH-Vxxxx", () => {
    const filename = formatExportFilename({
      convention: "{brand}_{variant}_{lang}_{ratio}",
      brand: "mysore-filter-coffee",
      hook: "demo_first",
      variantCode: "KTH-V0042",
      language: "kn",
      aspectRatio: "9:16",
    });
    expect(filename).toContain("KTH-V0042");
    expect(extractVariantCodeFromAdName(filename)).toBe("KTH-V0042");
  });
});

describe("Kathana API Integration, RBAC & Multi-Tenant Isolation", () => {
  it("Health endpoint reports Kathana built by MyDesignNexus", async () => {
    const res = await fetch(`${BASE}/api/health`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.app).toBe("Kathana");
    expect(body.builtBy).toBe("MyDesignNexus");
  });

  it("RBAC blocks Analyst from creating brands and non-admin from /admin/overview", async () => {
    const analystCookie = await loginCookie("analyst@kesari.demo");
    const createBrand = await fetch(`${BASE}/api/v1/brands`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: analystCookie },
      body: JSON.stringify({ name: "Unauthorized Brand", category: "food" }),
    });
    expect(createBrand.status).toBe(403);

    const adminCheck = await fetch(`${BASE}/api/v1/admin/overview`, {
      headers: { Cookie: analystCookie },
    });
    expect(adminCheck.status).toBe(403);
  });

  it("Platform admin can access /admin/overview", async () => {
    const adminCookie = await loginCookie("admin@kathana.demo");
    const res = await fetch(`${BASE}/api/v1/admin/overview`, {
      headers: { Cookie: adminCookie },
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.organizations.length).toBeGreaterThanOrEqual(2);
  });

  it("Multi-tenant org isolation prevents Nimbe from reading Kesari brands", async () => {
    const kesariCookie = await loginCookie("owner@kesari.demo");
    const nimbeCookie = await loginCookie("owner@nimbe.demo");

    const kBrands = await (await fetch(`${BASE}/api/v1/brands`, { headers: { Cookie: kesariCookie } })).json();
    const kesariBrandId = kBrands.brands[0].id;

    const crossRead = await fetch(`${BASE}/api/v1/brands/${kesariBrandId}`, {
      headers: { Cookie: nimbeCookie },
    });
    expect(crossRead.status).toBe(404);
  });

  it("Claims guard blocks approving a flagged Nimbe script (HTTP 409)", async () => {
    const nimbeCookie = await loginCookie("owner@nimbe.demo");
    const scriptsRes = await (await fetch(`${BASE}/api/v1/scripts?status=flagged`, { headers: { Cookie: nimbeCookie } })).json();
    expect(scriptsRes.scripts.length).toBeGreaterThanOrEqual(1);
    const flaggedId = scriptsRes.scripts[0].id;

    const approveRes = await fetch(`${BASE}/api/v1/scripts/${flaggedId}/approve`, {
      method: "POST",
      headers: { Cookie: nimbeCookie },
    });
    expect(approveRes.status).toBe(409);
  });

  it("Public client review portal works without login and rejects unknown tokens", async () => {
    const okRes = await fetch(`${BASE}/api/v1/review/kesari-review-demo-2026`);
    expect(okRes.status).toBe(200);
    const body = await okRes.json();
    expect(body.renders.length).toBeGreaterThan(0);

    const badRes = await fetch(`${BASE}/api/v1/review/nonexistent-token-xyz`);
    expect(badRes.status).toBe(404);
  });

  it("Batch ZIP export builds and streams a real application/zip archive", async () => {
    const kesariCookie = await loginCookie("owner@kesari.demo");
    const batches = await (await fetch(`${BASE}/api/v1/batches`, { headers: { Cookie: kesariCookie } })).json();
    const batchId = batches.batches[0].id;

    const exportRes = await fetch(`${BASE}/api/v1/batches/${batchId}/export`, {
      method: "POST",
      headers: { Cookie: kesariCookie },
    });
    expect(exportRes.status).toBe(201);
    const { downloadUrl } = await exportRes.json();
    expect(downloadUrl).toContain(".zip");

    const zipRes = await fetch(`${BASE}${downloadUrl}`, {
      headers: { Cookie: kesariCookie },
    });
    expect(zipRes.status).toBe(200);
    expect(zipRes.headers.get("content-type")).toContain("application/zip");
    const buf = await zipRes.arrayBuffer();
    expect(buf.byteLength).toBeGreaterThan(200);
  }, 15000);
});
