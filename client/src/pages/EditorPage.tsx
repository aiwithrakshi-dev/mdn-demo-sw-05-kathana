/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Eye,
  Film,
  Loader2,
  Pause,
  Play,
  Redo2,
  Save,
  Undo2,
} from "lucide-react";
import { apiFetch, ApiError } from "../lib/api";
import { ErrorState, PhoneFramePreview } from "../components/KathanaUI";
import { formatDuration } from "../../../shared/languages";

const TRACKS = [
  { id: "scenes", label: "V1 · Scenes", color: "#FF8A3D" },
  { id: "captions", label: "T1 · Captions", color: "#C6F432" },
  { id: "voice", label: "A1 · Voiceover", color: "#34D399" },
  { id: "bgm", label: "A2 · BGM (-18 LUFS)", color: "#FBBF24" },
  { id: "disclosure", label: "G1 · Disclosure & AI", color: "#A3ACB9" },
];

export default function EditorPage() {
  const { timelineId } = useParams();
  const navigate = useNavigate();
  const [timeline, setTimeline] = useState<any>(null);
  const [script, setScript] = useState<any>(null);
  const [presenters, setPresenters] = useState<any[]>([]);
  const [voices, setVoices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [spec, setSpec] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [future, setFuture] = useState<any[]>([]);
  const [aspectRatio, setAspectRatio] = useState<"9:16" | "4:5" | "1:1">("9:16");
  const [showSafeZone, setShowSafeZone] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [playheadS, setPlayheadS] = useState(0);
  const [selectedSceneIdx, setSelectedSceneIdx] = useState(0);
  const [saving, setSaving] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  const load = () => {
    setLoading(true);
    Promise.all([apiFetch(`/timelines/${timelineId}`), apiFetch("/presenters"), apiFetch("/voices")])
      .then(([t, p, v]) => {
        setTimeline(t.timeline);
        setScript(t.script);
        setSpec(t.timeline.specJson);
        setAspectRatio((t.timeline.aspectRatio as any) || "9:16");
        setPresenters(p.presenters || []);
        setVoices(v.voices || []);
      })
      .catch((e) => setError(e instanceof ApiError ? e.message : "Could not load timeline."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [timelineId]);

  const totalDuration = (spec?.scenes || []).reduce((acc: number, s: any) => acc + (s.durationS || 4), 0) || 20;

  // Simulated playhead playback
  useEffect(() => {
    if (!playing) return;
    const iv = setInterval(() => {
      setPlayheadS((prev) => {
        const next = prev + 0.1;
        return next >= totalDuration ? 0 : next;
      });
    }, 100);
    return () => clearInterval(iv);
  }, [playing, totalDuration]);

  // Keyboard shortcuts: Space play/pause, J/K/L shuttle, Z/Shift+Z undo/redo
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (["INPUT", "TEXTAREA", "SELECT"].includes((e.target as HTMLElement)?.tagName)) return;
      if (e.code === "Space") {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.key === "j" || e.key === "J") {
        setPlayheadS((p) => Math.max(0, p - 2));
      } else if (e.key === "k" || e.key === "K") {
        setPlaying(false);
      } else if (e.key === "l" || e.key === "L") {
        setPlayheadS((p) => Math.min(totalDuration, p + 2));
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [history, future, spec, totalDuration]);

  const mutateSpec = (updater: (prev: any) => any) => {
    setHistory((h) => [...h.slice(-19), spec]);
    setFuture([]);
    setSpec((prev: any) => updater(prev));
  };

  const undo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setFuture((f) => [spec, ...f]);
    setSpec(prev);
  };

  const redo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setHistory((h) => [...h, spec]);
    setSpec(next);
  };

  const saveTimeline = async () => {
    setSaving(true);
    setStatusMsg("");
    try {
      await apiFetch(`/timelines/${timeline.id}`, {
        method: "PATCH",
        body: JSON.stringify({ aspectRatio, spec }),
      });
      setStatusMsg("Timeline saved.");
    } finally {
      setSaving(false);
    }
  };

  const queueRender = async () => {
    setRendering(true);
    setStatusMsg("");
    try {
      await saveTimeline();
      const res = await apiFetch("/renders", {
        method: "POST",
        body: JSON.stringify({
          scriptId: timeline.scriptId,
          timelineId: timeline.id,
          aspectRatio,
          language: script?.language || "en",
          presenterId: spec?.presenterId || undefined,
          voiceId: spec?.voiceId || undefined,
        }),
      });
      navigate(`/app/renders?highlight=${res.render.id}`);
    } catch (e) {
      setStatusMsg(e instanceof ApiError ? e.message : "Could not queue render.");
    } finally {
      setRendering(false);
    }
  };

  if (loading) return <div className="h-[70vh] rounded-[10px] bg-[var(--surface)] animate-pulse" />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const scenes = spec?.scenes || [];
  const activeScene = scenes[selectedSceneIdx] || scenes[0];

  return (
    <div className="flex flex-col gap-4">
      {/* Editor top bar */}
      <div className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link to={`/app/scripts/${timeline.scriptId}`} className="type-label text-[var(--primary)] inline-flex items-center gap-1">
            <ArrowLeft className="w-4 h-4" />
            <span>Script</span>
          </Link>
          <span className="text-[var(--line)]">|</span>
          <span className="type-timecode text-[var(--ink)]">{script?.variantCode} · {script?.language?.toUpperCase()}</span>
          {statusMsg && <span className="type-body-sm text-[var(--ok)]">{statusMsg}</span>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["9:16", "4:5", "1:1"] as const).map((ar) => (
            <button
              key={ar}
              type="button"
              onClick={() => setAspectRatio(ar)}
              className={`h-8 px-2.5 rounded-[6px] border type-timecode ${
                aspectRatio === ar ? "bg-[var(--primary)] text-[var(--on-primary)] border-[var(--primary)]" : "bg-[var(--surface-2)] border-[var(--line)] text-[var(--ink-2)]"
              }`}
            >
              {ar}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowSafeZone((s) => !s)}
            className={`h-8 px-2.5 rounded-[6px] border type-label flex items-center gap-1.5 ${
              showSafeZone ? "border-[var(--primary)] text-[var(--primary)]" : "border-[var(--line)] text-[var(--ink-2)]"
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Safe zones</span>
          </button>
          <button type="button" onClick={undo} disabled={history.length === 0} aria-label="Undo" className="h-8 w-8 rounded-[6px] border border-[var(--line)] flex items-center justify-center disabled:opacity-40">
            <Undo2 className="w-4 h-4" />
          </button>
          <button type="button" onClick={redo} disabled={future.length === 0} aria-label="Redo" className="h-8 w-8 rounded-[6px] border border-[var(--line)] flex items-center justify-center disabled:opacity-40">
            <Redo2 className="w-4 h-4" />
          </button>
          <button type="button" onClick={saveTimeline} disabled={saving} className="h-8 px-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)] type-label flex items-center gap-1.5">
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? "Saving..." : "Save"}</span>
          </button>
          <button type="button" onClick={queueRender} disabled={rendering} className="h-8 px-4 rounded-[6px] bg-[var(--primary)] text-[var(--on-primary)] type-label flex items-center gap-1.5">
            {rendering ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Film className="w-3.5 h-3.5" />}
            <span>{rendering ? "Queueing..." : "Render MP4"}</span>
          </button>
        </div>
      </div>

      {/* Main Editor Canvas + Right Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Preview Stage */}
        <div className="lg:col-span-7 bg-[var(--surface)] border border-[var(--line)] rounded-[10px] p-5 flex flex-col items-center justify-center gap-4">
          <PhoneFramePreview
            aspectRatio={aspectRatio}
            brandName={script?.brandName || "Kathana Studio"}
            productTitle={script?.productTitle || script?.variantCode || "Ad Variant"}
            priceText={script?.variantCode || "KTH"}
            captionText={activeScene?.onScreen || activeScene?.spoken || "Opening hook caption"}
            language={(script?.language as any) || "en"}
            ctaText={script?.ctaText || "Shop now"}
            disclosureText={spec?.disclosureText || "Paid partnership · Terms apply"}
            showSafeZones={showSafeZone}
            sceneLabel={`Scene ${selectedSceneIdx + 1} · ${activeScene?.role || "hook"}`}
          />

          {/* Transport Bar */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="h-9 px-4 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] type-label flex items-center gap-1.5"
            >
              {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{playing ? "Pause" : "Play"}</span>
            </button>
            <span className="type-timecode text-[var(--ink)]">
              {formatDuration(playheadS)} / {formatDuration(totalDuration)}
            </span>
            <span className="type-body-sm text-[var(--ink-2)] hidden sm:inline">Space · J/K/L shuttle · Cmd/Ctrl+Z undo</span>
          </div>
        </div>

        {/* Right Inspector */}
        <div className="lg:col-span-5 bg-[var(--surface)] border border-[var(--line)] rounded-[10px] p-5 flex flex-col gap-4">
          <h2 className="type-h2">Inspector</h2>

          <div>
            <label className="block type-label mb-1.5">Presenter</label>
            <select
              value={spec?.presenterId || ""}
              onChange={(e) => mutateSpec((p) => ({ ...p, presenterId: e.target.value ? Number(e.target.value) : null }))}
              className="w-full h-10 px-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)] type-body-sm"
            >
              <option value="">Default AI Presenter</option>
              {presenters.map((pr) => (
                <option key={pr.id} value={pr.id}>
                  {pr.name} ({pr.kind === "ai" ? "AI" : "Creator"})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block type-label mb-1.5">Voiceover</label>
            <select
              value={spec?.voiceId || ""}
              onChange={(e) => mutateSpec((p) => ({ ...p, voiceId: e.target.value ? Number(e.target.value) : null }))}
              className="w-full h-10 px-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)] type-body-sm"
            >
              <option value="">Auto local TTS ({script?.language?.toUpperCase()})</option>
              {voices.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.language.toUpperCase()} · {v.kind})
                </option>
              ))}
            </select>
          </div>

          {activeScene && (
            <div className="p-3.5 rounded-[10px] bg-[var(--surface-2)] border border-[var(--line)] flex flex-col gap-2.5">
              <div className="type-label text-[var(--primary)]">Selected Scene #{selectedSceneIdx + 1} ({activeScene.role})</div>
              <div>
                <label className="block type-label text-[var(--ink-2)] mb-1">Caption overlay</label>
                <input
                  value={activeScene.onScreen || ""}
                  onChange={(e) =>
                    mutateSpec((p) => ({
                      ...p,
                      scenes: p.scenes.map((sc: any, i: number) => (i === selectedSceneIdx ? { ...sc, onScreen: e.target.value } : sc)),
                    }))
                  }
                  className="w-full h-9 px-2.5 rounded-[6px] bg-[var(--paper)] border border-[var(--line)] type-body-sm"
                />
              </div>
              <div>
                <label className="block type-label text-[var(--ink-2)] mb-1">Duration (seconds)</label>
                <input
                  type="number"
                  min={2}
                  max={12}
                  value={activeScene.durationS || 4}
                  onChange={(e) =>
                    mutateSpec((p) => ({
                      ...p,
                      scenes: p.scenes.map((sc: any, i: number) => (i === selectedSceneIdx ? { ...sc, durationS: Number(e.target.value) } : sc)),
                    }))
                  }
                  className="w-24 h-9 px-2.5 rounded-[6px] bg-[var(--paper)] border border-[var(--line)] type-timecode"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block type-label mb-1.5">Disclosure line</label>
            <input
              value={spec?.disclosureText || ""}
              onChange={(e) => mutateSpec((p) => ({ ...p, disclosureText: e.target.value }))}
              className="w-full h-10 px-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)] type-body-sm"
            />
          </div>
        </div>
      </div>

      {/* 5-Track Timeline */}
      <div className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px] p-4 flex flex-col gap-2 overflow-x-auto">
        <div className="flex items-center justify-between mb-1">
          <span className="type-label text-[var(--ink-2)]">5-TRACK TIMELINE</span>
          <span className="type-timecode text-[var(--primary)]">{formatDuration(playheadS)}</span>
        </div>
        {TRACKS.map((track) => (
          <div key={track.id} className="flex items-center gap-3 min-w-[600px]">
            <div className="w-36 shrink-0 type-label text-[var(--ink-2)]">{track.label}</div>
            <div className="flex-1 h-9 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)] p-1 flex gap-1 relative overflow-hidden">
              {track.id === "scenes" ? (
                scenes.map((sc: any, idx: number) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedSceneIdx(idx)}
                    style={{ flexGrow: sc.durationS || 4 }}
                    className={`h-full rounded-[4px] px-2 text-left truncate type-label transition-colors ${
                      selectedSceneIdx === idx
                        ? "bg-[var(--primary)] text-[var(--on-primary)]"
                        : "bg-[var(--paper)] text-[var(--ink)] border border-[var(--line)]"
                    }`}
                  >
                    {sc.role} ({sc.durationS}s)
                  </button>
                ))
              ) : (
                <div className="h-full w-full rounded-[4px] px-2 flex items-center type-body-sm text-[var(--ink-2)]" style={{ borderLeft: `3px solid ${track.color}` }}>
                  {track.id === "captions" && `Baloo native captions (${script?.language?.toUpperCase()})`}
                  {track.id === "voice" && "Voiceover track (local TTS / recorded)"}
                  {track.id === "bgm" && "Subtle room tone / BGM bed"}
                  {track.id === "disclosure" && "Made with AI + Paid partnership disclosure"}
                </div>
              )}
              {/* Playhead indicator */}
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-[var(--primary)] pointer-events-none"
                style={{ left: `${Math.min(100, (playheadS / totalDuration) * 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
