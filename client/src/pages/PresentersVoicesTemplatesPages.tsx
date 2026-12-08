/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import React, { useEffect, useRef, useState } from "react";
import { LayoutTemplate, Mic, ShieldCheck, ShieldOff, Square, UserCheck, Volume2 } from "lucide-react";
import { apiFetch } from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { ErrorState, PageHeader, StatusPill } from "../components/KathanaUI";

export function PresentersPage() {
  const { role } = useAuth();
  const [presenters, setPresenters] = useState<any[]>([]);
  const [consents, setConsents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const canManage = ["owner", "creative_lead"].includes(role || "");

  const load = () => {
    setLoading(true);
    Promise.all([apiFetch("/presenters"), apiFetch("/consents")])
      .then(([p, c]) => {
        setPresenters(p.presenters || []);
        setConsents(c.consents || []);
      })
      .catch((e) => setError(e.message || "Could not load presenters."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const revokeConsent = async (consentId: number) => {
    await apiFetch(`/consents/${consentId}/revoke`, { method: "POST" });
    load();
  };

  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Presenters & Consents"
        subtitle="AI presenters carry 'Made with AI' labels; creator likenesses require an active encrypted consent record."
      />

      {loading ? (
        <div className="h-48 rounded-[10px] bg-[var(--surface)] animate-pulse" />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {presenters.map((p) => (
              <div key={p.id} className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px] p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="type-h3 text-[var(--ink)]">{p.name}</span>
                  <span className="px-2 py-0.5 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)] type-label uppercase">
                    {p.kind === "ai" ? "Made with AI" : "Creator"}
                  </span>
                </div>
                <div className="type-body-sm text-[var(--ink-2)]">
                  Languages: {(p.languagesJson || []).map((l: string) => l.toUpperCase()).join(", ")}
                </div>
                {p.kind === "creator" && (
                  <div className="type-label flex items-center gap-1.5 text-[var(--ok)]">
                    <UserCheck className="w-4 h-4" />
                    <span>Consent #{p.consentId || "Linked"}</span>
                  </div>
                )}
              </div>
            ))}
          </div>

          <section className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px] p-5 flex flex-col gap-3">
            <h2 className="type-h2 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[var(--primary)]" />
              <span>Encrypted Creator Consent Ledger (AES-256-GCM)</span>
            </h2>
            {consents.length === 0 ? (
              <p className="type-body-sm text-[var(--ink-2)]">No creator consent records in this workspace.</p>
            ) : (
              consents.map((c) => (
                <div key={c.id} className="p-3.5 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="type-h3">{c.creatorName}</div>
                    <div className="type-body-sm text-[var(--ink-2)]">
                      Scope: {c.scope} · Expires: {new Date(c.expiresAt).toLocaleDateString("en-IN")}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusPill status={c.revokedAt ? "revoked" : "approved"} />
                    {!c.revokedAt && canManage && (
                      <button
                        type="button"
                        onClick={() => revokeConsent(c.id)}
                        className="h-8 px-3 rounded-[6px] border border-[var(--error)]/40 text-[var(--error)] type-label flex items-center gap-1"
                      >
                        <ShieldOff className="w-3.5 h-3.5" />
                        <span>Revoke</span>
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </section>
        </>
      )}
    </div>
  );
}

export function VoicesPage() {
  const [voices, setVoices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [recording, setRecording] = useState(false);
  const [recStatus, setRecStatus] = useState("");
  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const load = () => {
    setLoading(true);
    apiFetch("/voices")
      .then((d) => setVoices(d.voices || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const toggleRecording = async () => {
    if (recording && mediaRecRef.current) {
      mediaRecRef.current.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => chunksRef.current.push(e.data);
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecStatus("Voiceover sample recorded locally (ready for timeline attachment).");
      };
      mr.start();
      mediaRecRef.current = mr;
      setRecording(true);
      setRecStatus("Recording microphone...");
    } catch {
      setRecStatus("Microphone permission unavailable in this browser environment.");
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Voices & Audio"
        subtitle="Built-in local TTS voices for all five Indian languages plus browser microphone recording."
        actions={
          <button
            type="button"
            onClick={toggleRecording}
            className={`h-10 px-4 rounded-[10px] type-label flex items-center gap-2 ${
              recording ? "bg-[var(--error)] text-white" : "bg-[var(--primary)] text-[var(--on-primary)]"
            }`}
          >
            {recording ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            <span>{recording ? "Stop recording" : "Record voiceover"}</span>
          </button>
        }
      />

      {recStatus && (
        <div className="p-3 rounded-[10px] bg-[var(--surface)] border border-[var(--primary)] type-body-sm text-[var(--ink)]">{recStatus}</div>
      )}

      {loading ? (
        <div className="h-48 rounded-[10px] bg-[var(--surface)] animate-pulse" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {voices.map((v) => (
            <div key={v.id} className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px] p-4 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="type-h3">{v.name}</span>
                <Volume2 className="w-4 h-4 text-[var(--primary)]" strokeWidth={1.5} />
              </div>
              <div className="type-label text-[var(--ink-2)] uppercase">
                {v.language} · {v.kind === "local_tts" ? "Local TTS (AI)" : "Recorded"}
              </div>
              <div className="type-timecode text-[var(--ink-2)]">{v.voiceCode}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function TemplatesPage() {
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch("/templates")
      .then((d) => setTemplates(d.templates || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Ad Templates" subtitle="Proven D2C structures with pre-built safe zones and pacing." />
      {loading ? (
        <div className="h-48 rounded-[10px] bg-[var(--surface)] animate-pulse" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {templates.map((t) => (
            <div key={t.id} className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px] p-5 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="type-h3">{t.name}</span>
                <LayoutTemplate className="w-4 h-4 text-[var(--primary)]" strokeWidth={1.5} />
              </div>
              <span className="type-label text-[var(--primary)] uppercase">{t.category} · {t.aspectRatio}</span>
              <p className="type-body-sm text-[var(--ink-2)]">{t.description}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
