/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import React, { useEffect, useState } from "react";
import { Download, RotateCcw, Send, Shield, Users } from "lucide-react";
import { apiFetch, ApiError } from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { Credit, ErrorState, PageHeader, PlayheadBar, PlayheadDivider, StatusPill, WinnerFlag } from "../components/KathanaUI";
import { CREDIT, SUPPORTED_LANGUAGES } from "../../../shared/credits";

export function SettingsPage() {
  const { org, role, refresh } = useAuth();
  const [members, setMembers] = useState<any[]>([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("editor");
  const [inviteResult, setInviteResult] = useState<any>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const isOwner = role === "owner";

  const load = () => {
    apiFetch("/settings")
      .then((d) => setMembers(d.members || []))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const sendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setInviteResult(null);
    try {
      const res = await apiFetch("/auth/invite", {
        method: "POST",
        body: JSON.stringify({ email: inviteEmail, role: inviteRole }),
      });
      setInviteResult(res);
      setInviteEmail("");
      load();
    } catch (err) {
      setMsg(err instanceof ApiError ? err.message : "Could not create invite.");
    } finally {
      setBusy(false);
    }
  };

  const resetDemo = async () => {
    setBusy(true);
    try {
      await apiFetch("/settings/reset-demo", { method: "POST" });
      await refresh();
      setMsg("Demo workspace reset requested.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-4xl">
      <PageHeader
        title="Workspace Settings"
        subtitle={`${org?.name} · Demo plan, no billing · ${org?.creditsUsed ?? 0} / ${org?.creditsLimit ?? 500} render credits used`}
      />

      {msg && <div className="p-3 rounded-[10px] bg-[var(--surface)] border border-[var(--primary)] type-body-sm">{msg}</div>}

      {/* Team Members */}
      <section className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px] p-5 flex flex-col gap-4">
        <h2 className="type-h2 flex items-center gap-2">
          <Users className="w-4 h-4 text-[var(--primary)]" />
          <span>Team &amp; Roles ({members.length})</span>
        </h2>
        <div className="divide-y divide-[var(--line)]">
          {members.map((m) => (
            <div key={m.id} className="py-2.5 flex items-center justify-between gap-3">
              <div>
                <div className="type-h3">{m.name}</div>
                <div className="type-body-sm text-[var(--ink-2)]">{m.email}</div>
              </div>
              <span className="px-2.5 py-0.5 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)] type-label uppercase">
                {m.role.replace("_", " ")}
              </span>
            </div>
          ))}
        </div>

        {isOwner && (
          <form onSubmit={sendInvite} className="pt-3 border-t border-[var(--line)] flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[200px]">
              <label className="block type-label mb-1">Invite email</label>
              <input type="email" required value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="teammate@brand.in" className="w-full h-10 px-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)]" />
            </div>
            <div>
              <label className="block type-label mb-1">Role</label>
              <select value={inviteRole} onChange={(e) => setInviteRole(e.target.value)} className="h-10 px-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)]">
                <option value="creative_lead">Creative lead</option>
                <option value="editor">Editor</option>
                <option value="analyst">Analyst</option>
              </select>
            </div>
            <button type="submit" disabled={busy} className="h-10 px-4 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] type-label flex items-center gap-1.5">
              <Send className="w-4 h-4" />
              <span>Send invite</span>
            </button>
          </form>
        )}

        {inviteResult?.demoInviteLink && (
          <div className="p-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--primary)]/40 type-body-sm">
            <div className="type-label text-[var(--primary)]">Demo mode — copy invitation link:</div>
            <code className="type-timecode break-all">{window.location.origin}{inviteResult.demoInviteLink}</code>
          </div>
        )}
      </section>

      {/* Data Export & Demo Reset */}
      <section className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px] p-5 flex flex-col gap-4">
        <h2 className="type-h2 flex items-center gap-2">
          <Shield className="w-4 h-4 text-[var(--primary)]" />
          <span>Data &amp; Demo Controls</span>
        </h2>
        <div className="flex flex-wrap gap-3">
          <a href="/api/v1/settings/export-workspace" download className="h-10 px-4 rounded-[10px] bg-[var(--surface-2)] border border-[var(--line)] hover:border-[var(--primary)] type-label inline-flex items-center gap-2">
            <Download className="w-4 h-4" />
            <span>Export workspace JSON</span>
          </a>
          {isOwner && (
            <button type="button" disabled={busy} onClick={resetDemo} className="h-10 px-4 rounded-[10px] border border-[var(--warn)]/50 text-[var(--warn)] type-label flex items-center gap-2">
              <RotateCcw className="w-4 h-4" />
              <span>Reset demo workspace</span>
            </button>
          )}
        </div>
      </section>

      <Credit />
    </div>
  );
}

export function ActivityPage() {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch("/activity")
      .then((d) => setEvents(d.events || []))
      .catch((e) => setError(e.message || "Could not load activity."))
      .finally(() => setLoading(false));
  }, []);

  if (error) return <ErrorState message={error} />;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Audit & Activity Log" subtitle="Immutable record of imports, claims guard overrides, approvals, renders and consent changes." />
      {loading ? (
        <div className="h-64 rounded-[10px] bg-[var(--surface)] animate-pulse" />
      ) : (
        <div className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px] divide-y divide-[var(--line)]">
          {events.map((ev) => (
            <div key={ev.id} className="p-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="type-label text-[var(--primary)]">{ev.action}</span>
                <span className="type-body-sm text-[var(--ink-2)] ml-2">{ev.entityType} #{ev.entityId}</span>
              </div>
              <span className="type-timecode text-[var(--ink-2)]">{new Date(ev.createdAt).toLocaleString("en-IN")}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function DesignSystemPage() {
  const SWATCHES = [
    { name: "--paper", label: "Paper" },
    { name: "--surface", label: "Surface" },
    { name: "--surface-2", label: "Surface 2" },
    { name: "--ink", label: "Ink" },
    { name: "--ink-2", label: "Ink 2" },
    { name: "--primary", label: "Kesar Primary" },
    { name: "--winner", label: "Chartreuse Winner" },
    { name: "--ok", label: "OK" },
    { name: "--warn", label: "Warn" },
    { name: "--error", label: "Error" },
  ];

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Kathana Living Style Guide"
        subtitle={`Design System: "Edit suite, kesar light" · ${CREDIT.line}`}
      />

      <section>
        <h2 className="type-h2 mb-3">Colour Tokens</h2>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {SWATCHES.map((s) => (
            <div key={s.name} className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px] p-3">
              <div className="h-12 rounded-[6px] border border-[var(--line)] mb-2" style={{ background: `var(${s.name})` }} />
              <div className="type-label">{s.label}</div>
              <div className="type-timecode text-[var(--ink-2)]">{s.name}</div>
            </div>
          ))}
        </div>
      </section>

      <PlayheadDivider />

      <section className="flex flex-col gap-3">
        <h2 className="type-h2">Typography &amp; Five-Script Caption Specimens</h2>
        <div className="type-display">Display · Bricolage Grotesque</div>
        <div className="type-h1">Heading 1 · Edit suite, kesar light</div>
        <div className="type-body">Body · Manrope 15px / 24px for crisp operational readability.</div>
        <div className="type-timecode text-[var(--primary)]">TIMECODE · 00:03:18 · KTH-V0001 · JETBRAINS MONO</div>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 pt-2">
          {SUPPORTED_LANGUAGES.map((l) => (
            <div key={l.code} className="p-3 rounded-[10px] bg-[var(--surface)] border border-[var(--line)]">
              <div className="type-label text-[var(--primary)]">{l.name}</div>
              <div className={`type-h3 mt-1 caption-${l.code}`}>{l.nativeName}</div>
            </div>
          ))}
        </div>
      </section>

      <PlayheadDivider />

      <section className="flex flex-col gap-4">
        <h2 className="type-h2">Core Components</h2>
        <div className="flex flex-wrap items-center gap-3">
          <StatusPill status="approved" />
          <StatusPill status="draft" />
          <StatusPill status="flagged" />
          <StatusPill status="rendering" />
          <StatusPill status="done" />
          <WinnerFlag />
        </div>
        <div className="max-w-md">
          <div className="type-label text-[var(--ink-2)] mb-1">Playhead Progress Bar (68%)</div>
          <PlayheadBar percent={68} />
        </div>
        <Credit />
      </section>
    </div>
  );
}
