/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Globe, Loader2, Package, Plus, Sparkles } from "lucide-react";
import { apiFetch, ApiError } from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { EmptyState, ErrorState, PageHeader, PlayheadDivider } from "../components/KathanaUI";
import { SUPPORTED_LANGUAGES } from "../../../shared/credits";

const QUICK_DEMO_URLS = [
  { label: "Mysore Filter Coffee", slug: "mysore-peaberry-filter-coffee" },
  { label: "Brass Filter Set", slug: "mysore-brass-filter-set" },
  { label: "Chanderi Kurta", slug: "chandrika-chanderi-kurta-terracotta" },
  { label: "Nimbe Face Wash", slug: "nimbe-lemon-neem-facewash" },
  { label: "Cast Iron Dosa Tawa", slug: "kaveri-cast-iron-dosa-tawa" },
];

export function ProductsListPage() {
  const { role } = useAuth();
  const navigate = useNavigate();
  const [products, setProducts] = useState<any[]>([]);
  const [brands, setBrands] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showImport, setShowImport] = useState(false);

  const [brandId, setBrandId] = useState<number>(0);
  const [url, setUrl] = useState(`${window.location.origin}/demo-store/mysore-peaberry-filter-coffee`);
  const [rightsConfirmed, setRightsConfirmed] = useState(true);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState("");

  const canImport = ["owner", "creative_lead", "editor"].includes(role || "");

  const load = () => {
    setLoading(true);
    Promise.all([apiFetch("/products"), apiFetch("/brands")])
      .then(([p, b]) => {
        setProducts(p.products || []);
        setBrands(b.brands || []);
        if (b.brands?.[0]) setBrandId((prev) => prev || b.brands[0].id);
      })
      .catch((e) => setError(e.message || "Could not load products."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setImportError("");
    setImporting(true);
    try {
      const res = await apiFetch("/products/import", {
        method: "POST",
        body: JSON.stringify({ brandId, url, rightsConfirmed }),
      });
      setShowImport(false);
      navigate(`/app/products/${res.product.id}`);
    } catch (err) {
      setImportError(err instanceof ApiError ? err.message : "Could not import product URL.");
    } finally {
      setImporting(false);
    }
  };

  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Products"
        subtitle="Import D2C product pages with sourced facts and verified imagery."
        actions={
          canImport ? (
            <button
              type="button"
              onClick={() => setShowImport((v) => !v)}
              className="h-10 px-4 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] type-label flex items-center gap-2"
            >
              <Globe className="w-4 h-4" strokeWidth={1.75} />
              <span>Import from URL</span>
            </button>
          ) : undefined
        }
      />

      {showImport && (
        <form onSubmit={handleImport} className="bg-[var(--surface)] border border-[var(--primary)] rounded-[10px] p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="type-h2">Import product from URL</h2>
            <span className="type-body-sm text-[var(--ink-2)]">SSRF-checked · JSON-LD &amp; Open Graph parser</span>
          </div>

          {importError && <div className="p-3 rounded-[6px] bg-[var(--error)]/10 text-[var(--error)] type-body-sm">{importError}</div>}

          <div className="flex flex-wrap gap-1.5">
            <span className="type-label text-[var(--ink-2)] self-center mr-1">Demo store quick-fill:</span>
            {QUICK_DEMO_URLS.map((q) => (
              <button
                key={q.slug}
                type="button"
                onClick={() => setUrl(`${window.location.origin}/demo-store/${q.slug}`)}
                className="h-7 px-2.5 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)] hover:border-[var(--primary)] type-label text-[var(--ink)]"
              >
                {q.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block type-label mb-1.5">Brand</label>
              <select value={brandId} onChange={(e) => setBrandId(Number(e.target.value))} className="w-full h-10 px-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)]">
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block type-label mb-1.5">Product page URL</label>
              <input required type="url" value={url} onChange={(e) => setUrl(e.target.value)} className="w-full h-10 px-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)]" />
            </div>
          </div>

          <label className="flex items-start gap-2.5 type-body-sm text-[var(--ink)] cursor-pointer">
            <input type="checkbox" required checked={rightsConfirmed} onChange={(e) => setRightsConfirmed(e.target.checked)} className="mt-1" />
            <span>I confirm my organisation has the rights to use product images and specifications from this URL for advertising.</span>
          </label>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowImport(false)} className="h-9 px-3 rounded-[6px] border border-[var(--line)] type-label">Cancel</button>
            <button type="submit" disabled={importing || !rightsConfirmed} className="h-9 px-4 rounded-[6px] bg-[var(--primary)] text-[var(--on-primary)] type-label flex items-center gap-2 disabled:opacity-50">
              {importing && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{importing ? "Importing..." : "Import product"}</span>
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-60 rounded-[10px] bg-[var(--surface)] animate-pulse" />)}
        </div>
      ) : products.length === 0 ? (
        <EmptyState icon={<Package className="w-5 h-5" />} title="No products imported" body="Paste a demo store URL to extract sourced product facts and images." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {products.map((p) => (
            <Link key={p.id} to={`/app/products/${p.id}`} className="bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--primary)] rounded-[10px] overflow-hidden flex flex-col transition-colors">
              <div className="aspect-[4/3] bg-[var(--surface-2)]">
                {p.imagesJson?.[0]?.url ? (
                  <img src={p.imagesJson[0].url} alt={p.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center type-body-sm text-[var(--ink-2)]">No image</div>
                )}
              </div>
              <div className="p-4 flex flex-col gap-1">
                <span className="type-label text-[var(--ink-2)]">{p.brandName}</span>
                <span className="type-h3 text-[var(--ink)] line-clamp-2">{p.title}</span>
                <div className="flex items-center justify-between mt-2">
                  <span className="type-timecode text-[var(--primary)]">₹{p.priceInr}</span>
                  <span className="type-body-sm text-[var(--ink-2)]">{(p.factsJson || []).length} facts</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { role } = useAuth();
  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [newFact, setNewFact] = useState("");
  const [genLang, setGenLang] = useState("kn");
  const [generating, setGenerating] = useState(false);

  const canEdit = ["owner", "creative_lead", "editor"].includes(role || "");

  const load = () => {
    setLoading(true);
    apiFetch(`/products/${id}`)
      .then((d) => setProduct(d.product))
      .catch((e) => setError(e.message || "Could not load product."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [id]);

  const addFact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFact.trim()) return;
    const updated = [...(product.factsJson || []), { id: `fact_${Date.now()}`, text: newFact.trim(), source: "user_confirmed" }];
    await apiFetch(`/products/${id}`, { method: "PATCH", body: JSON.stringify({ facts: updated }) });
    setNewFact("");
    load();
  };

  const generate20 = async () => {
    setGenerating(true);
    try {
      await apiFetch("/scripts/generate", {
        method: "POST",
        body: JSON.stringify({ productId: Number(id), language: genLang, count: 20, durationS: 20 }),
      });
      navigate(`/app/scripts?productId=${id}&language=${genLang}`);
    } finally {
      setGenerating(false);
    }
  };

  if (loading) return <div className="h-60 rounded-[10px] bg-[var(--surface)] animate-pulse" />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link to="/app/products" className="type-label text-[var(--primary)] inline-flex items-center gap-1 mb-2">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to products</span>
        </Link>
        <PageHeader
          title={product.title}
          subtitle={`₹${product.priceInr} · Imported from ${product.sourceUrl || "manual entry"}`}
          actions={
            canEdit ? (
              <div className="flex items-center gap-2">
                <select value={genLang} onChange={(e) => setGenLang(e.target.value)} className="h-10 px-3 rounded-[10px] bg-[var(--surface)] border border-[var(--line)] type-label">
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>{l.name} ({l.nativeName})</option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={generating}
                  onClick={generate20}
                  className="h-10 px-4 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] type-label flex items-center gap-2"
                >
                  {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" strokeWidth={1.75} />}
                  <span>{generating ? "Writing 20..." : "Write 20 scripts"}</span>
                </button>
              </div>
            ) : undefined
          }
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-[var(--surface)] border border-[var(--line)] rounded-[10px] p-4 flex flex-col gap-3">
          {product.imagesJson?.[0]?.url && (
            <img src={product.imagesJson[0].url} alt={product.title} className="w-full aspect-square object-cover rounded-[6px]" />
          )}
          <div className="type-body-sm text-[var(--ink-2)]">{product.description}</div>
          <div className="type-label text-[var(--ok)] flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            <span>Image rights confirmed</span>
          </div>
        </div>

        <div className="lg:col-span-8 bg-[var(--surface)] border border-[var(--line)] rounded-[10px] p-5 flex flex-col gap-4">
          <h2 className="type-h2">Confirmed product facts ({(product.factsJson || []).length})</h2>
          <p className="type-body-sm text-[var(--ink-2)]">
            The claims guard uses these sourced facts to verify numbers, materials, weights and specifications across every generated script.
          </p>
          <PlayheadDivider />
          <div className="flex flex-col gap-2">
            {(product.factsJson || []).map((f: any) => (
              <div key={f.id} className="p-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)] flex items-center justify-between gap-3">
                <span className="type-body-sm text-[var(--ink)]">{f.text}</span>
                <span className="type-timecode text-[var(--ink-2)] shrink-0">{f.source}</span>
              </div>
            ))}
          </div>
          {canEdit && (
            <form onSubmit={addFact} className="flex gap-2 pt-2">
              <input value={newFact} onChange={(e) => setNewFact(e.target.value)} placeholder="Add a verified product specification..." className="flex-1 h-10 px-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)] type-body-sm" />
              <button type="submit" className="h-10 px-4 rounded-[10px] bg-[var(--surface-2)] border border-[var(--line)] hover:border-[var(--primary)] type-label flex items-center gap-1.5">
                <Plus className="w-4 h-4" />
                <span>Add fact</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
