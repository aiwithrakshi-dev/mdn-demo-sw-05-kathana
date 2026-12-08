/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CheckCircle2, Lock, MessageSquare, Send, ShieldAlert } from "lucide-react";
import { apiFetch, ApiError } from "../lib/api";
import { Credit, ErrorState, PlayheadDivider, StatusPill } from "../components/KathanaUI";
import { APP_NAME, CREDIT } from "../../../shared/credits";
import { formatDuration } from "../../../shared/languages";

const DEMO_CATALOG = [
  { slug: "mysore-peaberry-filter-coffee", brand: "Mysore Filter Coffee Co.", title: "Chikmagalur 80:20 Peaberry Filter Coffee Powder (500 g)", price: "₹380" },
  { slug: "mysore-brass-filter-set", brand: "Mysore Filter Coffee Co.", title: "Traditional 4-Cup Brass Filter & Davara Tumbler Set", price: "₹1,290" },
  { slug: "chandrika-chanderi-kurta-terracotta", brand: "Chandrika Ethnic Wear", title: "Terracotta Handloom Chanderi Cotton-Silk Kurta", price: "₹1,850" },
  { slug: "chandrika-indigo-blockprint-kurta", brand: "Chandrika Ethnic Wear", title: "Bagru Indigo Hand-Block Printed Cotton Kurta", price: "₹1,190" },
  { slug: "chandrika-ilkal-kasuti-saree", brand: "Chandrika Ethnic Wear", title: "Ilkal Pure Cotton Saree with Kasuti Pallu (6.2 m)", price: "₹3,450" },
  { slug: "nimbe-lemon-neem-facewash", brand: "Nimbe Naturals", title: "Cold-Pressed Lemon Peel & Neem Gentle Face Wash (150 ml)", price: "₹295" },
  { slug: "nimbe-bhringraj-hair-oil", brand: "Nimbe Naturals", title: "Cold-Pressed Sesame & Bhringraj Scalp Oil (200 ml)", price: "₹440" },
  { slug: "kaveri-cast-iron-dosa-tawa", brand: "Kaveri Cookware", title: "Pre-Seasoned 12-Inch Cast Iron Dosa Tawa (3.1 kg)", price: "₹1,495" },
];

export function ClientReviewPage() {
  const { token } = useParams();
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [clientName, setClientName] = useState("Brand Reviewer");
  const [commentDrafts, setCommentDrafts] = useState<Record<number, string>>({});
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = () => {
    setLoading(true);
    setError("");
    apiFetch(`/review/${token}`)
      .then((d) => setData(d))
      .catch((err) => setError(err instanceof ApiError ? err.message : "Could not load review batch."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [token]);

  const submitComment = async (renderId: number) => {
    const body = (commentDrafts[renderId] || "").trim();
    if (body.length < 2) return;
    setBusyId(renderId);
    try {
      await apiFetch(`/review/${token}/comments`, {
        method: "POST",
        body: JSON.stringify({ renderId, author: clientName, timecodeMs: 3000, body }),
      });
      setCommentDrafts((prev) => ({ ...prev, [renderId]: "" }));
      load();
    } finally {
      setBusyId(null);
    }
  };

  const submitDecision = async (renderId: number, decision: "approved" | "changes_requested") => {
    setBusyId(renderId);
    try {
      await apiFetch(`/review/${token}/approve`, {
        method: "POST",
        body: JSON.stringify({ renderId, author: clientName, decision }),
      });
      load();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--paper)] text-[var(--ink)] flex flex-col justify-between">
      <div>
        <header className="bg-[var(--surface)] border-b border-[var(--line)] px-4 lg:px-8 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="type-label text-[var(--primary)]">{data?.brand?.name || APP_NAME} · Client Review</div>
            <h1 className="type-h1 text-[var(--ink)]">{data?.batch?.name || "Batch Review"}</h1>
          </div>
          <div className="flex items-center gap-3">
            <label className="type-body-sm text-[var(--ink-2)]" htmlFor="reviewer-name">Your name:</label>
            <input
              id="reviewer-name"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              className="h-9 px-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)] type-body-sm w-44"
            />
          </div>
        </header>

        <main className="max-w-[1440px] mx-auto px-4 lg:px-8 py-8">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-[460px] rounded-[10px] bg-[var(--surface)] border border-[var(--line)] animate-pulse" />
              ))}
            </div>
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {(data?.renders || []).map((r: any) => (
                <div key={r.id} className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px] overflow-hidden flex flex-col">
                  <div className="aspect-[9/16] max-h-[380px] bg-[var(--paper)]">
                    {r.videoUrl ? (
                      <video controls playsInline preload="metadata" poster={r.thumbnailUrl || undefined} className="w-full h-full object-contain">
                        <source src={r.videoUrl} type="video/mp4" />
                        {r.captionsUrl && <track kind="captions" src={r.captionsUrl} srcLang={r.language} label={r.language.toUpperCase()} default />}
                      </video>
                    ) : (
                      <div className="w-full h-full flex items-center justify-center type-body-sm text-[var(--ink-2)]">Preview ready after render</div>
                    )}
                  </div>

                  <div className="p-4 flex-1 flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="type-timecode text-[var(--primary)]">{r.variantCode} · {r.language.toUpperCase()} · {r.aspectRatio}</span>
                      <StatusPill status={r.status} />
                    </div>
                    <p className="type-body-sm text-[var(--ink)]">{r.hookLine}</p>

                    {/* Comments thread */}
                    <div className="border-t border-[var(--line)] pt-3 flex flex-col gap-2">
                      <div className="type-label text-[var(--ink-2)] flex items-center gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>Comments ({r.comments?.length || 0})</span>
                      </div>
                      {(r.comments || []).map((c: any) => (
                        <div key={c.id} className="p-2.5 rounded-[6px] bg-[var(--surface-2)] type-body-sm">
                          <div className="flex items-center justify-between text-[var(--ink-2)] text-xs mb-0.5">
                            <span className="font-semibold text-[var(--ink)]">{c.author}</span>
                            <span className="type-timecode">{formatDuration((c.timecodeMs || 0) / 1000)}</span>
                          </div>
                          <div>{c.body}</div>
                        </div>
                      ))}
                      <div className="flex gap-2">
                        <input
                          value={commentDrafts[r.id] || ""}
                          onChange={(e) => setCommentDrafts((p) => ({ ...p, [r.id]: e.target.value }))}
                          placeholder="Add timecoded note..."
                          className="flex-1 h-9 px-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)] type-body-sm"
                        />
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() => void submitComment(r.id)}
                          aria-label="Send comment"
                          className="h-9 px-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)] hover:border-[var(--primary)]"
                        >
                          <Send className="w-4 h-4" strokeWidth={1.5} />
                        </button>
                      </div>
                    </div>

                    {/* Approve / Request changes */}
                    <div className="mt-auto pt-3 border-t border-[var(--line)] flex items-center gap-2">
                      {r.lockedImmutable ? (
                        <div className="w-full py-2 px-3 rounded-[6px] bg-[var(--ok)]/10 border border-[var(--ok)]/35 text-[var(--ok)] type-label flex items-center justify-center gap-1.5">
                          <Lock className="w-3.5 h-3.5" strokeWidth={1.5} />
                          <span>Approved &amp; locked immutable</span>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={busyId === r.id}
                            onClick={() => void submitDecision(r.id, "approved")}
                            className="flex-1 h-10 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] type-label flex items-center justify-center gap-1.5"
                          >
                            <CheckCircle2 className="w-4 h-4" strokeWidth={1.75} />
                            <span>Approve</span>
                          </button>
                          <button
                            type="button"
                            disabled={busyId === r.id}
                            onClick={() => void submitDecision(r.id, "changes_requested")}
                            className="h-10 px-3 rounded-[10px] bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] type-label flex items-center gap-1.5"
                          >
                            <ShieldAlert className="w-4 h-4 text-[var(--warn)]" strokeWidth={1.5} />
                            <span>Changes</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>

      <footer className="border-t border-[var(--line)] bg-[var(--surface)] px-4 lg:px-8 py-5 flex items-center justify-between flex-wrap gap-3">
        <Credit />
        <span className="type-body-sm text-[var(--ink-2)]">Private review link scoped strictly to this batch</span>
      </footer>
    </div>
  );
}

export function DemoStoreIndexPage() {
  return (
    <div className="min-h-screen bg-[var(--paper)] text-[var(--ink)] flex flex-col justify-between">
      <div className="max-w-[1200px] w-full mx-auto px-4 lg:px-6 py-10">
        <div className="flex items-center justify-between mb-4">
          <Link to="/" className="type-label text-[var(--primary)]">&larr; Back to {APP_NAME}</Link>
          <Link to="/app/products" className="type-label text-[var(--ink-2)] hover:text-[var(--ink)]">Import into Studio &rarr;</Link>
        </div>
        <h1 className="type-h1 mb-2">Kathana Demo Store</h1>
        <p className="type-body-sm text-[var(--ink-2)] mb-6">
          Eight fictional Indian D2C product pages with real Product JSON-LD, Open Graph metadata and original SVG artwork for live import testing.
        </p>
        <PlayheadDivider className="mb-8" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {DEMO_CATALOG.map((item) => (
            <a
              key={item.slug}
              href={`/demo-store/${item.slug}`}
              className="bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--primary)] rounded-[10px] overflow-hidden flex flex-col transition-colors"
            >
              <img src={`/demo-store/img/${item.slug}.svg`} alt={item.title} width={400} height={400} className="w-full aspect-square object-cover" />
              <div className="p-4 flex flex-col gap-1">
                <span className="type-label text-[var(--ink-2)]">{item.brand}</span>
                <span className="type-h3 text-[var(--ink)] line-clamp-2">{item.title}</span>
                <span className="type-timecode text-[var(--primary)] mt-1">{item.price}</span>
              </div>
            </a>
          ))}
        </div>
      </div>
      <footer className="border-t border-[var(--line)] bg-[var(--surface)] px-4 lg:px-6 py-5">
        <div className="max-w-[1200px] mx-auto flex items-center justify-between">
          <Credit />
          <span className="type-body-sm text-[var(--ink-2)]">Fictional demo catalogue</span>
        </div>
      </footer>
    </div>
  );
}

export function LegalPage({ kind }: { kind: "privacy" | "terms" }) {
  return (
    <div className="min-h-screen bg-[var(--paper)] text-[var(--ink)] flex flex-col justify-between">
      <div className="max-w-[760px] w-full mx-auto px-4 py-12">
        <Link to="/" className="type-label text-[var(--primary)]">&larr; Back to {APP_NAME}</Link>
        <h1 className="type-h1 mt-4 mb-2">{kind === "privacy" ? "Privacy Policy" : "Terms of Service"}</h1>
        <PlayheadDivider className="my-6" />
        <div className="flex flex-col gap-4 type-body text-[var(--ink-2)]">
          {kind === "privacy" ? (
            <>
              <p>{APP_NAME} stores workspace data in its managed relational database scoped strictly by organisation ID. Creator contact details and consent records are encrypted at rest using AES-256-GCM.</p>
              <p>Session cookies (`kt_session`) store only a random token whose SHA-256 hash is kept on the server. No third-party ad trackers or analytics scripts are loaded.</p>
              <p>Workspace owners can export workspace JSON or reset demo data at any time from Settings &rarr; Data.</p>
            </>
          ) : (
            <>
              <p>{APP_NAME} is an honest-advertising regional UGC studio. Users must confirm image rights before importing product pages and must not publish unsubstantiated medical, therapeutic or comparative claims.</p>
              <p>AI-generated presenters and synthetic voices carry visible &ldquo;Made with AI&rdquo; disclosures and digital-source metadata. Creator likeness or voice recordings require a valid, non-revoked consent record.</p>
              <p>{CREDIT.line} ({CREDIT.url}).</p>
            </>
          )}
        </div>
      </div>
      <footer className="border-t border-[var(--line)] bg-[var(--surface)] px-4 py-5">
        <div className="max-w-[760px] mx-auto">
          <Credit />
        </div>
      </footer>
    </div>
  );
}
