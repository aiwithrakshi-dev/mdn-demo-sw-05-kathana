/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import dns from "node:dns/promises";
import net from "node:net";
import * as cheerio from "cheerio";

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "metadata.google.internal",
  "metadata",
  "169.254.169.254",
  "0.0.0.0",
  "::1",
]);

export function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split(".").map(Number);
    if (parts[0] === 10) return true;
    if (parts[0] === 127) return true;
    if (parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const normalized = ip.toLowerCase();
    if (normalized === "::1" || normalized === "::") return true;
    if (normalized.startsWith("fc") || normalized.startsWith("fd")) return true;
    if (normalized.startsWith("fe80")) return true;
    if (normalized.startsWith("::ffff:127.") || normalized.startsWith("::ffff:10.") || normalized.startsWith("::ffff:192.168.")) {
      return true;
    }
    return false;
  }
  return true;
}

export async function assertSafePublicUrl(rawUrl: string, allowLocalDemoOrigin?: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("Invalid URL format.");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only http and https URLs are allowed.");
  }

  // Allow the app's own /demo-store/ paths cleanly without exposing internal loopback services
  if (allowLocalDemoOrigin && parsed.pathname.startsWith("/demo-store")) {
    const demoOrigin = new URL(allowLocalDemoOrigin);
    if (parsed.host === demoOrigin.host) {
      return parsed;
    }
  }

  const hostname = parsed.hostname.toLowerCase();
  if (BLOCKED_HOSTNAMES.has(hostname) || hostname.endsWith(".local") || hostname.endsWith(".internal")) {
    throw new Error("Private, loopback, or link-local addresses are blocked for security.");
  }

  if (net.isIP(hostname)) {
    if (isPrivateIp(hostname)) {
      throw new Error("Private, loopback, or link-local IP addresses are blocked for security.");
    }
    return parsed;
  }

  try {
    const addresses = await dns.lookup(hostname, { all: true });
    if (addresses.length === 0) throw new Error("Could not resolve hostname.");
    for (const addr of addresses) {
      if (isPrivateIp(addr.address)) {
        throw new Error("URL resolves to a private or loopback IP address and was refused.");
      }
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes("refused")) throw err;
    throw new Error("Could not verify hostname safety.");
  }

  return parsed;
}

export interface ParsedProductData {
  title: string;
  description: string;
  price: number;
  mrp: number | null;
  currency: string;
  images: Array<{ url: string; alt: string }>;
  attributes: Record<string, string>;
  facts: Array<{
    text: string;
    kind: "benefit" | "ingredient" | "spec" | "price" | "offer" | "rating" | "review";
    source: "page_jsonld" | "page_text";
    sourceRef: string;
  }>;
}

export function parseProductHtml(html: string, sourceUrl: string): ParsedProductData {
  const $ = cheerio.load(html);
  let title = "";
  let description = "";
  let price = 0;
  let mrp: number | null = null;
  let currency = "INR";
  const images: Array<{ url: string; alt: string }> = [];
  const attributes: Record<string, string> = {};
  const facts: ParsedProductData["facts"] = [];

  // 1. Parse JSON-LD Product schema
  $('script[type="application/ld+json"]').each((_idx, el) => {
    try {
      const raw = $(el).html();
      if (!raw) return;
      const json = JSON.parse(raw);
      const nodes = Array.isArray(json) ? json : json["@graph"] ? json["@graph"] : [json];
      for (const node of nodes) {
        if (node["@type"] === "Product") {
          if (node.name) title = String(node.name);
          if (node.description) description = String(node.description);
          const offers = Array.isArray(node.offers) ? node.offers[0] : node.offers;
          if (offers?.price) {
            price = Number(offers.price);
            currency = String(offers.priceCurrency || "INR");
            facts.push({
              text: `Listed price: ₹${price.toLocaleString("en-IN")}`,
              kind: "price",
              source: "page_jsonld",
              sourceRef: `${sourceUrl}#jsonld-offers`,
            });
          }
          if (offers?.highPrice && Number(offers.highPrice) > price) {
            mrp = Number(offers.highPrice);
          }
          if (node.material) {
            attributes.material = String(node.material);
            facts.push({
              text: `Material / composition: ${node.material}`,
              kind: "ingredient",
              source: "page_jsonld",
              sourceRef: `${sourceUrl}#jsonld-material`,
            });
          }
          if (node.brand?.name) {
            attributes.brand = String(node.brand.name);
          }
          if (node.image) {
            const imgs = Array.isArray(node.image) ? node.image : [node.image];
            for (const img of imgs) {
              const imgUrl = typeof img === "string" ? img : img?.url;
              if (imgUrl) images.push({ url: String(imgUrl), alt: title || "Product image" });
            }
          }
          if (node.aggregateRating?.ratingValue) {
            facts.push({
              text: `Store rating: ${node.aggregateRating.ratingValue}/5 from ${node.aggregateRating.reviewCount || 0} verified buyers`,
              kind: "rating",
              source: "page_jsonld",
              sourceRef: `${sourceUrl}#jsonld-rating`,
            });
          }
        }
      }
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  });

  // 2. Fallback to Open Graph & headings
  if (!title) {
    title = $('meta[property="og:title"]').attr("content") || $("h1").first().text().trim() || $("title").text().trim();
  }
  if (!description) {
    description = $('meta[property="og:description"]').attr("content") || $('meta[name="description"]').attr("content") || "";
  }
  if (images.length === 0) {
    const ogImage = $('meta[property="og:image"]').attr("content");
    if (ogImage) images.push({ url: ogImage, alt: title });
  }

  // 3. Extract factual bullet points from visible text
  $("[data-fact], .product-facts li, ul li").each((idx, el) => {
    if (idx > 8) return;
    const text = $(el).text().replace(/\s+/g, " ").trim();
    if (text.length >= 12 && text.length <= 220) {
      const kind = /₹|rs\.?|off|discount|free/i.test(text)
        ? "offer"
        : /cotton|silk|coffee|chicory|cast iron|lemon|neem|oil|extract|ingredient/i.test(text)
          ? "ingredient"
          : /weight|size|cm|mm|ml|grams|kg|pre-seasoned|handloom/i.test(text)
            ? "spec"
            : "benefit";
      if (!facts.some((f) => f.text === text)) {
        facts.push({
          text,
          kind,
          source: "page_text",
          sourceRef: `${sourceUrl}#li-${idx + 1}`,
        });
      }
    }
  });

  if (price === 0) {
    const match = $("body").text().match(/₹\s?([\d,]+)/);
    if (match) price = Number(match[1].replace(/,/g, ""));
  }

  return {
    title: title || "Imported Product",
    description,
    price: price || 499,
    mrp,
    currency,
    images,
    attributes,
    facts: facts.slice(0, 12),
  };
}
