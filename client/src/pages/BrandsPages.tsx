/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Plus, Save, Shield, Tag } from "lucide-react";
import { apiFetch, ApiError } from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { EmptyState, ErrorState, PageHeader, PlayheadDivider } from "../components/KathanaUI";

export function BrandsListPage() {
  const { role } = useAuth();
  const [brands, setBrands] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("food");
  const [disclosureText, setDisclosureText] = useState("Paid partnership · Terms apply");
  const [saving, setSaving] = useState(false);

  const canCreate = ["owner", "creative_lead"].includes(role || "");

  const load = () => {
    setLoading(true);
    apiFetch("/brands")
      .then((d) => setBrands(d.brands || []))
      .catch((e) => setError(e.message || "Could not load brands."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const createBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch("/brands", { method: "POST", body: JSON.stringify({ name, category, disclosureText }) });
      setName("");
      setShowNew(false);
      load();
    } finally {
      setSaving(false);
    }
  };

  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Brands"
        subtitle="Manage brand kits, palettes, banned words and automatic disclosures."
        actions={
          canCreate ? (
            <button
              type="button"
              onClick={() => setShowNew((v) => !v)}
              className="h-10 px-4 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] type-label flex items-center gap-2"
            >
              <Plus className="w-4 h-4" strokeWidth={1.75} />
              <span>New brand kit</span>
            </button>
          ) : undefined
        }
      />

      {showNew && (
        <form onSubmit={createBrand} className="bg-[var(--surface)] border border-[var(--primary)] rounded-[10px] p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block type-label mb-1.5">Brand name</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Nilgiri Tea House" className="w-full h-10 px-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)]" />
          </div>
          <div>
            <label className="block type-label mb-1.5">Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full h-10 px-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)]">
              <option value="food">Food &amp; Beverage</option>
              <option value="fashion">Fashion &amp; Ethnic</option>
              <option value="beauty">Beauty (Strict claims)</option>
              <option value="home">Home &amp; Kitchen</option>
              <option value="electronics">Electronics</option>
              <option value="health">Health (Strict claims)</option>
              <option value="kids">Kids (Strict claims)</option>
            </select>
          </div>
          <div>
            <label className="block type-label mb-1.5">Default disclosure</label>
            <input value={disclosureText} onChange={(e) => setDisclosureText(e.target.value)} className="w-full h-10 px-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)]" />
          </div>
          <div className="md:col-span-3 flex justify-end gap-2">
            <button type="button" onClick={() => setShowNew(false)} className="h-9 px-3 rounded-[6px] border border-[var(--line)] type-label">Cancel</button>
            <button type="submit" disabled={saving} className="h-9 px-4 rounded-[6px] bg-[var(--primary)] text-[var(--on-primary)] type-label">
              {saving ? "Creating..." : "Create brand"}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-36 rounded-[10px] bg-[var(--surface)] border border-[var(--line)] animate-pulse" />
          ))}
        </div>
      ) : brands.length === 0 ? (
        <EmptyState icon={<Tag className="w-5 h-5" />} title="No brands yet" body="Create your first brand kit to configure disclosures and banned words." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {brands.map((b) => (
            <Link
              key={b.id}
              to={`/app/brands/${b.id}`}
              className="bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--primary)] rounded-[10px] p-5 flex flex-col gap-3 transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className="w-10 h-10 rounded-[10px] flex items-center justify-center font-display font-bold text-white shrink-0"
                    style={{ background: b.paletteJson?.primary || "#FF8A3D" }}
                  >
                    {b.name.slice(0, 1)}
                  </span>
                  <div>
                    <div className="type-h3 text-[var(--ink)]">{b.name}</div>
                    <div className="type-label text-[var(--ink-2)] uppercase">{b.category}</div>
                  </div>
                </div>
                {["beauty", "health", "kids"].includes(b.category) && (
                  <span className="px-2 py-0.5 rounded-[6px] bg-[var(--warn)]/15 text-[var(--warn)] type-label">Strict guard</span>
                )}
              </div>
              <p className="type-body-sm text-[var(--ink-2)]">{b.disclosureText}</p>
              <div className="type-body-sm text-[var(--ink-2)] flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-[var(--primary)]" strokeWidth={1.5} />
                <span>{(b.bannedWordsJson || []).length} banned words configured</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function BrandDetailPage() {
  const { id } = useParams();
  const { role } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [disclosureText, setDisclosureText] = useState("");
  const [bannedWords, setBannedWords] = useState("");
  const [primaryColor, setPrimaryColor] = useState("#FF8A3D");
  const [savedMsg, setSavedMsg] = useState("");

  const canEdit = ["owner", "creative_lead"].includes(role || "");

  const load = () => {
    setLoading(true);
    apiFetch(`/brands/${id}`)
      .then((d) => {
        setData(d);
        setDisclosureText(d.brand.disclosures?.defaultText || d.brand.disclosureText || "");
        setBannedWords((d.brand.kit?.bannedWords || d.brand.bannedWordsJson || []).join(", "));
        setPrimaryColor(d.brand.kit?.primaryColor || d.brand.paletteJson?.primary || "#FF8A3D");
      })
      .catch((e) => setError(e instanceof ApiError ? e.message : "Could not load brand."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [id]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedMsg("");
    await apiFetch(`/brands/${id}`, {
      method: "PATCH",
      body: JSON.stringify({
        disclosureText,
        bannedWords: bannedWords.split(",").map((s) => s.trim()).filter(Boolean),
        palette: { ...data.brand.paletteJson, primary: primaryColor },
      }),
    });
    setSavedMsg("Brand kit updated.");
    load();
  };

  if (loading) return <div className="h-48 rounded-[10px] bg-[var(--surface)] animate-pulse" />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link to="/app/brands" className="type-label text-[var(--primary)] inline-flex items-center gap-1 mb-2">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to brands</span>
        </Link>
        <PageHeader title={data.brand.name} subtitle={`Category: ${data.brand.category.toUpperCase()} · ${(data.products || []).length} products`} />
      </div>

      <form onSubmit={save} className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px] p-5 flex flex-col gap-4 max-w-2xl">
        <h2 className="type-h2">Brand kit &amp; compliance rules</h2>
        <div>
          <label className="block type-label mb-1.5">Automatic disclosure line</label>
          <input disabled={!canEdit} value={disclosureText} onChange={(e) => setDisclosureText(e.target.value)} className="w-full h-10 px-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)] disabled:opacity-60" />
        </div>
        <div>
          <label className="block type-label mb-1.5">Banned words (comma-separated, blocked by claims guard)</label>
          <input disabled={!canEdit} value={bannedWords} onChange={(e) => setBannedWords(e.target.value)} className="w-full h-10 px-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)] disabled:opacity-60" />
        </div>
        <div className="flex items-center gap-3">
          <label className="type-label">Primary accent swatch:</label>
          <input type="color" disabled={!canEdit} value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} className="w-10 h-10 rounded-[6px] bg-transparent border border-[var(--line)]" />
          <span className="type-timecode text-[var(--ink-2)]">{primaryColor}</span>
        </div>
        {canEdit && (
          <div className="flex items-center gap-3">
            <button type="submit" className="h-10 px-4 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] type-label flex items-center gap-2">
              <Save className="w-4 h-4" />
              <span>Save brand kit</span>
            </button>
            {savedMsg && <span className="type-body-sm text-[var(--ok)]">{savedMsg}</span>}
          </div>
        )}
      </form>

      <PlayheadDivider />

      <section>
        <h2 className="type-h2 mb-3">Products ({data.products.length})</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.products.map((p: any) => (
            <Link key={p.id} to={`/app/products/${p.id}`} className="bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--primary)] rounded-[10px] p-4 flex flex-col gap-1.5">
              <div className="type-h3 text-[var(--ink)]">{p.title}</div>
              <div className="type-timecode text-[var(--primary)]">₹{p.priceInr}</div>
              <div className="type-body-sm text-[var(--ink-2)]">{(p.factsJson || []).length} confirmed facts</div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
