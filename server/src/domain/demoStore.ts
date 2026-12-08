/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import { CREDIT } from "../../../shared/credits";

export interface DemoStoreProduct {
  slug: string;
  brandName: string;
  brandCategory: "fashion" | "beauty" | "food" | "home";
  title: string;
  price: number;
  mrp: number;
  description: string;
  material: string;
  rating: number;
  reviewCount: number;
  accentColor: string;
  bgColor: string;
  facts: Array<{ text: string; kind: "benefit" | "ingredient" | "spec" | "price" | "offer" | "rating" }>;
}

export const DEMO_STORE_PRODUCTS: DemoStoreProduct[] = [
  {
    slug: "mysore-peaberry-filter-coffee",
    brandName: "Mysore Filter Coffee Co.",
    brandCategory: "food",
    title: "Chikmagalur 80:20 Peaberry Filter Coffee Powder (500 g)",
    price: 380,
    mrp: 450,
    description: "Small-batch medium-dark roast of 80% Chikmagalur Arabica Peaberry and 20% roasted chicory, ground fresh for brass and stainless-steel decoction filters.",
    material: "80% Arabica Peaberry coffee, 20% roasted chicory",
    rating: 4.8,
    reviewCount: 412,
    accentColor: "#D97736",
    bgColor: "#231914",
    facts: [
      { text: "80% Chikmagalur Arabica Peaberry and 20% roasted chicory blend", kind: "ingredient" },
      { text: "Roasted in small batches in Mysuru and nitrogen-flushed within 4 hours", kind: "spec" },
      { text: "500 g pack yields approximately 65 cups of decoction coffee", kind: "spec" },
      { text: "Listed price: ₹380 (MRP ₹450) with free delivery above ₹599", kind: "price" },
      { text: "Zero added sugar, flavourings, or preservatives", kind: "benefit" },
    ],
  },
  {
    slug: "mysore-brass-filter-set",
    brandName: "Mysore Filter Coffee Co.",
    brandCategory: "food",
    title: "Traditional 4-Cup Brass Filter & Davara Tumbler Set",
    price: 1290,
    mrp: 1599,
    description: "Heavy-gauge tin-lined brass South Indian coffee filter paired with two matching davara tumblers, crafted for slow morning decoction.",
    material: "Food-grade tin-lined brass (680 g)",
    rating: 4.7,
    reviewCount: 189,
    accentColor: "#E0A44B",
    bgColor: "#211C13",
    facts: [
      { text: "Heavy-gauge 680 g brass body with food-grade tin inner lining", kind: "spec" },
      { text: "Brews 4 cups of thick decoction in 15 minutes", kind: "benefit" },
      { text: "Includes filter, pressing disc, lid, and 2 davara-tumbler pairs", kind: "spec" },
      { text: "Listed price: ₹1,290 (MRP ₹1,599)", kind: "price" },
    ],
  },
  {
    slug: "chandrika-chanderi-kurta-terracotta",
    brandName: "Chandrika Ethnic Wear",
    brandCategory: "fashion",
    title: "Terracotta Handloom Chanderi Cotton-Silk Kurta",
    price: 1850,
    mrp: 2490,
    description: "Breathable Chanderi cotton-silk straight kurta with subtle zari selvedge and soft cotton lining, tailored for Indian summers and festive lunches.",
    material: "70% combed cotton, 30% mulberry silk with 100% mulmul lining",
    rating: 4.6,
    reviewCount: 276,
    accentColor: "#D4633F",
    bgColor: "#241614",
    facts: [
      { text: "Handwoven Chanderi blend: 70% combed cotton, 30% mulberry silk", kind: "ingredient" },
      { text: "Pre-washed 100% cotton mulmul lining prevents sheer show-through", kind: "benefit" },
      { text: "Deep side pockets sized for a 6.5-inch smartphone", kind: "spec" },
      { text: "Available in sizes XS to 3XL with free 7-day size exchange", kind: "offer" },
      { text: "Listed price: ₹1,850 (MRP ₹2,490)", kind: "price" },
    ],
  },
  {
    slug: "chandrika-indigo-blockprint-kurta",
    brandName: "Chandrika Ethnic Wear",
    brandCategory: "fashion",
    title: "Bagru Indigo Hand-Block Printed Cotton Kurta",
    price: 1190,
    mrp: 1550,
    description: "Everyday 60s cambric cotton kurta printed by hand with natural indigo dye blocks in Bagru, Rajasthan.",
    material: "100% 60s cambric cotton, natural indigo pigment",
    rating: 4.7,
    reviewCount: 318,
    accentColor: "#5C8BD6",
    bgColor: "#141A24",
    facts: [
      { text: "100% breathable 60s cambric cotton for humid weather", kind: "ingredient" },
      { text: "Hand-block printed using traditional Bagru wooden blocks", kind: "spec" },
      { text: "Colour-fast cold-water wash instructions included on care tag", kind: "spec" },
      { text: "Listed price: ₹1,190 (MRP ₹1,550)", kind: "price" },
    ],
  },
  {
    slug: "chandrika-ilkal-kasuti-saree",
    brandName: "Chandrika Ethnic Wear",
    brandCategory: "fashion",
    title: "Ilkal Pure Cotton Saree with Kasuti Pallu (6.2 m)",
    price: 3450,
    mrp: 4200,
    description: "Authentic North Karnataka Ilkal cotton saree featuring a traditional tope-teni pallu and hand-embroidered Kasuti geometric border.",
    material: "100% handloom cotton with unstitched blouse piece",
    rating: 4.9,
    reviewCount: 142,
    accentColor: "#D94E5A",
    bgColor: "#241418",
    facts: [
      { text: "Woven by handloom cooperatives in Ilkal, Bagalkot district", kind: "spec" },
      { text: "Full 6.2-metre drape including 0.8 m unstitched matching blouse piece", kind: "spec" },
      { text: "Lightweight 420 g drape suitable for all-day festive wear", kind: "benefit" },
      { text: "Listed price: ₹3,450 (MRP ₹4,200)", kind: "price" },
    ],
  },
  {
    slug: "nimbe-lemon-neem-facewash",
    brandName: "Nimbe Naturals",
    brandCategory: "beauty",
    title: "Cold-Pressed Lemon Peel & Neem Gentle Face Wash (150 ml)",
    price: 295,
    mrp: 350,
    description: "Sulphate-free daily gel cleanser formulated with cold-pressed lemon peel hydrosol, neem leaf extract and 2% glycerine to lift everyday sweat and sunscreen without tight skin.",
    material: "Lemon peel hydrosol, neem leaf extract, coco-glucoside, 2% glycerine",
    rating: 4.5,
    reviewCount: 520,
    accentColor: "#9CC93E",
    bgColor: "#192014",
    facts: [
      { text: "pH-balanced 5.5 sulphate-free gel cleanser with coco-glucoside", kind: "ingredient" },
      { text: "Formulated with cold-pressed lemon peel hydrosol and 2% glycerine", kind: "ingredient" },
      { text: "150 ml pump bottle lasts about 60 days of twice-daily washing", kind: "spec" },
      { text: "Patch-test recommended; no synthetic fragrance or parabens", kind: "benefit" },
      { text: "Listed price: ₹295 (MRP ₹350)", kind: "price" },
    ],
  },
  {
    slug: "nimbe-bhringraj-hair-oil",
    brandName: "Nimbe Naturals",
    brandCategory: "beauty",
    title: "Cold-Pressed Sesame & Bhringraj Scalp Oil (200 ml)",
    price: 440,
    mrp: 520,
    description: "Slow-infused cold-pressed sesame and coconut oil steeped with dried bhringraj, curry leaves and fenugreek seeds for weekly pre-wash scalp massage.",
    material: "Cold-pressed sesame oil, coconut oil, bhringraj, curry leaf, methi",
    rating: 4.6,
    reviewCount: 284,
    accentColor: "#6BB87A",
    bgColor: "#132018",
    facts: [
      { text: "100% cold-pressed sesame and coconut base with zero mineral oil", kind: "ingredient" },
      { text: "Slow-infused for 12 hours with whole bhringraj and curry leaves", kind: "spec" },
      { text: "Includes precision root-comb applicator cap on 200 ml glass bottle", kind: "spec" },
      { text: "Listed price: ₹440 (MRP ₹520)", kind: "price" },
    ],
  },
  {
    slug: "kaveri-cast-iron-dosa-tawa",
    brandName: "Kaveri Cookware",
    brandCategory: "home",
    title: "Pre-Seasoned 12-Inch Cast Iron Dosa Tawa (3.1 kg)",
    price: 1495,
    mrp: 1995,
    description: "Sand-cast heavy iron tawa pre-seasoned thrice with cold-pressed gingelly oil for crisp dosas, rotis and uttapams on gas or induction stoves.",
    material: "100% virgin cast iron, pre-seasoned with cold-pressed gingelly oil",
    rating: 4.8,
    reviewCount: 635,
    accentColor: "#E68A3E",
    bgColor: "#1D1A18",
    facts: [
      { text: "12-inch flat cooking surface, 4.5 mm thick, 3.1 kg weight for even heat", kind: "spec" },
      { text: "Triple pre-seasoned with cold-pressed gingelly oil — ready to cook", kind: "benefit" },
      { text: "Zero synthetic PTFE or PFOA non-stick chemical coating", kind: "benefit" },
      { text: "Works on gas stoves, induction cooktops, and open-flame chulhas", kind: "spec" },
      { text: "Listed price: ₹1,495 (MRP ₹1,995)", kind: "price" },
    ],
  },
];

export function renderProductSvg(product: DemoStoreProduct): string {
  const safeTitle = product.title.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const safeBrand = product.brandName.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">
  <rect width="800" height="800" fill="${product.bgColor}" />
  <rect x="48" y="48" width="704" height="704" rx="28" fill="#161920" stroke="${product.accentColor}" stroke-width="2" stroke-opacity="0.45" />
  <circle cx="400" cy="330" r="170" fill="${product.accentColor}" fill-opacity="0.14" />
  <rect x="290" y="210" width="220" height="250" rx="24" fill="${product.accentColor}" fill-opacity="0.22" stroke="${product.accentColor}" stroke-width="3" />
  <rect x="330" y="170" width="140" height="44" rx="10" fill="${product.accentColor}" />
  <text x="400" y="345" text-anchor="middle" font-family="sans-serif" font-size="28" font-weight="700" fill="#EEF0F3">${safeBrand}</text>
  <text x="400" y="545" text-anchor="middle" font-family="sans-serif" font-size="22" font-weight="600" fill="#EEF0F3">${safeTitle.slice(0, 42)}</text>
  <text x="400" y="605" text-anchor="middle" font-family="monospace" font-size="30" font-weight="700" fill="${product.accentColor}">₹${product.price.toLocaleString("en-IN")}</text>
  <text x="400" y="720" text-anchor="middle" font-family="sans-serif" font-size="14" fill="#A3A9B4">Kathana Demo Store · ${CREDIT.watermark}</text>
</svg>`;
}

export function renderDemoStoreHtml(product: DemoStoreProduct, baseUrl: string): string {
  const imgUrl = `${baseUrl}/demo-store/img/${product.slug}.svg`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.description,
    image: [imgUrl],
    material: product.material,
    brand: { "@type": "Brand", name: product.brandName },
    offers: {
      "@type": "Offer",
      price: product.price,
      highPrice: product.mrp,
      priceCurrency: "INR",
      availability: "https://schema.org/InStock",
    },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: product.rating,
      reviewCount: product.reviewCount,
    },
  };

  return `<!--
  Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
  mydesignnexus
-->
<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="author" content="${CREDIT.name}" />
  <title>${product.title} — ${product.brandName} | Kathana Demo Store</title>
  <meta name="description" content="${product.description}" />
  <meta property="og:title" content="${product.title}" />
  <meta property="og:description" content="${product.description}" />
  <meta property="og:image" content="${imgUrl}" />
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
  <style>
    body { margin:0; font-family: system-ui, sans-serif; background:#0E1014; color:#EEF0F3; line-height:1.6; }
    .wrap { max-width:960px; margin:0 auto; padding:32px 24px; }
    .grid { display:grid; grid-template-columns: 1fr 1fr; gap:32px; align-items:start; }
    @media (max-width:720px){ .grid { grid-template-columns:1fr; } }
    img { width:100%; border-radius:16px; border:1px solid #2B303B; }
    .price { font-size:28px; font-weight:700; color:#FF8A3D; margin:12px 0; }
    .mrp { text-decoration:line-through; color:#A3A9B4; font-size:16px; margin-left:10px; }
    ul { padding-left:20px; }
    li { margin-bottom:8px; }
    a { color:#FF8A3D; }
    footer { margin-top:48px; padding-top:24px; border-top:1px solid #2B303B; color:#A3A9B4; font-size:13px; }
  </style>
</head>
<body>
  <div class="wrap">
    <p><a href="/demo-store">&larr; All demo store products</a> · <a href="/">Back to Kathana</a></p>
    <div class="grid">
      <img src="${imgUrl}" alt="${product.title}" width="800" height="800" />
      <div>
        <div style="color:#A3A9B4;font-size:13px;font-weight:600;">${product.brandName}</div>
        <h1 style="margin:6px 0 12px;">${product.title}</h1>
        <div class="price">₹${product.price.toLocaleString("en-IN")}<span class="mrp">₹${product.mrp.toLocaleString("en-IN")}</span></div>
        <p>${product.description}</p>
        <h3>Verified product facts</h3>
        <ul class="product-facts">
          ${product.facts.map((f) => `<li data-fact="${f.kind}">${f.text}</li>`).join("\n          ")}
        </ul>
      </div>
    </div>
    <footer>
      <a href="${CREDIT.url}" target="_blank" rel="noopener">${CREDIT.line}</a> · Fictional demo store product for Kathana import testing.
    </footer>
  </div>
</body>
</html>`;
}
