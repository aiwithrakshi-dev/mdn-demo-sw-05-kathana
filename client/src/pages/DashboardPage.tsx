/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BarChart3, Film, FileText, FolderKanban, Package, Sparkles } from "lucide-react";
import { apiFetch } from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { ErrorState, MetricCard, PageHeader, PlayheadDivider, StatusPill, WinnerFlag } from "../components/KathanaUI";
import { Stagger } from "../motion/primitives";
import { formatRate } from "../../../shared/languages";

export default function DashboardPage() {
  const { org, role } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    setError("");
    apiFetch("/dashboard")
      .then(setData)
      .catch((e) => setError(e.message || "Could not load dashboard."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col gap-6">
        <div className="h-12 w-64 rounded-[10px] bg-[var(--surface)] animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-[10px] bg-[var(--surface)] border border-[var(--line)] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error) return <ErrorState message={error} onRetry={load} />;

  const c = data?.counts || {};
  const canEdit = ["owner", "creative_lead", "editor"].includes(role || "");

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={`Studio · ${org?.name || "Workspace"}`}
        subtitle="Import products, write five-language hook variants, render reels and crown winning hooks."
        actions={
          canEdit ? (
            <div className="flex flex-wrap gap-2">
              <Link
                to="/app/products"
                className="h-10 px-4 rounded-[10px] bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--primary)] type-label flex items-center gap-2"
              >
                <Package className="w-4 h-4 text-[var(--primary)]" strokeWidth={1.5} />
                <span>Import product</span>
              </Link>
              <Link
                to="/app/scripts"
                className="h-10 px-4 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] type-label flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4" strokeWidth={1.75} />
                <span>Write 20 scripts</span>
              </Link>
            </div>
          ) : undefined
        }
      />

      <Stagger className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard label="Scripts" value={c.scripts ?? 0} hint={`${c.brands ?? 0} brands · ${c.products ?? 0} products`} />
        <MetricCard label="Renders completed" value={c.rendersDone ?? 0} hint={`${c.renders ?? 0} total renders`} />
        <MetricCard label="Active batches" value={c.batches ?? 0} hint="Ready for review & ZIP export" />
        <MetricCard
          label="Render credits"
          value={`${c.renderCreditsUsed ?? 0} / ${c.renderCreditsLimit ?? 500}`}
          hint="Demo plan, no billing"
        />
      </Stagger>

      <PlayheadDivider />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Renders */}
        <section className="lg:col-span-7 bg-[var(--surface)] border border-[var(--line)] rounded-[10px] p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="type-h2 text-[var(--ink)] flex items-center gap-2">
              <Film className="w-4 h-4 text-[var(--primary)]" strokeWidth={1.5} />
              <span>Recent renders</span>
            </h2>
            <Link to="/app/renders" className="type-label text-[var(--primary)] flex items-center gap-1 hover:underline">
              <span>View queue</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="flex flex-col divide-y divide-[var(--line)]">
            {(data?.recentRenders || []).slice(0, 6).map((r: any) => (
              <div key={r.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="type-timecode text-[var(--primary)]">{r.variantCode}</span>
                    <span className="type-label text-[var(--ink-2)]">{r.language.toUpperCase()} · {r.aspectRatio}</span>
                  </div>
                  <div className="type-body-sm text-[var(--ink)] truncate">{r.outputFilename || "Queued render"}</div>
                </div>
                <StatusPill status={r.status} />
              </div>
            ))}
          </div>
        </section>

        {/* Top Hooks */}
        <section className="lg:col-span-5 bg-[var(--surface)] border border-[var(--line)] rounded-[10px] p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="type-h2 text-[var(--ink)] flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[var(--primary)]" strokeWidth={1.5} />
              <span>Winning hooks</span>
            </h2>
            <Link to="/app/results" className="type-label text-[var(--primary)] flex items-center gap-1 hover:underline">
              <span>Learning board</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="flex flex-col gap-3">
            {(data?.topHooks || []).length === 0 ? (
              <p className="type-body-sm text-[var(--ink-2)]">Import Ads Manager CSVs in Results to see Beta-Binomial hook rankings.</p>
            ) : (
              (data?.topHooks || []).slice(0, 4).map((h: any) => (
                <div key={h.id} className="p-3 rounded-[10px] bg-[var(--surface-2)] border border-[var(--line)] flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="type-label text-[var(--ink)] capitalize">{h.hookArchetype.replace(/_/g, " ")}</span>
                    {h.posterior?.verdict === "winner" ? <WinnerFlag /> : <StatusPill status={h.posterior?.verdict || "too_early"} />}
                  </div>
                  <div className="flex items-center justify-between type-body-sm text-[var(--ink-2)]">
                    <span>{h.category.toUpperCase()} · {h.language.toUpperCase()}</span>
                    <span className="type-timecode text-[var(--ink)]">Hook {formatRate(h.posterior?.hookRateMean || 0)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Quick navigation cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link to="/app/scripts" className="bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--primary)] rounded-[10px] p-4 flex items-center justify-between transition-colors">
          <div className="flex items-center gap-3">
            <FileText className="w-5 h-5 text-[var(--primary)]" strokeWidth={1.5} />
            <div>
              <div className="type-h3">Script Studio</div>
              <div className="type-body-sm text-[var(--ink-2)]">Claims guard &amp; 5-language variants</div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[var(--ink-2)]" />
        </Link>
        <Link to="/app/batches" className="bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--primary)] rounded-[10px] p-4 flex items-center justify-between transition-colors">
          <div className="flex items-center gap-3">
            <FolderKanban className="w-5 h-5 text-[var(--primary)]" strokeWidth={1.5} />
            <div>
              <div className="type-h3">Batches &amp; Review Links</div>
              <div className="type-body-sm text-[var(--ink-2)]">ZIP exports &amp; client approval</div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[var(--ink-2)]" />
        </Link>
        <Link to="/app/results" className="bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--primary)] rounded-[10px] p-4 flex items-center justify-between transition-colors">
          <div className="flex items-center gap-3">
            <BarChart3 className="w-5 h-5 text-[var(--primary)]" strokeWidth={1.5} />
            <div>
              <div className="type-h3">Results &amp; Hook Learning</div>
              <div className="type-body-sm text-[var(--ink-2)]">CSV import &amp; next-batch builder</div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[var(--ink-2)]" />
        </Link>
      </div>
    </div>
  );
}
