/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import React, { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Lenis from "lenis";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  FileCheck2,
  Film,
  Globe2,
  Lock,
  Moon,
  Play,
  ShieldCheck,
  Sparkles,
  Sun,
} from "lucide-react";
import { apiFetch } from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { Credit, PlayheadDivider, WinnerFlag } from "../components/KathanaUI";
import { Stagger } from "../motion/primitives";
import { MOTION } from "../motion/tokens";
import { APP_NAME, APP_NAME_NATIVE, CREDIT, SUPPORTED_LANGUAGES, type LanguageCode } from "../../../shared/credits";
import { formatRate } from "../../../shared/languages";

const ReelWall3D = lazy(() => import("../components/ReelWall3D"));

interface DemoVideoMeta {
  version: string;
  files: { mp4_1080p: string; mp4_720p: string; webm_1080p?: string };
  captionsPath: string;
  chaptersPath: string;
  posterPath: string;
  transcript: string;
  chapters: Array<{ title: string; startS: number; endS: number }>;
  durationS: number;
}

export default function LandingPage() {
  const { authenticated, theme, toggleTheme } = useAuth();
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const playBtnRef = useRef<HTMLButtonElement>(null);

  const [demoMeta, setDemoMeta] = useState<DemoVideoMeta | null>(null);
  const [videoStarted, setVideoStarted] = useState(false);
  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const [showcase, setShowcase] = useState<{ renders: any[]; hooks: any[]; learningSample: any[] }>({
    renders: [],
    hooks: [],
    learningSample: [],
  });
  const [fanLang, setFanLang] = useState<LanguageCode>("kn");
  const [activeStep, setActiveStep] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [isMobileWidth, setIsMobileWidth] = useState(false);

  // Lenis smooth scroll on landing page only
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setIsMobileWidth(window.innerWidth < 768);
    if (reduced) return;
    const lenis = new Lenis({ duration: 1.0, smoothWheel: true });
    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);
    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  useEffect(() => {
    apiFetch("/demo-video")
      .then((d) => setDemoMeta(d.demoVideo || null))
      .catch(() => {});
    apiFetch("/public/showcase")
      .then((d) => setShowcase(d))
      .catch(() => {});
  }, []);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".hero-stagger", {
          opacity: 0,
          y: MOTION.distance,
          duration: MOTION.dur.hero,
          stagger: 0.08,
          ease: MOTION.ease.enter,
          clearProps: "transform,opacity",
        });
      });
    },
    { scope: rootRef }
  );

  const scrollToDemo = () => {
    const el = document.getElementById("demo");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
      setTimeout(() => playBtnRef.current?.focus(), 450);
    }
  };

  const startDemoVideo = () => {
    setVideoStarted(true);
    apiFetch("/demo-video/play", { method: "POST" }).catch(() => {});
    setTimeout(() => {
      videoRef.current?.play().catch(() => {});
    }, 60);
  };

  const seekChapter = (startS: number) => {
    if (!videoStarted) {
      setVideoStarted(true);
      apiFetch("/demo-video/play", { method: "POST" }).catch(() => {});
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.currentTime = startS;
          videoRef.current.play().catch(() => {});
        }
      }, 120);
    } else if (videoRef.current) {
      videoRef.current.currentTime = startS;
      videoRef.current.play().catch(() => {});
    }
  };

  const demoDuration = demoMeta?.durationS || 75;
  const fallbackMp4 = showcase.renders[0]?.videoUrl || "";
  const videoMp4 = demoMeta
    ? isMobileWidth
      ? demoMeta.files.mp4_720p
      : demoMeta.files.mp4_1080p
    : fallbackMp4;

  const videoJsonLd = demoMeta
    ? {
        "@context": "https://schema.org",
        "@type": "VideoObject",
        name: `See ${APP_NAME} in ${demoDuration} seconds`,
        description: `${APP_NAME} product walkthrough: product import, five-language scripts with claims guard, timeline editor, render queue, client review and hook learning.`,
        thumbnailUrl: demoMeta.posterPath,
        contentUrl: demoMeta.files.mp4_1080p,
        duration: `PT${demoDuration}S`,
        author: { "@type": "Organization", name: CREDIT.name, url: CREDIT.url },
      }
    : null;

  const WORKFLOW_STEPS = [
    {
      title: "Import",
      heading: "Paste a product URL, confirm sourced facts",
      body: "Kathana reads Product JSON-LD, Open Graph tags and visible specifications, downloads imagery after rights confirmation, and links every claim back to a verifiable source.",
    },
    {
      title: "Scripts",
      heading: "Twenty hook-led variants per language",
      body: "Generate structured 15, 20 or 30-second scripts in English, Hindi, Kannada, Tamil and Telugu. The claims guard blocks unsubstantiated promises before approval.",
    },
    {
      title: "Render",
      heading: "Vertical 9:16, 4:5 and 1:1 with native captions",
      body: "Render real H.264 MP4s with local TTS or recorded voice, Baloo captions in five scripts, Reels and Shorts safe zones, disclosures and required AI labels.",
    },
    {
      title: "Review",
      heading: "One private link for brand approval",
      body: "Share a tokenised batch link with brand clients. They leave timecoded comments and approve without creating an account, locking approved versions immutable.",
    },
    {
      title: "Learn",
      heading: "Crown winning hooks with credible intervals",
      body: "Import Ads Manager CSV exports. Kathana matches variants by code (KTH-Vxxxx), computes Beta-Binomial posteriors by category and language, and proposes the next batch.",
    },
  ];

  const FAQS = [
    {
      q: "Do we need external API keys or a paid subscription to try Kathana?",
      a: "No. Product import, five-language script generation, the claims guard, local TTS voiceover, Chromium + FFmpeg rendering, ZIP export and Ads Manager CSV learning all run inside the app with zero external API keys and no billing.",
    },
    {
      q: "Does Kathana invent testimonials, ratings or medical claims?",
      a: "Never. Every numeric, comparative, superlative or therapeutic claim must link to a confirmed product fact or a logged substantiation note. Beauty, health and kids categories enforce stricter lists.",
    },
    {
      q: "How are AI presenters and creator footage handled?",
      a: "AI presenters are original stylised 2D illustrations labelled 'Made with AI' inside safe zones. Creator footage requires a valid, AES-256-GCM encrypted consent record covering the brand; revoking consent blocks future renders.",
    },
    {
      q: "Can brand clients approve videos without signing up?",
      a: "Yes. Creative leads and owners generate expiring, revocable review links scoped strictly to one batch. Clients watch, add timecoded comments and approve directly.",
    },
  ];

  return (
    <div ref={rootRef} className="min-h-screen bg-[var(--paper)] text-[var(--ink)]">
      {videoJsonLd && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(videoJsonLd) }} />
      )}

      {/* Top Navigation */}
      <header className="sticky top-0 z-40 bg-[var(--paper)]/95 border-b border-[var(--line)]">
        <div className="max-w-[1440px] mx-auto px-4 lg:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-[6px] bg-[var(--primary)] text-[var(--on-primary)] font-display font-bold text-base flex items-center justify-center">
              ಕ
            </span>
            <span className="font-display font-bold text-[20px] tracking-tight">{APP_NAME}</span>
            <span className="hidden sm:inline type-body-sm text-[var(--ink-2)]">{APP_NAME_NATIVE}</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 type-body-sm text-[var(--ink-2)]" aria-label="Landing sections">
            <a href="#demo" className="hover:text-[var(--ink)]">Tour</a>
            <a href="#workflow" className="hover:text-[var(--ink)]">Workflow</a>
            <a href="#languages" className="hover:text-[var(--ink)]">Five languages</a>
            <a href="#trust" className="hover:text-[var(--ink)]">Claims guard</a>
            <Link to="/demo-store" className="hover:text-[var(--ink)]">Demo store</Link>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              className="w-10 h-10 rounded-[10px] border border-[var(--line)] bg-[var(--surface)] flex items-center justify-center text-[var(--ink-2)] hover:text-[var(--ink)]"
            >
              {theme === "dark" ? <Sun className="w-4 h-4" strokeWidth={1.5} /> : <Moon className="w-4 h-4" strokeWidth={1.5} />}
            </button>
            <Link
              to={authenticated ? "/app" : "/login"}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] type-label hover:opacity-95 transition-opacity"
            >
              <span>{authenticated ? "Open studio" : "Try the demo"}</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
            </Link>
          </div>
        </div>
      </header>

      {/* SECTION 1: HERO */}
      <section className="max-w-[1440px] mx-auto px-4 lg:px-6 pt-12 pb-16 lg:pt-20 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-7 flex flex-col gap-6">
            <div className="hero-stagger inline-flex items-center gap-2 self-start px-3 py-1 rounded-[6px] bg-[var(--surface)] border border-[var(--line)] type-label text-[var(--ink-2)]">
              <Film className="w-3.5 h-3.5 text-[var(--primary)]" strokeWidth={1.5} />
              <span>Regional AI UGC ad studio for Indian D2C brands &amp; agencies</span>
            </div>

            <h1 className="hero-stagger type-display text-[var(--ink)]">
              Twenty ads by lunch. In five languages.
            </h1>

            <p className="hero-stagger text-[17px] leading-[28px] text-[var(--ink-2)] max-w-[60ch]">
              Import a product page, write twenty hook-led scripts in English, Hindi, Kannada, Tamil and Telugu under a strict claims guard, render vertical videos with native captions and voiceover, and learn which hooks win.
            </p>

            <div className="hero-stagger flex flex-wrap items-center gap-3 pt-2">
              <Link
                to={authenticated ? "/app" : "/login"}
                className="inline-flex items-center gap-2 h-12 px-6 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] font-semibold text-[15px] hover:opacity-95 transition-opacity"
              >
                <span>Try the demo</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
              </Link>
              <button
                type="button"
                onClick={scrollToDemo}
                className="inline-flex items-center gap-2 h-12 px-6 rounded-[10px] bg-[var(--surface)] border border-[var(--line)] text-[var(--ink)] font-semibold text-[15px] hover:border-[var(--primary)] transition-colors"
              >
                <Play className="w-4 h-4 text-[var(--primary)]" strokeWidth={1.75} />
                <span>Watch the {demoDuration}-second tour</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 hero-stagger">
            <Suspense
              fallback={
                <div className="h-[380px] rounded-[16px] bg-[var(--surface)] border border-[var(--line)] flex items-center justify-center type-body-sm text-[var(--ink-2)]">
                  Loading reel wall...
                </div>
              }
            >
              <ReelWall3D className="h-[360px] lg:h-[420px]" />
            </Suspense>
          </div>
        </div>
      </section>

      {/* SECTION 2: PRODUCT DEMO VIDEO (DIRECTLY AFTER HERO — NOTHING IN BETWEEN) */}
      <section id="demo" className="max-w-[1440px] mx-auto px-4 lg:px-6 py-14 lg:py-20 border-t border-[var(--line)]">
        <div className="max-w-[1120px] mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="type-h1 text-[var(--ink)]">See {APP_NAME} in {demoDuration} seconds</h2>
              <p className="type-body-sm text-[var(--ink-2)] mt-1">
                Real screen recording of the studio — product import, five-language scripts, editor, render queue, client review and hook learning.
              </p>
            </div>
            <span className="type-label text-[var(--ink-2)] px-2.5 py-1 rounded-[6px] bg-[var(--surface)] border border-[var(--line)] self-start sm:self-auto">
              Voiceover generated with AI.
            </span>
          </div>

          {/* Reserved 16:9 frame prevents CLS */}
          <div className="relative w-full aspect-video rounded-[16px] bg-[var(--surface)] border border-[var(--line)] overflow-hidden shadow-[var(--shadow-2)]">
            {!videoStarted ? (
              <div className="relative w-full h-full flex items-center justify-center bg-[var(--paper)]">
                {demoMeta?.posterPath ? (
                  <img
                    src={demoMeta.posterPath}
                    alt={`${APP_NAME} ${demoDuration}-second product demo video poster`}
                    width={1920}
                    height={1080}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-6 text-center">
                    <span className="type-timecode text-[var(--primary)]">00:00 / 01:15 · 1080P PRODUCT WALKTHROUGH</span>
                    <p className="type-h2 text-[var(--ink)] max-w-lg">
                      From Mysore Filter Coffee product URL to five-language vertical ads and proven winning hooks
                    </p>
                  </div>
                )}
                <button
                  ref={playBtnRef}
                  type="button"
                  onClick={startDemoVideo}
                  aria-label={`Play ${APP_NAME} ${demoDuration}-second product tour`}
                  className="absolute inset-0 m-auto w-20 h-20 rounded-full bg-[var(--primary)] text-[var(--on-primary)] flex items-center justify-center shadow-[var(--shadow-lift)] hover:scale-105 transition-transform"
                >
                  <Play className="w-8 h-8 ml-1" strokeWidth={2} fill="currentColor" />
                </button>
              </div>
            ) : (
              <video
                ref={videoRef}
                controls
                playsInline
                preload="none"
                poster={demoMeta?.posterPath}
                className="w-full h-full object-contain bg-[var(--paper)]"
              >
                {demoMeta?.files.webm_1080p && <source src={demoMeta.files.webm_1080p} type="video/webm" />}
                {videoMp4 && <source src={videoMp4} type="video/mp4" />}
                {demoMeta?.captionsPath && (
                  <track kind="captions" src={demoMeta.captionsPath} srcLang="en" label="English" default />
                )}
                {demoMeta?.chaptersPath && (
                  <track kind="chapters" src={demoMeta.chaptersPath} srcLang="en" label="Chapters" />
                )}
              </video>
            )}
          </div>

          {/* Chapter Chips & Transcript Disclosure */}
          <div className="mt-4 flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {(
                demoMeta?.chapters || [
                  { title: "0:00 Sign in", startS: 0, endS: 6 },
                  { title: "0:06 Product import", startS: 6, endS: 16 },
                  { title: "0:16 Write 20 & claims guard", startS: 16, endS: 28 },
                  { title: "0:28 Timeline editor", startS: 28, endS: 42 },
                  { title: "0:42 Render queue", startS: 42, endS: 52 },
                  { title: "0:52 Export & review", startS: 52, endS: 62 },
                  { title: "1:02 Hook learning", startS: 62, endS: 72 },
                ]
              ).map((ch, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => seekChapter(ch.startS)}
                  className="h-8 px-3 rounded-[6px] bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--primary)] type-body-sm text-[var(--ink-2)] hover:text-[var(--ink)] transition-colors"
                >
                  {ch.title}
                </button>
              ))}
            </div>

            <div className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px]">
              <button
                type="button"
                onClick={() => setTranscriptOpen((o) => !o)}
                aria-expanded={transcriptOpen}
                className="w-full px-4 py-3 flex items-center justify-between type-label text-[var(--ink)]"
              >
                <span>Read the transcript (Voiceover generated with AI.)</span>
                <ChevronDown className={`w-4 h-4 transition-transform ${transcriptOpen ? "rotate-180" : ""}`} strokeWidth={1.5} />
              </button>
              {transcriptOpen && (
                <div className="px-4 pb-4 pt-2 border-t border-[var(--line)] type-body-sm text-[var(--ink-2)] whitespace-pre-line">
                  {demoMeta?.transcript ||
                    "Kathana turns one product page into a week of video ads, in five Indian languages. Paste a store link to extract verified product facts, write twenty hook-led scripts per language under a strict claims guard, edit captions inside Reels safe zones, render real MP4 batches, collect client approval over a private link, and import Ads Manager CSVs to crown winning hooks."}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: THE PROBLEM IN THREE SHORT STATEMENTS */}
      <section className="max-w-[1440px] mx-auto px-4 lg:px-6 py-14 border-t border-[var(--line)]">
        <PlayheadDivider className="mb-8" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              title: "Creator shoots take days and budgets disappear",
              body: "Briefing, shipping samples, reshoots and edits for five regional languages slow every weekly campaign drop.",
            },
            {
              title: "Unsubstantiated ad copy puts brands at risk",
              body: "Freelance scripts slip in unverified percentages, medical words or missing disclosures that break trust and ad policies.",
            },
            {
              title: "Nobody remembers which opening line sold",
              body: "Performance sits trapped in Ads Manager spreadsheets, disconnected from the hook archetype and language that won.",
            },
          ].map((item, idx) => (
            <div key={idx} className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px] p-5 flex flex-col gap-2">
              <h3 className="type-h3 text-[var(--ink)]">{item.title}</h3>
              <p className="type-body-sm text-[var(--ink-2)]">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 4: WORKFLOW STORY */}
      <section id="workflow" className="max-w-[1440px] mx-auto px-4 lg:px-6 py-14 border-t border-[var(--line)]">
        <h2 className="type-h1 text-[var(--ink)] mb-2">One edit suite from URL to winning hook</h2>
        <p className="type-body text-[var(--ink-2)] mb-8 max-w-[60ch]">
          Every stage stays tied to verified product facts and a tracked variant code.
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 flex flex-col gap-2">
            {WORKFLOW_STEPS.map((st, idx) => (
              <button
                key={st.title}
                type="button"
                onClick={() => setActiveStep(idx)}
                className={`text-left p-4 rounded-[10px] border transition-colors ${
                  activeStep === idx
                    ? "bg-[var(--surface)] border-[var(--primary)] text-[var(--ink)]"
                    : "bg-[var(--paper)] border-[var(--line)] text-[var(--ink-2)] hover:text-[var(--ink)]"
                }`}
              >
                <div className="type-label text-[var(--primary)]">{st.title}</div>
                <div className="type-h3 mt-0.5">{st.heading}</div>
              </button>
            ))}
          </div>

          <div className="lg:col-span-8 bg-[var(--surface)] border border-[var(--line)] rounded-[16px] p-6 lg:p-8">
            <div className="type-timecode text-[var(--primary)] mb-2">
              STAGE {activeStep + 1} OF {WORKFLOW_STEPS.length} · {WORKFLOW_STEPS[activeStep].title.toUpperCase()}
            </div>
            <h3 className="type-h1 text-[var(--ink)] mb-3">{WORKFLOW_STEPS[activeStep].heading}</h3>
            <p className="type-body text-[var(--ink-2)] max-w-[62ch]">{WORKFLOW_STEPS[activeStep].body}</p>
            <div className="mt-6 pt-6 border-t border-[var(--line)] flex flex-wrap gap-3">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 h-10 px-4 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] type-label"
              >
                <span>Open in seeded workspace</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
              </Link>
              <Link
                to="/demo-store"
                className="inline-flex items-center gap-2 h-10 px-4 rounded-[10px] bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] type-label"
              >
                <span>Browse demo store products</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: INTERACTIVE SCRIPT FAN */}
      <section id="languages" className="max-w-[1440px] mx-auto px-4 lg:px-6 py-14 border-t border-[var(--line)]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="type-h1 text-[var(--ink)]">Pick a language, watch the hooks fan out</h2>
            <p className="type-body-sm text-[var(--ink-2)] mt-1">
              Native hook archetypes for Mysore Filter Coffee Co. (Chikmagalur 80:20 Peaberry, ₹380).
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Select script language">
            {SUPPORTED_LANGUAGES.map((l) => (
              <button
                key={l.code}
                type="button"
                role="tab"
                aria-selected={fanLang === l.code}
                onClick={() => setFanLang(l.code)}
                className={`h-9 px-3 rounded-[6px] border type-label transition-colors ${
                  fanLang === l.code
                    ? "bg-[var(--primary)] text-[var(--on-primary)] border-[var(--primary)]"
                    : "bg-[var(--surface)] text-[var(--ink-2)] border-[var(--line)] hover:text-[var(--ink)]"
                }`}
              >
                {l.name} ({l.nativeName})
              </button>
            ))}
          </div>
        </div>

        <Stagger triggerKey={fanLang} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {showcase.hooks.slice(0, 8).map((h: any) => {
            const text = String(h.patterns?.[fanLang] || h.patterns?.en || "")
              .replace(/\{product\}/g, "Chikmagalur 80:20 Peaberry Coffee")
              .replace(/\{brand\}/g, "Mysore Filter Coffee Co.")
              .replace(/\{price\}/g, "₹380");
            return (
              <div key={h.key} className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px] p-4 flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="type-label text-[var(--primary)]">{h.name}</span>
                  <span className="type-timecode text-[var(--ink-2)]">0:03</span>
                </div>
                <p className={`type-body font-semibold text-[var(--ink)] caption-${fanLang}`}>{text}</p>
                <div className="type-body-sm text-[var(--ink-2)] flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[var(--ok)] shrink-0" strokeWidth={1.5} />
                  <span>Linked to confirmed product fact</span>
                </div>
              </div>
            );
          })}
        </Stagger>
      </section>

      {/* SECTION 6: SAME AD RENDERED IN FIVE LANGUAGES (REAL RENDERS FROM SEED) */}
      <section className="max-w-[1440px] mx-auto px-4 lg:px-6 py-14 border-t border-[var(--line)]">
        <div className="mb-6">
          <h2 className="type-h1 text-[var(--ink)]">The same ad, rendered in five languages</h2>
          <p className="type-body-sm text-[var(--ink-2)] mt-1">
            Real H.264 MP4 renders from Kathana&apos;s Chromium + FFmpeg queue with native Baloo script captions, local voiceover, AI label and safe-zone disclosures.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {showcase.renders.map((r: any) => (
            <div key={r.id} className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px] overflow-hidden flex flex-col">
              <div className="relative aspect-[9/16] bg-[var(--paper)]">
                <video
                  controls
                  playsInline
                  preload="none"
                  poster={r.thumbnailUrl || undefined}
                  className="w-full h-full object-cover"
                >
                  <source src={r.videoUrl} type="video/mp4" />
                  {r.captionsUrl && <track kind="captions" src={r.captionsUrl} srcLang={r.language} label={r.language.toUpperCase()} />}
                </video>
              </div>
              <div className="p-3 flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <span className="type-label text-[var(--primary)]">{r.language.toUpperCase()}</span>
                  <span className="type-timecode text-[var(--ink-2)]">{r.variantCode} · {r.aspectRatio}</span>
                </div>
                <p className="type-body-sm text-[var(--ink-2)] line-clamp-2">{r.hookLine}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 7: LEARNING BOARD EXPLAINED (LABELLED "DEMO DATA") */}
      <section className="max-w-[1440px] mx-auto px-4 lg:px-6 py-14 border-t border-[var(--line)]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="type-h1 text-[var(--ink)]">A hook wins only when the interval beats baseline</h2>
            <p className="type-body-sm text-[var(--ink-2)] mt-1">
              Beta-Binomial 90% credible intervals across category and language with a 5,000-impression minimum.
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)] type-label text-[var(--ink-2)] self-start sm:self-auto">
            Demo data
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(showcase.learningSample.slice(0, 3)).map((st: any) => (
            <div key={st.id} className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px] p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="type-h3 text-[var(--ink)] capitalize">{st.hookArchetype.replace(/_/g, " ")}</span>
                {st.posterior?.verdict === "winner" ? (
                  <WinnerFlag />
                ) : (
                  <span className="type-label text-[var(--ink-2)] capitalize">{st.posterior?.verdict?.replace("_", " ")}</span>
                )}
              </div>
              <div className="type-timecode text-[var(--ink-2)]">
                {st.category.toUpperCase()} · {st.language.toUpperCase()} · {st.impressions.toLocaleString("en-IN")} impressions
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[var(--line)]">
                <div>
                  <div className="type-label text-[var(--ink-2)]">3s Hook rate</div>
                  <div className="type-h2 text-[var(--ink)]">{formatRate(st.posterior?.hookRateMean || 0)}</div>
                </div>
                <div>
                  <div className="type-label text-[var(--ink-2)]">90% Interval</div>
                  <div className="type-timecode text-[var(--primary)] mt-1">
                    {formatRate(st.posterior?.hookRateLow90 || 0)} – {formatRate(st.posterior?.hookRateHigh90 || 0)}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 8: TRUST — CLAIMS GUARD, CONSENT, AI LABELS & DISCLOSURES */}
      <section id="trust" className="max-w-[1440px] mx-auto px-4 lg:px-6 py-14 border-t border-[var(--line)]">
        <h2 className="type-h1 text-[var(--ink)] mb-6">Honest advertising built into the pipeline</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              icon: ShieldCheck,
              title: "Deterministic claims guard",
              body: "Numbers, durations, superlatives and medical words must link to a confirmed fact or logged substantiation note.",
            },
            {
              icon: Lock,
              title: "Encrypted creator consent",
              body: "Creator contacts and release records are AES-256-GCM encrypted. Revoking consent blocks future renders immediately.",
            },
            {
              icon: Sparkles,
              title: "Clear AI disclosure",
              body: "Stylised AI presenters and TTS voices carry a visible 'Made with AI' label inside safe zones and digital-source metadata.",
            },
            {
              icon: FileCheck2,
              title: "Automatic brand disclosures",
              body: "Paid partnership text, offer terms and statutory lines are rendered into every end card and caption track.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px] p-5 flex flex-col gap-2.5">
                <Icon className="w-5 h-5 text-[var(--primary)]" strokeWidth={1.5} />
                <h3 className="type-h3 text-[var(--ink)]">{item.title}</h3>
                <p className="type-body-sm text-[var(--ink-2)]">{item.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 9: FOR AGENCIES + FAQ + FINAL CTA */}
      <section className="max-w-[1440px] mx-auto px-4 lg:px-6 py-14 border-t border-[var(--line)]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 bg-[var(--surface)] border border-[var(--line)] rounded-[16px] p-6 flex flex-col justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 type-label text-[var(--primary)] mb-2">
                <Globe2 className="w-4 h-4" strokeWidth={1.5} />
                <span>Built for Indian D2C agencies</span>
              </div>
              <h2 className="type-h1 text-[var(--ink)]">Multi-brand workspaces with strict role isolation</h2>
              <p className="type-body-sm text-[var(--ink-2)] mt-3">
                Run four client brands in one agency workspace with Owner, Creative lead, Editor and Analyst roles, export naming conventions that embed every variant code, and private client review links.
              </p>
            </div>
            <Link
              to="/login"
              className="inline-flex items-center justify-center gap-2 h-12 px-5 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] font-semibold"
            >
              <span>Sign in as Kesari Creative Co.</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
            </Link>
          </div>

          <div className="lg:col-span-7 flex flex-col gap-3">
            <h2 className="type-h2 text-[var(--ink)] mb-1">Frequently asked questions</h2>
            {FAQS.map((f, idx) => (
              <div key={idx} className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px]">
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  aria-expanded={openFaq === idx}
                  className="w-full px-5 py-4 flex items-center justify-between text-left type-h3 text-[var(--ink)]"
                >
                  <span>{f.q}</span>
                  <ChevronDown className={`w-4 h-4 shrink-0 ml-3 transition-transform ${openFaq === idx ? "rotate-180" : ""}`} strokeWidth={1.5} />
                </button>
                {openFaq === idx && (
                  <div className="px-5 pb-4 type-body-sm text-[var(--ink-2)]">{f.a}</div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 10: FOOTER WITH MYDESIGNNEXUS CREDIT */}
      <footer className="border-t border-[var(--line)] bg-[var(--surface)]">
        <div className="max-w-[1440px] mx-auto px-4 lg:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-base text-[var(--ink)]">{APP_NAME}</span>
              <span className="type-body-sm text-[var(--ink-2)]">({APP_NAME_NATIVE})</span>
            </div>
            <Credit />
          </div>
          <div className="flex flex-wrap items-center gap-5 type-body-sm text-[var(--ink-2)]">
            <Link to="/demo-store" className="hover:text-[var(--ink)]">Demo store</Link>
            <Link to="/privacy" className="hover:text-[var(--ink)]">Privacy</Link>
            <Link to="/terms" className="hover:text-[var(--ink)]">Terms</Link>
            <a href="/humans.txt" className="hover:text-[var(--ink)]">humans.txt</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
