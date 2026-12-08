/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import React, { useEffect, useState } from "react";
import { Download, Film, RefreshCw } from "lucide-react";
import { apiFetch } from "../lib/api";
import { EmptyState, ErrorState, PageHeader, PlayheadBar, StatusPill } from "../components/KathanaUI";

export default function RendersPage() {
  const [renders, setRenders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [previewRender, setPreviewRender] = useState<any>(null);

  const load = () => {
    setLoading(true);
    const qs = statusFilter ? `?status=${statusFilter}` : "";
    apiFetch(`/renders${qs}`)
      .then((d) => setRenders(d.renders || []))
      .catch((e) => setError(e.message || "Could not load renders."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  // Live SSE stream for active render progress
  useEffect(() => {
    const es = new EventSource("/api/v1/renders/stream");
    es.onmessage = (evt) => {
      try {
        const msg = JSON.parse(evt.data);
        if (msg.type === "render_progress") {
          setRenders((prev) =>
            prev.map((r) =>
              r.id === msg.renderId
                ? { ...r, status: msg.status, progressPct: msg.progressPct, errorMessage: msg.errorMessage }
                : r
            )
          );
          if (msg.status === "done") load();
        }
      } catch {
        // ignore ping
      }
    };
    return () => es.close();
  }, []);

  const retryRender = async (id: number) => {
    await apiFetch(`/renders/${id}/retry`, { method: "POST" });
    load();
  };

  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Render Queue"
        subtitle="Real H.264 MP4 renders with Baloo native captions, voiceover, AI labels and safe-zone disclosures."
        actions={
          <div className="flex items-center gap-2">
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-9 px-3 rounded-[6px] bg-[var(--surface)] border border-[var(--line)] type-label">
              <option value="">All statuses</option>
              <option value="done">Done</option>
              <option value="rendering">Rendering</option>
              <option value="queued">Queued</option>
              <option value="failed">Failed</option>
            </select>
            <button type="button" onClick={load} className="h-9 px-3 rounded-[6px] bg-[var(--surface)] border border-[var(--line)] type-label flex items-center gap-1.5">
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
          </div>
        }
      />

      {previewRender && (
        <div className="bg-[var(--surface)] border border-[var(--primary)] rounded-[10px] p-5 flex flex-col md:flex-row gap-6 items-start">
          <div className="w-full md:w-64 aspect-[9/16] bg-[var(--paper)] rounded-[10px] overflow-hidden shrink-0">
            <video controls playsInline autoPlay poster={previewRender.thumbnailUrl || undefined} className="w-full h-full object-contain">
              <source src={previewRender.videoUrl} type="video/mp4" />
              {previewRender.captionsUrl && <track kind="captions" src={previewRender.captionsUrl} srcLang={previewRender.language} label={previewRender.language.toUpperCase()} default />}
            </video>
          </div>
          <div className="flex-1 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="type-timecode text-[var(--primary)]">{previewRender.variantCode} · {previewRender.language.toUpperCase()} · {previewRender.aspectRatio}</span>
              <button type="button" onClick={() => setPreviewRender(null)} className="type-label text-[var(--ink-2)] hover:text-[var(--ink)]">Close preview</button>
            </div>
            <div className="type-h3">{previewRender.outputFilename}</div>
            <div className="flex flex-wrap gap-2 pt-2">
              <a href={previewRender.videoUrl} download className="h-9 px-3 rounded-[6px] bg-[var(--primary)] text-[var(--on-primary)] type-label inline-flex items-center gap-1.5">
                <Download className="w-3.5 h-3.5" />
                <span>Download MP4</span>
              </a>
              {previewRender.captionsUrl && (
                <a href={previewRender.captionsUrl} download className="h-9 px-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)] type-label inline-flex items-center gap-1.5">
                  <Download className="w-3.5 h-3.5" />
                  <span>Download WebVTT</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="h-64 rounded-[10px] bg-[var(--surface)] animate-pulse" />
      ) : renders.length === 0 ? (
        <EmptyState icon={<Film className="w-5 h-5" />} title="No renders yet" body="Open any script in the Timeline Editor and click Render MP4." />
      ) : (
        <div className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px] overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--line)] type-label text-[var(--ink-2)]">
                <th className="py-3 px-4">Variant</th>
                <th className="py-3 px-3">Lang / Ratio</th>
                <th className="py-3 px-3">Filename</th>
                <th className="py-3 px-3">Progress</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {renders.slice(0, 60).map((r) => (
                <tr key={r.id} className="hover:bg-[var(--surface-2)]/50">
                  <td className="py-3 px-4 type-timecode text-[var(--primary)]">{r.variantCode}</td>
                  <td className="py-3 px-3 type-label uppercase">{r.language} · {r.aspectRatio}</td>
                  <td className="py-3 px-3 type-body-sm text-[var(--ink)] max-w-xs truncate">{r.outputFilename || "—"}</td>
                  <td className="py-3 px-3 w-40">
                    <PlayheadBar percent={r.progressPct ?? (r.status === "done" ? 100 : 0)} />
                  </td>
                  <td className="py-3 px-3"><StatusPill status={r.status} /></td>
                  <td className="py-3 px-4 text-right space-x-2">
                    {r.videoUrl && (
                      <button type="button" onClick={() => setPreviewRender(r)} className="type-label text-[var(--primary)] hover:underline">
                        Watch
                      </button>
                    )}
                    {r.status === "failed" && (
                      <button type="button" onClick={() => retryRender(r.id)} className="type-label text-[var(--warn)] hover:underline">
                        Retry
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
