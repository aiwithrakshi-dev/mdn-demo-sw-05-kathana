/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import React, { useEffect, useState } from "react";
import { Shield } from "lucide-react";
import { apiFetch } from "../lib/api";
import { ErrorState, MetricCard, PageHeader, PlayheadDivider } from "../components/KathanaUI";

export default function AdminPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    apiFetch("/admin/overview")
      .then(setData)
      .catch((e) => setError(e.message || "Admin access required."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <div className="h-64 rounded-[10px] bg-[var(--surface)] animate-pulse" />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Platform Admin Console"
        subtitle="Cross-organisation overview, render queue health and landing demo video telemetry."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard label="Organisations" value={data.organizations?.length ?? 0} />
        <MetricCard label="Users" value={data.users?.length ?? 0} />
        <MetricCard label="Total Renders" value={data.totalRenders ?? 0} />
        <MetricCard label="Scheduled Runs" value={data.jobRuns?.length ?? 0} hint="Worker & learning jobs" />
      </div>

      <PlayheadDivider />

      <section className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px] overflow-x-auto">
        <div className="p-4 border-b border-[var(--line)] flex items-center gap-2">
          <Shield className="w-4 h-4 text-[var(--primary)]" />
          <h2 className="type-h2">Organisations</h2>
        </div>
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[var(--line)] type-label text-[var(--ink-2)]">
              <th className="py-3 px-4">Name</th>
              <th className="py-3 px-3">Kind</th>
              <th className="py-3 px-3">Render Credits Used</th>
              <th className="py-3 px-4">Created</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line)]">
            {(data.organizations || []).map((o: any) => (
              <tr key={o.id}>
                <td className="py-3 px-4 type-h3">{o.name}</td>
                <td className="py-3 px-3 type-label uppercase text-[var(--ink-2)]">{o.kind}</td>
                <td className="py-3 px-3 type-timecode">{o.creditsUsed} / {o.creditsLimit}</td>
                <td className="py-3 px-4 type-body-sm text-[var(--ink-2)]">{new Date(o.createdAt).toLocaleDateString("en-IN")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
