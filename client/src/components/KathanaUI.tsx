/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import React from "react";
import {
  AlertCircle,
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Film,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { CREDIT, type AspectRatio, type LanguageCode } from "../../../shared/credits";
import { LANGUAGE_PACKS } from "../../../shared/languages";

export function Credit({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  return (
    <a
      href={CREDIT.url}
      target="_blank"
      rel="noopener noreferrer"
      title={`${CREDIT.line} (${CREDIT.url})`}
      className={`inline-flex items-center gap-2 type-body-sm text-[var(--ink-2)] hover:text-[var(--ink)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--primary)] rounded-sm ${className}`}
    >
      <span>{compact ? CREDIT.name : CREDIT.line}</span>
      <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-80" strokeWidth={1.5} aria-hidden="true" />
    </a>
  );
}

export function PlayheadDivider({ className = "" }: { className?: string }) {
  return (
    <div className={`relative w-full h-px bg-[var(--line)] ${className}`} aria-hidden="true">
      <div className="absolute left-0 -top-[3px] flex items-center">
        <span className="block w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-t-[6px] border-t-[var(--primary)]" />
      </div>
      <div className="absolute left-0 top-0 h-px w-24 bg-[var(--primary)]" />
    </div>
  );
}

export function PlayheadProgress({ percent }: { percent: number }) {
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div className="relative w-full h-2 rounded-sm bg-[var(--surface-2)] overflow-visible" role="progressbar" aria-valuenow={clamped} aria-valuemin={0} aria-valuemax={100}>
      <div
        className="h-full rounded-sm bg-[var(--primary)] transition-all duration-150"
        style={{ width: `${clamped}%` }}
      />
      <div
        className="absolute -top-1.5 -ml-[5px] w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-t-[6px] border-t-[var(--primary)] transition-all duration-150"
        style={{ left: `${clamped}%` }}
      />
    </div>
  );
}

export function StatusPill({ status }: { status: string }) {
  const s = status.toLowerCase();
  let color = "text-[var(--ink-2)] border-[var(--line)] bg-[var(--surface-2)]";
  let Icon = Clock;
  let label = status.replace(/_/g, " ");
  label = label.charAt(0).toUpperCase() + label.slice(1);

  if (["ready", "approved", "exported", "supported", "ok", "connected", "active"].includes(s)) {
    color = "text-[var(--ok)] border-[var(--ok)]/35 bg-[var(--ok)]/10";
    Icon = s === "exported" ? Download : CheckCircle2;
  } else if (["queued", "rendering", "in_review", "running"].includes(s)) {
    color = "text-[var(--info)] border-[var(--info)]/35 bg-[var(--info)]/10";
    Icon = s === "rendering" || s === "running" ? Loader2 : Clock;
  } else if (["flagged", "draft", "unsupported", "changes_requested", "overridden", "insufficient_data"].includes(s)) {
    color = "text-[var(--warn)] border-[var(--warn)]/35 bg-[var(--warn)]/10";
    Icon = s === "flagged" || s === "unsupported" ? ShieldAlert : AlertTriangle;
  } else if (["failed", "error", "revoked", "loser"].includes(s)) {
    color = "text-[var(--error)] border-[var(--error)]/35 bg-[var(--error)]/10";
    Icon = AlertCircle;
  } else if (s === "winner") {
    return <WinnerFlag />;
  }

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] border type-label whitespace-nowrap ${color}`}>
      <Icon className={`w-3.5 h-3.5 shrink-0 ${s === "rendering" || s === "running" ? "animate-spin" : ""}`} strokeWidth={1.5} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function WinnerFlag({ label = "Winning hook" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-[var(--winner)] text-[var(--on-winner)] type-label whitespace-nowrap">
      <Award className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <header className="mb-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-4">
        <div className="min-w-0">
          <h1 className="type-h1 text-[var(--ink)]">{title}</h1>
          {subtitle && <p className="type-body-sm text-[var(--ink-2)] mt-1">{subtitle}</p>}
        </div>
        {actions && <div className="flex items-center gap-2 flex-wrap shrink-0">{actions}</div>}
      </div>
      <PlayheadDivider />
    </header>
  );
}

export function KpiCard({
  label,
  value,
  meta,
  highlightWinner = false,
}: {
  label: string;
  value: string | number;
  meta?: string;
  highlightWinner?: boolean;
}) {
  return (
    <div className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px] p-4 flex flex-col justify-between gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="type-label text-[var(--ink-2)]">{label}</span>
        {highlightWinner && <WinnerFlag label="Proven" />}
      </div>
      <div className={`type-figure-xl ${highlightWinner ? "text-[var(--winner)]" : "text-[var(--ink)]"}`}>{value}</div>
      {meta && <div className="type-body-sm text-[var(--ink-2)]">{meta}</div>}
    </div>
  );
}

export function EmptyState({
  icon: Icon = Film,
  title,
  description,
  body,
  action,
}: {
  icon?: React.ComponentType<{ className?: string; strokeWidth?: number }> | React.ReactNode;
  title: string;
  description?: string;
  body?: string;
  action?: React.ReactNode;
}) {
  const renderedIcon =
    typeof Icon === "function" ? <Icon className="w-6 h-6" strokeWidth={1.5} /> : Icon;
  return (
    <div className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px] p-10 text-center flex flex-col items-center justify-center gap-3">
      <div className="w-12 h-12 rounded-[10px] bg-[var(--surface-2)] border border-[var(--line)] flex items-center justify-center text-[var(--primary)]">
        {renderedIcon}
      </div>
      <h2 className="type-h3 text-[var(--ink)]">{title}</h2>
      <p className="type-body-sm text-[var(--ink-2)] max-w-md">{description || body}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function MetricCard({
  label,
  value,
  hint,
  highlightWinner,
}: {
  label: string;
  value: string | number;
  hint?: string;
  highlightWinner?: boolean;
}) {
  return (
    <div className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px] p-4 flex flex-col justify-between gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="type-label text-[var(--ink-2)]">{label}</span>
        {highlightWinner && <WinnerFlag label="Proven" />}
      </div>
      <div className={`type-figure-xl ${highlightWinner ? "text-[var(--winner)]" : "text-[var(--ink)]"}`}>{value}</div>
      {hint && <div className="type-body-sm text-[var(--ink-2)]">{hint}</div>}
    </div>
  );
}

export function PlayheadBar({ percent }: { percent: number }) {
  const pct = Math.max(0, Math.min(100, Math.round(percent)));
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-2 rounded-full bg-[var(--surface-2)] border border-[var(--line)] overflow-hidden relative">
        <div className="h-full bg-[var(--primary)] transition-all" style={{ width: `${pct}%` }} />
      </div>
      <span className="type-timecode text-xs text-[var(--ink-2)] w-9 text-right">{pct}%</span>
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="bg-[var(--surface)] border border-[var(--error)]/40 rounded-[10px] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-[var(--error)] shrink-0 mt-0.5" strokeWidth={1.5} />
        <div>
          <h3 className="type-h3 text-[var(--ink)]">Could not load this view</h3>
          <p className="type-body-sm text-[var(--ink-2)] mt-0.5">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 h-10 px-4 rounded-[10px] bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] type-label hover:border-[var(--primary)] transition-colors"
        >
          <RefreshCw className="w-4 h-4" strokeWidth={1.5} />
          <span>Retry</span>
        </button>
      )}
    </div>
  );
}

export function SafeZoneOverlay({ preset = "reels" }: { preset: "reels" | "shorts" | "both" }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-20" aria-label={`Safe zone overlay for ${preset}`}>
      {/* Top unsafe area */}
      <div className="absolute top-0 left-0 right-0 h-[12%] bg-[var(--error)]/15 border-b border-dashed border-[var(--error)]/60 flex items-end justify-center pb-1">
        <span className="type-timecode text-[10px] text-[var(--error)]">TOP UNSAFE ({preset.toUpperCase()})</span>
      </div>
      {/* Right action rail unsafe area */}
      <div className="absolute top-[42%] right-0 bottom-[22%] w-[16%] bg-[var(--warn)]/15 border-l border-dashed border-[var(--warn)]/60 flex items-center justify-center">
        <span className="type-timecode text-[9px] text-[var(--warn)] -rotate-90 whitespace-nowrap">UI RAIL</span>
      </div>
      {/* Bottom caption/CTA unsafe area */}
      <div className="absolute bottom-0 left-0 right-0 h-[22%] bg-[var(--error)]/15 border-t border-dashed border-[var(--error)]/60 flex items-start justify-center pt-1">
        <span className="type-timecode text-[10px] text-[var(--error)]">BOTTOM UI SAFE LINE</span>
      </div>
    </div>
  );
}

export function PhoneFramePreview({
  aspectRatio = "9:16",
  brandName,
  brandColor = "#FF8A3D",
  productTitle,
  priceText,
  captionText,
  language = "en",
  ctaText,
  disclosureText,
  presenterName,
  presenterColor = "#FF8A3D",
  showSafeZones = true,
  safeZonePreset = "reels",
  aiLabelRequired = true,
  watermarkOn = true,
  sceneLabel = "HOOK",
}: {
  aspectRatio?: AspectRatio;
  brandName: string;
  brandColor?: string;
  productTitle: string;
  priceText: string;
  captionText: string;
  language?: LanguageCode;
  ctaText: string;
  disclosureText: string;
  presenterName?: string;
  presenterColor?: string;
  showSafeZones?: boolean;
  safeZonePreset?: "reels" | "shorts" | "both";
  aiLabelRequired?: boolean;
  watermarkOn?: boolean;
  sceneLabel?: string;
}) {
  const pack = LANGUAGE_PACKS[language] || LANGUAGE_PACKS.en;
  const aspectClass =
    aspectRatio === "9:16"
      ? "aspect-[9/16] w-[280px] sm:w-[310px]"
      : aspectRatio === "4:5"
        ? "aspect-[4/5] w-[300px] sm:w-[340px]"
        : "aspect-square w-[300px] sm:w-[340px]";

  return (
    <div
      className={`relative mx-auto ${aspectClass} rounded-[22px] bg-[var(--paper)] border-2 border-[var(--line)] overflow-hidden shadow-[var(--shadow-2)] flex flex-col justify-between p-4`}
    >
      {showSafeZones && aspectRatio === "9:16" && <SafeZoneOverlay preset={safeZonePreset} />}

      {/* Top safe bar */}
      <div className={`relative z-10 flex items-center justify-between gap-2 ${aspectRatio === "9:16" ? "mt-8" : "mt-1"}`}>
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--surface)] border border-[var(--line)] max-w-[60%]">
          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: brandColor }} />
          <span className="type-label text-[var(--ink)] truncate">{brandName}</span>
        </div>
        {aiLabelRequired && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)] text-[10px] font-semibold text-[var(--ink-2)] shrink-0">
            <Sparkles className="w-3 h-3 text-[var(--primary)]" strokeWidth={1.5} />
            Made with AI
          </span>
        )}
      </div>

      {/* Center product + caption */}
      <div className="relative z-10 flex-1 flex flex-col justify-center gap-3 my-2">
        <div className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px] p-3 flex items-center gap-3">
          <div
            className="w-11 h-11 rounded-[10px] flex items-center justify-center font-display font-bold text-sm text-[var(--on-primary)] shrink-0"
            style={{ backgroundColor: presenterColor }}
          >
            {(presenterName || brandName).slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="type-body-sm font-semibold text-[var(--ink)] line-clamp-2">{productTitle}</div>
            <div className="type-timecode text-[var(--primary)] mt-0.5">{priceText}</div>
          </div>
        </div>

        <div className="bg-[var(--surface)] border-l-[3px] border-[var(--primary)] rounded-[10px] p-3">
          <div className="type-timecode text-[var(--primary)] mb-1">{sceneLabel.toUpperCase()}</div>
          <p className={`text-[15px] leading-[1.4] font-bold text-[var(--ink)] caption-${language}`} style={{ fontFamily: pack.captionFont }}>
            {captionText}
          </p>
        </div>
      </div>

      {/* Bottom CTA + Disclosures + Watermark inside safe zone */}
      <div className={`relative z-10 flex flex-col gap-1.5 ${aspectRatio === "9:16" ? "mb-12" : "mb-1"}`}>
        <div className="w-full py-2 px-3 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] text-center type-label">
          {ctaText}
        </div>
        <div className="flex items-center justify-between gap-2 text-[10px] text-[var(--ink-2)]">
          <span className="truncate">{disclosureText}</span>
          {watermarkOn && <span className="type-timecode opacity-45 shrink-0">{CREDIT.watermark}</span>}
        </div>
      </div>
    </div>
  );
}
