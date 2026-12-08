/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { AlertTriangle, ArrowLeft, CheckCircle2, Clapperboard, Loader2, Save, ShieldCheck, Sparkles } from "lucide-react";
import { apiFetch, ApiError } from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { EmptyState, ErrorState, PageHeader, PlayheadDivider, StatusPill } from "../components/KathanaUI";
import { SUPPORTED_LANGUAGES } from "../../../shared/credits";

export function ScriptsListPage() {
  const { role } = useAuth();
  const [searchParams] = useSearchParams();
  const [scripts, setScripts] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [langFilter, setLangFilter] = useState(searchParams.get("language") || "");
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const [genProductId, setGenProductId] = useState<number>(Number(searchParams.get("productId") || 0));
  const [genLang, setGenLang] = useState(searchParams.get("language") || "kn");
  const [generating, setGenerating] = useState(false);

  const canEdit = ["owner", "creative_lead", "editor"].includes(role || "");
  const canApprove = ["owner", "creative_lead"].includes(role || "");

  const load = () => {
    setLoading(true);
    const qs = new URLSearchParams();
    if (langFilter) qs.set("language", langFilter);
    if (statusFilter) qs.set("status", statusFilter);
    Promise.all([apiFetch(`/scripts?${qs.toString()}`), apiFetch("/products")])
      .then(([s, p]) => {
        setScripts(s.scripts || []);
        setProducts(p.products || []);
        if (p.products?.[0]) setGenProductId((prev) => prev || p.products[0].id);
      })
      .catch((e) => setError(e.message || "Could not load scripts."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [langFilter, statusFilter]);

  const handleGenerate20 = async () => {
    if (!genProductId) return;
    setGenerating(true);
    try {
      await apiFetch("/scripts/generate", {
        method: "POST",
        body: JSON.stringify({ productId: genProductId, language: genLang, count: 20, durationS: 20 }),
      });
      setLangFilter(genLang);
      load();
    } finally {
      setGenerating(false);
    }
  };

  const handleBulkApprove = async () => {
    if (selectedIds.length === 0) return;
    await apiFetch("/scripts/bulk-approve", { method: "POST", body: JSON.stringify({ scriptIds: selectedIds }) });
    setSelectedIds([]);
    load();
  };

  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Script Studio"
        subtitle="Generate 20 hook-led regional scripts per product and clear every claims-guard flag before rendering."
        actions={
          canEdit ? (
            <div className="flex flex-wrap items-center gap-2">
              <select value={genProductId} onChange={(e) => setGenProductId(Number(e.target.value))} className="h-10 px-3 rounded-[10px] bg-[var(--surface)] border border-[var(--line)] type-body-sm max-w-[200px]">
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.title}</option>
                ))}
              </select>
              <select value={genLang} onChange={(e) => setGenLang(e.target.value)} className="h-10 px-3 rounded-[10px] bg-[var(--surface)] border border-[var(--line)] type-label">
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>{l.name}</option>
                ))}
              </select>
              <button
                type="button"
                disabled={generating || !genProductId}
                onClick={handleGenerate20}
                className="h-10 px-4 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] type-label flex items-center gap-2"
              >
                {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" strokeWidth={1.75} />}
                <span>{generating ? "Generating..." : "Write 20"}</span>
              </button>
            </div>
          ) : undefined
        }
      />

      {/* Filter bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setLangFilter("")}
            className={`h-8 px-3 rounded-[6px] border type-label ${!langFilter ? "bg-[var(--primary)] text-[var(--on-primary)] border-[var(--primary)]" : "bg-[var(--surface)] border-[var(--line)] text-[var(--ink-2)]"}`}
          >
            All languages
          </button>
          {SUPPORTED_LANGUAGES.map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => setLangFilter(l.code)}
              className={`h-8 px-3 rounded-[6px] border type-label ${langFilter === l.code ? "bg-[var(--primary)] text-[var(--on-primary)] border-[var(--primary)]" : "bg-[var(--surface)] border-[var(--line)] text-[var(--ink-2)]"}`}
            >
              {l.name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-8 px-2.5 rounded-[6px] bg-[var(--surface)] border border-[var(--line)] type-label">
            <option value="">All statuses</option>
            <option value="approved">Approved</option>
            <option value="draft">Draft</option>
            <option value="flagged">Flagged (Claims)</option>
          </select>
          {canApprove && selectedIds.length > 0 && (
            <button type="button" onClick={handleBulkApprove} className="h-8 px-3 rounded-[6px] bg-[var(--ok)] text-[var(--on-primary)] type-label">
              Approve selected ({selectedIds.length})
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="h-64 rounded-[10px] bg-[var(--surface)] animate-pulse" />
      ) : scripts.length === 0 ? (
        <EmptyState icon={<Sparkles className="w-5 h-5" />} title="No scripts matching filters" body="Use Write 20 above to generate 20 hook-led variants for a product." />
      ) : (
        <div className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px] overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--line)] type-label text-[var(--ink-2)]">
                <th className="py-3 px-4 w-10">
                  <input
                    type="checkbox"
                    aria-label="Select all"
                    checked={selectedIds.length > 0 && selectedIds.length === scripts.slice(0, 50).length}
                    onChange={(e) => setSelectedIds(e.target.checked ? scripts.slice(0, 50).map((s) => s.id) : [])}
                  />
                </th>
                <th className="py-3 px-3">Variant</th>
                <th className="py-3 px-3">Lang</th>
                <th className="py-3 px-3">Archetype</th>
                <th className="py-3 px-3">Opening hook</th>
                <th className="py-3 px-3">Claims</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {scripts.slice(0, 80).map((s) => (
                <tr key={s.id} className="hover:bg-[var(--surface-2)]/60">
                  <td className="py-3 px-4">
                    <input
                      type="checkbox"
                      aria-label={`Select ${s.variantCode}`}
                      checked={selectedIds.includes(s.id)}
                      onChange={(e) =>
                        setSelectedIds((prev) => (e.target.checked ? [...prev, s.id] : prev.filter((x) => x !== s.id)))
                      }
                    />
                  </td>
                  <td className="py-3 px-3 type-timecode text-[var(--primary)]">{s.variantCode}</td>
                  <td className="py-3 px-3 type-label uppercase">{s.language}</td>
                  <td className="py-3 px-3 type-body-sm text-[var(--ink-2)] capitalize">{s.hookArchetype.replace(/_/g, " ")}</td>
                  <td className={`py-3 px-3 type-body-sm text-[var(--ink)] max-w-md truncate caption-${s.language}`}>{s.hookLine}</td>
                  <td className="py-3 px-3">
                    {s.claimsReportJson?.blockedCount > 0 ? (
                      <span className="inline-flex items-center gap-1 text-[var(--error)] type-label">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>{s.claimsReportJson.blockedCount} blocked</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[var(--ok)] type-label">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Clean</span>
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3"><StatusPill status={s.status} /></td>
                  <td className="py-3 px-4 text-right">
                    <Link to={`/app/scripts/${s.id}`} className="type-label text-[var(--primary)] hover:underline">
                      Open
                    </Link>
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

export function ScriptDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { role } = useAuth();
  const [data, setData] = useState<any>(null);
  const [beats, setBeats] = useState<any[]>([]);
  const [ctaText, setCtaText] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [actionMsg, setActionMsg] = useState("");
  const [substNote, setSubstNote] = useState("");

  const canEdit = ["owner", "creative_lead", "editor"].includes(role || "");
  const canApprove = ["owner", "creative_lead"].includes(role || "");

  const load = () => {
    setLoading(true);
    apiFetch(`/scripts/${id}`)
      .then((d) => {
        setData(d);
        setBeats(d.script.beatsJson || []);
        setCtaText(d.script.ctaText || "");
      })
      .catch((e) => setError(e instanceof ApiError ? e.message : "Could not load script."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [id]);

  const saveBeats = async () => {
    setSaving(true);
    setActionMsg("");
    try {
      const res = await apiFetch(`/scripts/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ beats, ctaText }),
      });
      setData((prev: any) => ({ ...prev, script: res.script }));
      setActionMsg(res.claimsReport.passed ? "Saved — claims guard clean." : `Saved — ${res.claimsReport.blockedCount} blocked claim(s) found.`);
    } finally {
      setSaving(false);
    }
  };

  const substantiateFlag = async (flagId: string) => {
    if (substNote.trim().length < 5) return;
    await apiFetch(`/scripts/${id}/substantiate`, {
      method: "POST",
      body: JSON.stringify({ flagId, note: substNote }),
    });
    setSubstNote("");
    load();
  };

  const approveScript = async () => {
    setActionMsg("");
    try {
      await apiFetch(`/scripts/${id}/approve`, { method: "POST" });
      setActionMsg("Script approved.");
      load();
    } catch (e) {
      setActionMsg(e instanceof ApiError ? e.message : "Cannot approve.");
    }
  };

  const openInEditor = async () => {
    const code = data?.script?.variantCode || id;
    navigate(`/app/editor/${code}`);
  };

  if (loading) return <div className="h-64 rounded-[10px] bg-[var(--surface)] animate-pulse" />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const script = data.script;
  const flags = script.claimsReportJson?.flags || [];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link to="/app/scripts" className="type-label text-[var(--primary)] inline-flex items-center gap-1 mb-2">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Script Studio</span>
        </Link>
        <PageHeader
          title={`${script.variantCode} · ${script.language.toUpperCase()} (${script.hookArchetype.replace(/_/g, " ")})`}
          subtitle={`${data.brand?.name || ""} · ${data.product?.title || ""} · ${script.durationS}s`}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill status={script.status} />
              {canApprove && script.status !== "approved" && (
                <button
                  type="button"
                  onClick={approveScript}
                  className="h-10 px-4 rounded-[10px] bg-[var(--ok)] text-[var(--on-primary)] type-label flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Approve</span>
                </button>
              )}
              {canEdit && (
                <button
                  type="button"
                  onClick={openInEditor}
                  className="h-10 px-4 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] type-label flex items-center gap-1.5"
                >
                  <Clapperboard className="w-4 h-4" />
                  <span>Open in Timeline Editor</span>
                </button>
              )}
            </div>
          }
        />
      </div>

      {actionMsg && (
        <div className="p-3 rounded-[10px] bg-[var(--surface)] border border-[var(--primary)] type-body-sm text-[var(--ink)]">{actionMsg}</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Beat Editor */}
        <div className="lg:col-span-7 bg-[var(--surface)] border border-[var(--line)] rounded-[10px] p-5 flex flex-col gap-4">
          <h2 className="type-h2">Script beats</h2>
          {beats.map((b, idx) => (
            <div key={b.id || idx} className="p-4 rounded-[10px] bg-[var(--surface-2)] border border-[var(--line)] flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="type-label text-[var(--primary)] uppercase">{b.role}</span>
                <span className="type-timecode text-[var(--ink-2)]">{b.durationS}s</span>
              </div>
              <label className="type-label text-[var(--ink-2)]">Spoken line</label>
              <textarea
                disabled={!canEdit}
                rows={2}
                value={b.spoken}
                onChange={(e) => {
                  const next = [...beats];
                  next[idx] = { ...b, spoken: e.target.value };
                  setBeats(next);
                }}
                className={`w-full p-2.5 rounded-[6px] bg-[var(--paper)] border border-[var(--line)] type-body-sm caption-${script.language}`}
              />
              <label className="type-label text-[var(--ink-2)]">On-screen caption</label>
              <input
                disabled={!canEdit}
                value={b.onScreen}
                onChange={(e) => {
                  const next = [...beats];
                  next[idx] = { ...b, onScreen: e.target.value };
                  setBeats(next);
                }}
                className="w-full h-9 px-2.5 rounded-[6px] bg-[var(--paper)] border border-[var(--line)] type-body-sm"
              />
            </div>
          ))}

          <div>
            <label className="block type-label mb-1.5">End-card CTA</label>
            <input disabled={!canEdit} value={ctaText} onChange={(e) => setCtaText(e.target.value)} className="w-full h-10 px-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)]" />
          </div>

          {canEdit && (
            <button type="button" disabled={saving} onClick={saveBeats} className="self-start h-10 px-5 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] type-label flex items-center gap-2">
              <Save className="w-4 h-4" />
              <span>{saving ? "Saving & scanning..." : "Save & re-scan claims"}</span>
            </button>
          )}
        </div>

        {/* Claims Guard Panel */}
        <div className="lg:col-span-5 bg-[var(--surface)] border border-[var(--line)] rounded-[10px] p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="type-h2 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[var(--primary)]" />
              <span>Claims guard</span>
            </h2>
            <span className={`type-label ${script.claimsReportJson?.passed ? "text-[var(--ok)]" : "text-[var(--error)]"}`}>
              {script.claimsReportJson?.passed ? "All clear" : `${script.claimsReportJson?.blockedCount} blocked`}
            </span>
          </div>
          <PlayheadDivider />

          {flags.length === 0 ? (
            <div className="p-4 rounded-[10px] bg-[var(--ok)]/10 border border-[var(--ok)]/30 type-body-sm text-[var(--ok)]">
              No unsubstantiated claims, banned words, superlatives or medical phrases detected.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {flags.map((f: any) => (
                <div key={f.id} className="p-4 rounded-[10px] bg-[var(--surface-2)] border border-[var(--error)]/40 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="type-label text-[var(--error)] uppercase">{f.rule.replace(/_/g, " ")}</span>
                    <StatusPill status={f.status === "blocked" ? "flagged" : "approved"} />
                  </div>
                  <div className="type-body-sm font-semibold text-[var(--ink)]">&ldquo;{f.phrase}&rdquo;</div>
                  <div className="type-body-sm text-[var(--ink-2)]">{f.reason}</div>
                  {f.suggestion && <div className="type-body-sm text-[var(--primary)]">Suggestion: {f.suggestion}</div>}
                  {f.status === "blocked" && canApprove && (
                    <div className="flex gap-2 pt-1">
                      <input
                        value={substNote}
                        onChange={(e) => setSubstNote(e.target.value)}
                        placeholder="Log substantiation source..."
                        className="flex-1 h-8 px-2.5 rounded-[6px] bg-[var(--paper)] border border-[var(--line)] type-body-sm"
                      />
                      <button type="button" onClick={() => substantiateFlag(f.id)} className="h-8 px-3 rounded-[6px] bg-[var(--primary)] text-[var(--on-primary)] type-label">
                        Substantiate
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
