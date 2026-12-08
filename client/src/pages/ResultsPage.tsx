/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BarChart3, RefreshCw, Sparkles, Upload } from "lucide-react";
import { apiFetch, ApiError } from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { EmptyState, ErrorState, PageHeader, PlayheadDivider, StatusPill, WinnerFlag } from "../components/KathanaUI";
import { formatRate } from "../../../shared/languages";

const SAMPLE_CSV = `Ad name,Impressions,3-second video plays,Clicks,Purchases,Amount spent (INR),Purchase conversion value
MFC_KTH-V1001_kn_9x16,14200,5680,410,62,4800,23560
MFC_KTH-V1002_en_9x16,11800,3420,240,28,4200,10640
MFC_KTH-V1003_hi_4x5,15600,6084,485,74,5100,28120
MFC_KTH-V1004_ta_1x1,9400,2820,198,21,3400,7980`;

export default function ResultsPage() {
  const { role } = useAuth();
  const navigate = useNavigate();
  const [board, setBoard] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showImport, setShowImport] = useState(false);
  const [csvText, setCsvText] = useState(SAMPLE_CSV);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [langFilter, setLangFilter] = useState("");

  const canImport = ["owner", "creative_lead", "analyst"].includes(role || "");

  const load = () => {
    setLoading(true);
    const qs = langFilter ? `?language=${langFilter}` : "";
    apiFetch(`/learning/board${qs}`)
      .then(setBoard)
      .catch((e) => setError(e.message || "Could not load learning board."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [langFilter]);

  const handleCsvImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice("");
    try {
      const res = await apiFetch("/results/import-csv", {
        method: "POST",
        body: JSON.stringify({ filename: "ads-manager-upload.csv", csvText }),
      });
      setNotice(`Imported ${res.rows ?? 0} rows (${res.matched ?? 0} matched to variants). Posteriors recomputed.`);
      setShowImport(false);
      load();
    } catch (err) {
      setNotice(err instanceof ApiError ? err.message : "CSV import failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleSimulatedSync = async () => {
    setBusy(true);
    setNotice("");
    try {
      const res = await apiFetch("/results/simulated-sync", { method: "POST" });
      setNotice(`Simulated Meta Insights sync complete: ${res.rows ?? 0} rows synced and posteriors updated.`);
      load();
    } finally {
      setBusy(false);
    }
  };

  const handleCreateNextBatch = async () => {
    setBusy(true);
    try {
      const res = await apiFetch("/learning/create-next-batch", { method: "POST" });
      navigate(`/app/scripts?language=${res.language || "kn"}`);
    } finally {
      setBusy(false);
    }
  };

  if (error) return <ErrorState message={error} onRetry={load} />;

  const stats = board?.stats || [];
  const chartData = stats.slice(0, 8).map((s: any) => ({
    name: `${s.hookArchetype.replace(/_/g, " ").slice(0, 14)} (${s.language.toUpperCase()})`,
    hookRate: Number(((s.posterior?.hookRateMean || 0) * 100).toFixed(1)),
    low90: Number(((s.posterior?.hookRateLow90 || 0) * 100).toFixed(1)),
  }));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Results & Hook Learning"
        subtitle="Beta-Binomial 90% credible intervals across category and language (minimum 5,000 impressions to crown a winner)."
        actions={
          canImport ? (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={handleSimulatedSync}
                className="h-10 px-3.5 rounded-[10px] bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--primary)] type-label flex items-center gap-1.5"
              >
                <RefreshCw className="w-4 h-4 text-[var(--primary)]" />
                <span>Sync Meta (Simulated)</span>
              </button>
              <button
                type="button"
                onClick={() => setShowImport((v) => !v)}
                className="h-10 px-4 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] type-label flex items-center gap-1.5"
              >
                <Upload className="w-4 h-4" />
                <span>Import Ads CSV</span>
              </button>
            </div>
          ) : undefined
        }
      />

      {notice && (
        <div className="p-3.5 rounded-[10px] bg-[var(--surface)] border border-[var(--primary)] type-body-sm text-[var(--ink)]">{notice}</div>
      )}

      {showImport && (
        <form onSubmit={handleCsvImport} className="bg-[var(--surface)] border border-[var(--primary)] rounded-[10px] p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="type-h2">Import Meta / Google Ads Manager CSV</h2>
            <span className="type-body-sm text-[var(--ink-2)]">Auto-matches KTH-Vxxxx variant codes</span>
          </div>
          <textarea
            rows={6}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="w-full p-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)] type-timecode text-xs"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowImport(false)} className="h-9 px-3 rounded-[6px] border border-[var(--line)] type-label">Cancel</button>
            <button type="submit" disabled={busy} className="h-9 px-4 rounded-[6px] bg-[var(--primary)] text-[var(--on-primary)] type-label">
              {busy ? "Importing..." : "Parse & recompute posteriors"}
            </button>
          </div>
        </form>
      )}

      {/* Next-batch recommendation banner */}
      {board?.recommendation && (
        <div className="bg-[var(--surface)] border border-[var(--winner)]/40 rounded-[10px] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <WinnerFlag />
              <span className="type-label text-[var(--ink-2)]">NEXT BATCH RECOMMENDATION</span>
            </div>
            <p className="type-h3 text-[var(--ink)]">{board.recommendation.summary}</p>
          </div>
          {["owner", "creative_lead"].includes(role || "") && (
            <button
              type="button"
              disabled={busy}
              onClick={handleCreateNextBatch}
              className="h-10 px-4 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] type-label flex items-center gap-2 shrink-0"
            >
              <Sparkles className="w-4 h-4" />
              <span>Create next batch</span>
            </button>
          )}
        </div>
      )}

      {/* Chart */}
      {chartData.length > 0 && (
        <section className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px] p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="type-h2">3-Second Hook Rate by Archetype (%)</h2>
            <select value={langFilter} onChange={(e) => setLangFilter(e.target.value)} className="h-8 px-2.5 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)] type-label">
              <option value="">All languages</option>
              <option value="en">English</option>
              <option value="hi">Hindi</option>
              <option value="kn">Kannada</option>
              <option value="ta">Tamil</option>
              <option value="te">Telugu</option>
            </select>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
                <XAxis dataKey="name" tick={{ fill: "var(--ink-2)", fontSize: 11 }} />
                <YAxis tick={{ fill: "var(--ink-2)", fontSize: 11 }} unit="%" />
                <Tooltip contentStyle={{ backgroundColor: "var(--surface)", borderColor: "var(--line)", color: "var(--ink)" }} />
                <Bar dataKey="hookRate" name="Mean Hook Rate %" fill="#FF8A3D" radius={[4, 4, 0, 0]} />
                <Bar dataKey="low90" name="90% Lower Bound %" fill="#C6F432" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      <PlayheadDivider />

      {/* Hook Leaderboard Table */}
      {loading ? (
        <div className="h-64 rounded-[10px] bg-[var(--surface)] animate-pulse" />
      ) : stats.length === 0 ? (
        <EmptyState icon={<BarChart3 className="w-5 h-5" />} title="No performance data yet" body="Import an Ads Manager CSV or run a simulated Meta sync to populate the Hook Learning Board." />
      ) : (
        <div className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px] overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--line)] type-label text-[var(--ink-2)]">
                <th className="py-3 px-4">Archetype</th>
                <th className="py-3 px-3">Category / Lang</th>
                <th className="py-3 px-3">Impressions</th>
                <th className="py-3 px-3">3s Hook Rate (90% CI)</th>
                <th className="py-3 px-3">CTR</th>
                <th className="py-3 px-4">Verdict</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {stats.map((s: any) => (
                <tr key={s.id}>
                  <td className="py-3 px-4 type-h3 capitalize">{s.hookArchetype.replace(/_/g, " ")}</td>
                  <td className="py-3 px-3 type-label uppercase text-[var(--ink-2)]">{s.category} · {s.language}</td>
                  <td className="py-3 px-3 type-timecode">{s.impressions.toLocaleString("en-IN")}</td>
                  <td className="py-3 px-3 type-timecode text-[var(--primary)]">
                    {formatRate(s.posterior?.hookRateMean || 0)} ({formatRate(s.posterior?.hookRateLow90 || 0)}–{formatRate(s.posterior?.hookRateHigh90 || 0)})
                  </td>
                  <td className="py-3 px-3 type-timecode">{formatRate(s.posterior?.ctrMean || 0)}</td>
                  <td className="py-3 px-4">
                    {s.posterior?.verdict === "winner" ? <WinnerFlag /> : <StatusPill status={s.posterior?.verdict || "too_early"} />}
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
