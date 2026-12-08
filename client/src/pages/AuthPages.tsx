/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import React, { lazy, Suspense, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AlertCircle, ArrowRight, CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { apiFetch, ApiError } from "../lib/api";
import { Credit } from "../components/KathanaUI";
import { APP_NAME, SUPPORTED_LANGUAGES } from "../../../shared/credits";

const ReelWall3D = lazy(() => import("../components/ReelWall3D"));

const DEMO_ACCOUNTS = [
  { email: "owner@kesari.demo", label: "Owner · Kesari Agency" },
  { email: "creative@kesari.demo", label: "Creative lead · Kesari" },
  { email: "editor@kesari.demo", label: "Editor · Kesari" },
  { email: "analyst@kesari.demo", label: "Analyst · Kesari" },
  { email: "owner@nimbe.demo", label: "Owner · Nimbe Brand" },
  { email: "admin@kathana.demo", label: "Platform admin" },
];

function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[var(--paper)] text-[var(--ink)] grid grid-cols-1 lg:grid-cols-12">
      <div className="lg:col-span-6 flex flex-col justify-between p-6 lg:p-12">
        <Link to="/" className="flex items-center gap-2.5 self-start">
          <span className="w-8 h-8 rounded-[6px] bg-[var(--primary)] text-[var(--on-primary)] font-display font-bold flex items-center justify-center">
            ಕ
          </span>
          <span className="font-display font-bold text-xl">{APP_NAME}</span>
        </Link>

        <div className="w-full max-w-[440px] mx-auto my-8">
          <h1 className="type-h1 text-[var(--ink)]">{title}</h1>
          <p className="type-body-sm text-[var(--ink-2)] mt-1 mb-6">{subtitle}</p>
          {children}
        </div>

        <footer className="pt-4 border-t border-[var(--line)] flex items-center justify-between flex-wrap gap-3">
          <Credit />
          <div className="flex items-center gap-4 type-body-sm text-[var(--ink-2)]">
            <Link to="/privacy" className="hover:text-[var(--ink)]">Privacy</Link>
            <Link to="/terms" className="hover:text-[var(--ink)]">Terms</Link>
          </div>
        </footer>
      </div>

      <div className="hidden lg:flex lg:col-span-6 bg-[var(--surface)] border-l border-[var(--line)] p-10 flex-col justify-center">
        <Suspense fallback={<div className="h-[460px] rounded-[16px] bg-[var(--paper)]" />}>
          <ReelWall3D className="h-[480px]" />
        </Suspense>
      </div>
    </div>
  );
}

export function LoginPage() {
  const { login, demoMode } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("owner@kesari.demo");
  const [password, setPassword] = useState("Demo@12345");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(email, password);
      navigate(email === "admin@kathana.demo" ? "/admin" : "/app");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not sign in.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell title="Sign in to Kathana" subtitle="Use your workspace account or pick a seeded demo role below.">
      {demoMode && (
        <div className="mb-6 p-4 rounded-[10px] bg-[var(--surface)] border border-[var(--line)]">
          <div className="type-label text-[var(--ink-2)] mb-2.5">Try a demo account (password: Demo@12345)</div>
          <div className="flex flex-wrap gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => {
                  setEmail(acc.email);
                  setPassword("Demo@12345");
                  setError("");
                }}
                className={`h-8 px-2.5 rounded-[6px] border type-label transition-colors ${
                  email === acc.email
                    ? "bg-[var(--primary)] text-[var(--on-primary)] border-[var(--primary)]"
                    : "bg-[var(--surface-2)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--primary)]"
                }`}
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && (
          <div className="p-3 rounded-[10px] bg-[var(--error)]/10 border border-[var(--error)]/40 flex items-start gap-2 type-body-sm text-[var(--error)]" role="alert">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label htmlFor="login-email" className="block type-label text-[var(--ink)] mb-1.5">Email</label>
          <input
            id="login-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full h-10 px-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] type-body"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="login-password" className="type-label text-[var(--ink)]">Password</label>
            <Link to="/forgot-password" className="type-body-sm text-[var(--primary)] hover:underline">Forgot password?</Link>
          </div>
          <input
            id="login-password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full h-10 px-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] type-body"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="h-10 px-4 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] font-semibold type-body-sm flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" strokeWidth={1.75} />}
          <span>{submitting ? "Signing in..." : "Sign in"}</span>
        </button>

        <p className="type-body-sm text-[var(--ink-2)] text-center mt-2">
          New team? <Link to="/signup" className="text-[var(--primary)] hover:underline">Create a workspace</Link>
        </p>
      </form>
    </AuthShell>
  );
}

export function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [orgName, setOrgName] = useState("");
  const [orgKind, setOrgKind] = useState<"agency" | "brand">("brand");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await signup({ name, email, password, orgName, orgKind });
      navigate("/app/onboarding");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create workspace.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell title="Create your workspace" subtitle="Demo plan, no billing or credit card required.">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && (
          <div className="p-3 rounded-[10px] bg-[var(--error)]/10 border border-[var(--error)]/40 type-body-sm text-[var(--error)]" role="alert">
            {error}
          </div>
        )}
        <div className="grid grid-cols-2 gap-2">
          {(["brand", "agency"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setOrgKind(k)}
              className={`h-10 rounded-[10px] border type-label capitalize ${
                orgKind === k ? "bg-[var(--primary)] text-[var(--on-primary)] border-[var(--primary)]" : "bg-[var(--surface-2)] border-[var(--line)] text-[var(--ink)]"
              }`}
            >
              {k === "brand" ? "D2C Brand" : "Creative Agency"}
            </button>
          ))}
        </div>
        <div>
          <label htmlFor="su-org" className="block type-label mb-1.5">Workspace name</label>
          <input id="su-org" required value={orgName} onChange={(e) => setOrgName(e.target.value)} placeholder="e.g. Malnad Coffee Co." className="w-full h-10 px-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)]" />
        </div>
        <div>
          <label htmlFor="su-name" className="block type-label mb-1.5">Your name</label>
          <input id="su-name" required value={name} onChange={(e) => setName(e.target.value)} className="w-full h-10 px-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)]" />
        </div>
        <div>
          <label htmlFor="su-email" className="block type-label mb-1.5">Work email</label>
          <input id="su-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full h-10 px-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)]" />
        </div>
        <div>
          <label htmlFor="su-pass" className="block type-label mb-1.5">Password (min 10 chars, letter + number)</label>
          <input id="su-pass" type="password" required minLength={10} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full h-10 px-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)]" />
        </div>
        <button type="submit" disabled={submitting} className="h-10 px-4 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] font-semibold type-body-sm">
          {submitting ? "Creating workspace..." : "Create workspace"}
        </button>
        <p className="type-body-sm text-[var(--ink-2)] text-center">
          Already have an account? <Link to="/login" className="text-[var(--primary)] hover:underline">Sign in</Link>
        </p>
      </form>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("owner@kesari.demo");
  const [result, setResult] = useState<{ message: string; demoResetLink?: string; demoNotice?: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const data = await apiFetch("/auth/forgot-password", { method: "POST", body: JSON.stringify({ email }) });
      setResult(data);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell title="Reset your password" subtitle="Enter your account email and we will generate a 30-minute single-use link.">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label htmlFor="fp-email" className="block type-label mb-1.5">Email</label>
          <input id="fp-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full h-10 px-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)]" />
        </div>
        <button type="submit" disabled={submitting} className="h-10 px-4 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] font-semibold type-body-sm">
          {submitting ? "Sending..." : "Send reset link"}
        </button>
      </form>
      {result && (
        <div className="mt-5 p-4 rounded-[10px] bg-[var(--surface)] border border-[var(--line)] flex flex-col gap-2">
          <div className="type-body-sm text-[var(--ink)]">{result.message}</div>
          {result.demoResetLink && (
            <div className="p-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--primary)]/40">
              <div className="type-label text-[var(--primary)]">{result.demoNotice}</div>
              <Link to={result.demoResetLink} className="type-timecode text-[var(--ink)] underline break-all mt-1 block">
                {result.demoResetLink}
              </Link>
            </div>
          )}
        </div>
      )}
    </AuthShell>
  );
}

export function ResetPasswordPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await apiFetch("/auth/reset-password", { method: "POST", body: JSON.stringify({ token, password }) });
      setDone(true);
      setTimeout(() => navigate("/login"), 1200);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to reset password.");
    }
  };

  return (
    <AuthShell title="Choose a new password" subtitle="At least 10 characters with a letter and a number.">
      {done ? (
        <div className="p-4 rounded-[10px] bg-[var(--ok)]/10 border border-[var(--ok)]/40 text-[var(--ok)] flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5" />
          <span>Password updated. Redirecting to sign in...</span>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && <div className="p-3 rounded-[10px] bg-[var(--error)]/10 text-[var(--error)] type-body-sm">{error}</div>}
          <div>
            <label htmlFor="rp-pass" className="block type-label mb-1.5">New password</label>
            <input id="rp-pass" type="password" required minLength={10} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full h-10 px-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)]" />
          </div>
          <button type="submit" className="h-10 px-4 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] font-semibold type-body-sm">
            Update password
          </button>
        </form>
      )}
    </AuthShell>
  );
}

export function InviteAcceptPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { refresh } = useAuth();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await apiFetch("/auth/accept-invite", { method: "POST", body: JSON.stringify({ token, name, password }) });
      await refresh();
      navigate("/app");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not accept invite.");
    }
  };

  return (
    <AuthShell title="Join your workspace" subtitle="Accept your invitation to collaborate in Kathana.">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && <div className="p-3 rounded-[10px] bg-[var(--error)]/10 text-[var(--error)] type-body-sm">{error}</div>}
        <div>
          <label htmlFor="inv-name" className="block type-label mb-1.5">Your name</label>
          <input id="inv-name" required value={name} onChange={(e) => setName(e.target.value)} className="w-full h-10 px-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)]" />
        </div>
        <div>
          <label htmlFor="inv-pass" className="block type-label mb-1.5">Choose a password (if new account)</label>
          <input id="inv-pass" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full h-10 px-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)]" />
        </div>
        <button type="submit" className="h-10 px-4 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] font-semibold type-body-sm flex items-center justify-center gap-2">
          <KeyRound className="w-4 h-4" />
          <span>Accept invitation</span>
        </button>
      </form>
    </AuthShell>
  );
}

export function OnboardingPage() {
  const { org, refresh } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [brandName, setBrandName] = useState("Deccan Roast Coffee");
  const [category, setCategory] = useState("food");
  const [selectedLangs, setSelectedLangs] = useState<string[]>(["en", "hi", "kn"]);
  const [saving, setSaving] = useState(false);

  const finishOnboarding = async () => {
    setSaving(true);
    try {
      await apiFetch("/brands", {
        method: "POST",
        body: JSON.stringify({ name: brandName, category }),
      });
      await apiFetch("/settings", {
        method: "PATCH",
        body: JSON.stringify({ languages: selectedLangs, onboardingComplete: true }),
      });
      await refresh();
      setStep(3);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--paper)] text-[var(--ink)] flex flex-col justify-between p-6">
      <div className="max-w-2xl w-full mx-auto my-10 bg-[var(--surface)] border border-[var(--line)] rounded-[16px] p-6 lg:p-8">
        <div className="type-timecode text-[var(--primary)] mb-2">ONBOARDING · STEP {step} OF 3</div>
        {step === 1 && (
          <div className="flex flex-col gap-4">
            <h1 className="type-h1">Set up your first brand kit</h1>
            <p className="type-body-sm text-[var(--ink-2)]">Workspace: {org?.name}. Brand disclosures and banned words are applied automatically to every ad.</p>
            <div>
              <label className="block type-label mb-1.5">Brand name</label>
              <input value={brandName} onChange={(e) => setBrandName(e.target.value)} className="w-full h-10 px-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)]" />
            </div>
            <div>
              <label className="block type-label mb-1.5">Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full h-10 px-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)]">
                <option value="food">Food &amp; Beverage</option>
                <option value="fashion">Fashion &amp; Ethnic Wear</option>
                <option value="beauty">Beauty &amp; Skincare (Strict Claims Guard)</option>
                <option value="home">Home &amp; Kitchen</option>
                <option value="electronics">Electronics</option>
                <option value="health">Health &amp; Wellness (Strict Claims Guard)</option>
              </select>
            </div>
            <button type="button" onClick={() => setStep(2)} className="self-end h-10 px-5 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] font-semibold type-body-sm">
              Next: Languages
            </button>
          </div>
        )}
        {step === 2 && (
          <div className="flex flex-col gap-4">
            <h1 className="type-h1">Choose your regional ad languages</h1>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SUPPORTED_LANGUAGES.map((l) => {
                const active = selectedLangs.includes(l.code);
                return (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() =>
                      setSelectedLangs((prev) =>
                        prev.includes(l.code) ? (prev.length > 1 ? prev.filter((x) => x !== l.code) : prev) : [...prev, l.code]
                      )
                    }
                    className={`p-3 rounded-[10px] border text-left ${
                      active ? "border-[var(--primary)] bg-[var(--surface-2)]" : "border-[var(--line)]"
                    }`}
                  >
                    <div className="type-label text-[var(--ink)]">{l.name}</div>
                    <div className="type-body-sm text-[var(--ink-2)]">{l.nativeName} · {l.script}</div>
                  </button>
                );
              })}
            </div>
            <div className="flex justify-between pt-2">
              <button type="button" onClick={() => setStep(1)} className="h-10 px-4 rounded-[10px] border border-[var(--line)] type-body-sm">Back</button>
              <button type="button" disabled={saving} onClick={finishOnboarding} className="h-10 px-5 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] font-semibold type-body-sm">
                {saving ? "Saving..." : "Finish setup"}
              </button>
            </div>
          </div>
        )}
        {step === 3 && (
          <div className="flex flex-col gap-5">
            <h1 className="type-h1">Studio ready</h1>
            <p className="type-body-sm text-[var(--ink-2)]">Your brand kit is configured. Import a demo store product to generate your first 20 regional variants.</p>
            <Suspense fallback={<div className="h-[240px] rounded-[16px] bg-[var(--paper)]" />}>
              <ReelWall3D className="h-[260px]" />
            </Suspense>
            <button type="button" onClick={() => navigate("/app/products")} className="h-10 px-5 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] font-semibold type-body-sm self-end">
              Import first product
            </button>
          </div>
        )}
      </div>
      <div className="max-w-2xl w-full mx-auto">
        <Credit />
      </div>
    </div>
  );
}
