/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Copy, Download, ExternalLink, FolderKanban, Link2, Plus, Trash2 } from "lucide-react";
import { apiFetch, ApiError } from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { EmptyState, ErrorState, PageHeader, StatusPill } from "../components/KathanaUI";

export function BatchesListPage() {
  const { role } = useAuth();
  const [batches, setBatches] = useState<any[]>([]);
  const [brands, setBrands] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [name, setName] = useState("");
  const [brandId, setBrandId] = useState(0);

  const canCreate = ["owner", "creative_lead", "editor"].includes(role || "");

  const load = () => {
    setLoading(true);
    Promise.all([apiFetch("/batches"), apiFetch("/brands")])
      .then(([b, br]) => {
        setBatches(b.batches || []);
        setBrands(br.brands || []);
        if (br.brands?.[0]) setBrandId((prev) => prev || br.brands[0].id);
      })
      .catch((e) => setError(e.message || "Could not load batches."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const createBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/batches", { method: "POST", body: JSON.stringify({ brandId, name }) });
    setName("");
    setShowNew(false);
    load();
  };

  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Batches & Delivery"
        subtitle="Bundle rendered variants for brand client review and Ads Manager ZIP export."
        actions={
          canCreate ? (
            <button type="button" onClick={() => setShowNew((v) => !v)} className="h-10 px-4 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] type-label flex items-center gap-2">
              <Plus className="w-4 h-4" />
              <span>New batch</span>
            </button>
          ) : undefined
        }
      />

      {showNew && (
        <form onSubmit={createBatch} className="bg-[var(--surface)] border border-[var(--primary)] rounded-[10px] p-5 flex flex-wrap items-end gap-4">
          <div className="flex-1 min-w-[200px]">
            <label className="block type-label mb-1.5">Brand</label>
            <select value={brandId} onChange={(e) => setBrandId(Number(e.target.value))} className="w-full h-10 px-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)]">
              {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <div className="flex-1 min-w-[220px]">
            <label className="block type-label mb-1.5">Batch name</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Week 9 · Monsoon Launch" className="w-full h-10 px-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)]" />
          </div>
          <button type="submit" className="h-10 px-4 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] type-label">Create batch</button>
        </form>
      )}

      {loading ? (
        <div className="h-48 rounded-[10px] bg-[var(--surface)] animate-pulse" />
      ) : batches.length === 0 ? (
        <EmptyState icon={<FolderKanban className="w-5 h-5" />} title="No batches yet" body="Group rendered variants into a batch for client review and ZIP download." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {batches.map((b) => (
            <Link key={b.id} to={`/app/batches/${b.id}`} className="bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--primary)] rounded-[10px] p-5 flex flex-col gap-2 transition-colors">
              <div className="flex items-center justify-between gap-2">
                <span className="type-h3 text-[var(--ink)]">{b.name}</span>
                <StatusPill status={b.status} />
              </div>
              <div className="type-body-sm text-[var(--ink-2)]">{b.brandName} · Naming: <code className="type-timecode">{b.namingPattern}</code></div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function BatchDetailPage() {
  const { id } = useParams();
  const { role } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copiedToken, setCopiedToken] = useState("");

  const canShare = ["owner", "creative_lead"].includes(role || "");

  const load = () => {
    setLoading(true);
    apiFetch(`/batches/${id}`)
      .then(setData)
      .catch((e) => setError(e instanceof ApiError ? e.message : "Could not load batch."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [id]);

  const createReviewLink = async () => {
    await apiFetch(`/batches/${id}/review-link`, { method: "POST", body: JSON.stringify({ expiresInDays: 14 }) });
    load();
  };

  const revokeLink = async (linkId: number) => {
    await apiFetch(`/review-links/${linkId}`, { method: "DELETE" });
    load();
  };

  const exportZip = async () => {
    const res = await apiFetch(`/batches/${id}/export`, { method: "POST" });
    if (res.downloadUrl) window.location.href = res.downloadUrl;
  };

  if (loading) return <div className="h-64 rounded-[10px] bg-[var(--surface)] animate-pulse" />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link to="/app/batches" className="type-label text-[var(--primary)] inline-flex items-center gap-1 mb-2">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to batches</span>
        </Link>
        <PageHeader
          title={data.batch.name}
          subtitle={`${data.renders.length} variants · Naming pattern: ${data.batch.namingPattern}`}
          actions={
            <div className="flex flex-wrap gap-2">
              {canShare && (
                <button type="button" onClick={createReviewLink} className="h-10 px-4 rounded-[10px] bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--primary)] type-label flex items-center gap-1.5">
                  <Link2 className="w-4 h-4 text-[var(--primary)]" />
                  <span>Create review link</span>
                </button>
              )}
              <button
                type="button"
                onClick={exportZip}
                className="h-10 px-4 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] type-label inline-flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                <span>Download ZIP</span>
              </button>
            </div>
          }
        />
      </div>

      {/* Review links */}
      <section className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px] p-5 flex flex-col gap-3">
        <h2 className="type-h2">Client review links</h2>
        {(data.reviewLinks || []).length === 0 ? (
          <p className="type-body-sm text-[var(--ink-2)]">No active client review links yet.</p>
        ) : (
          (data.reviewLinks || []).map((rl: any) => {
            const fullUrl = `${window.location.origin}/review/${rl.token}`;
            return (
              <div key={rl.id} className="p-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)] flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="type-timecode text-[var(--ink)] truncate">{fullUrl}</div>
                  <div className="type-body-sm text-[var(--ink-2)]">
                    {rl.revokedAt ? "Revoked" : `Active · Expires ${new Date(rl.expiresAt).toLocaleDateString("en-IN")}`}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {!rl.revokedAt && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(fullUrl);
                          setCopiedToken(rl.token);
                        }}
                        className="h-8 px-2.5 rounded-[6px] border border-[var(--line)] type-label flex items-center gap-1"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>{copiedToken === rl.token ? "Copied" : "Copy"}</span>
                      </button>
                      <a href={`/review/${rl.token}`} target="_blank" rel="noopener noreferrer" className="h-8 px-2.5 rounded-[6px] bg-[var(--primary)] text-[var(--on-primary)] type-label inline-flex items-center gap-1">
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Open</span>
                      </a>
                      {canShare && (
                        <button type="button" onClick={() => revokeLink(rl.id)} className="h-8 px-2.5 rounded-[6px] border border-[var(--error)]/40 text-[var(--error)] type-label flex items-center gap-1">
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Revoke</span>
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </section>

      {/* Renders table */}
      <section className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px] overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[var(--line)] type-label text-[var(--ink-2)]">
              <th className="py-3 px-4">Variant</th>
              <th className="py-3 px-3">Language</th>
              <th className="py-3 px-3">Aspect</th>
              <th className="py-3 px-3">Export filename</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line)]">
            {data.renders.map((r: any) => (
              <tr key={r.id}>
                <td className="py-3 px-4 type-timecode text-[var(--primary)]">{r.variantCode}</td>
                <td className="py-3 px-3 type-label uppercase">{r.language}</td>
                <td className="py-3 px-3 type-timecode">{r.aspectRatio}</td>
                <td className="py-3 px-3 type-body-sm">{r.outputFilename}</td>
                <td className="py-3 px-4"><StatusPill status={r.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
