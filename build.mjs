import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const SITE_MODE = (process.env.SITE_MODE || "smf").toLowerCase(); // 'hub' | 'saf' | 'smf'
const DIST_DIR = path.join(process.cwd(), "dist");

const SITE_CFG = {
  hub: {
    siteCode: "all",
    domain: "https://cleanmolecules.org",
    brand: "Clean Molecules",
    faviconLabel: "CM",
    tagline: "Independent Observatory for Bankable Aviation SAF & Sustainable Maritime Fuels",
    title: "Clean Molecules | Aviation SAF & Sustainable Maritime Fuels Benchmark Suite",
    desc: "Institutional digest-only benchmark suite coordinating saf.report (ReFuelEU Aviation, UK SAF Mandate, CORSIA, UDB/PoS) and smfledger.com (e-methanol, bio-methanol, green ammonia, HVO, Bio-LNG, FuelEU Maritime, EU ETS).",
    accent: "#0F766E",
    accentDark: "#115E59",
    bg: "#F4F7FA",
    nav: [
      { label: "Suite Hub", href: "/" },
      { label: "SAF Report", href: "https://saf.report/" },
      { label: "SMF Ledger", href: "https://smfledger.com/" },
      { label: "Audit Brief", href: "#audit-brief" },
      { label: "Inquiries & NDA", href: "#inquiry" },
      { label: "Legal & Privacy", href: "#legal" },
    ],
  },
  saf: {
    siteCode: "saf",
    domain: "https://saf.report",
    brand: "SAF.REPORT",
    faviconLabel: "SAF",
    tagline: "The Bankable SAF Index — e-SAF FID, Offtake, UDB & ReFuelEU Aviation Ledger",
    title: "SAF.REPORT | Bankable Aviation SAF, e-SAF FID & ReFuelEU Ledger",
    desc: "Independent public ledger tracking verified aviation SAF offtake deals, e-SAF FID milestones, HEFA/AtJ/PtL pathways, ReFuelEU Aviation (EU 2023/2405), UK SAF Mandate, CORSIA, and UDB/PoS signals.",
    accent: "#0F5C6E",
    accentDark: "#0A4351",
    bg: "#F8FAFC",
    nav: [
      { label: "Map & Ledger", href: "#ledger" },
      { label: "CleanMolecules Hub", href: "https://cleanmolecules.org/" },
      { label: "SMF Ledger", href: "https://smfledger.com/" },
      { label: "Inquiries & NDA", href: "#inquiry" },
      { label: "RSS Feed", href: "/feed.xml" },
      { label: "GitHub", href: "https://github.com/cadan19/cleanmolecules-org" },
    ],
  },
  smf: {
    siteCode: "smf",
    domain: "https://smfledger.com",
    brand: "SMF Ledger",
    faviconLabel: "SMF",
    tagline: "Global Sustainable Maritime Fuels & Bunkering Readiness Ledger",
    title: "SMF Ledger | Sustainable Maritime Fuels, Bunkering & FuelEU Maritime Ledger",
    desc: "Cryptographically chained maritime fuels ledger tracking e-methanol, bio-methanol, green ammonia, HVO/Bio-Diesel, Bio-LNG, hydrogen, bunkering readiness, FuelEU Maritime, and EU ETS compliance signals.",
    accent: "#0F5C6E",
    accentDark: "#0A4351",
    bg: "#F8FAFC",
    nav: [
      { label: "Map & Ledger", href: "#ledger" },
      { label: "CleanMolecules Hub", href: "https://cleanmolecules.org/" },
      { label: "SAF Report", href: "https://saf.report/" },
      { label: "Inquiries & NDA", href: "#inquiry" },
      { label: "RSS Feed", href: "/feed.xml" },
      { label: "GitHub", href: "https://github.com/cadan19/cleanmolecules-org" },
    ],
  },
};

const cfg = SITE_CFG[SITE_MODE] || SITE_CFG.hub;
const API_BASE = (process.env.CM_PUBLIC_API_BASE || cfg.domain).replace(/\/+$/, "");
const BUILD_ORIGIN = (process.env.CM_BUILD_ORIGIN || "https://cm-proxy.ops-64b.workers.dev").replace(/\/+$/, "");

function escHtml(s) {
  return String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function escXml(s) {
  return String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function slugify(s) {
  const clean = String(s ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return clean || "record";
}

function sha256Short(obj) {
  return crypto.createHash("sha256").update(JSON.stringify(obj)).digest("hex").slice(0, 12);
}

function sha256Full(obj) {
  return crypto.createHash("sha256").update(JSON.stringify(obj)).digest("hex");
}

function toText(v, fallback = "TBD") {
  if (v === null || v === undefined) return fallback;
  if (Array.isArray(v)) {
    const joined = v.map((x) => toText(x, "")).filter(Boolean).join(", ");
    return joined || fallback;
  }
  if (typeof v === "object") {
    return toText(v.en ?? v.label ?? v.name ?? v.value ?? "", fallback);
  }
  const s = String(v).trim();
  return s || fallback;
}

function isCrossDomainHref(href) {
  if (!/^https?:\/\//i.test(String(href || ""))) return false;
  try {
    return new URL(href).origin !== new URL(cfg.domain).origin;
  } catch {
    return false;
  }
}

function extAttrs(href) {
  return isCrossDomainHref(href) ? ' target="_blank" rel="noopener noreferrer"' : "";
}

function extIcon(href) {
  return isCrossDomainHref(href) ? '<span class="ext-icon" aria-hidden="true">&#8599;</span>' : "";
}

function renderAnchor(href, labelHtml, extra = "") {
  const clsAttr = extra ? ` ${extra}` : "";
  return `<a href="${escHtml(href)}"${extAttrs(href)}${clsAttr}>${labelHtml}${extIcon(href)}</a>`;
}

function badgePill(text, tone = "neutral") {
  const styles = {
    ok: "background:#DCFCE7;color:#166534;border:1px solid #BBF7D0;",
    warn: "background:#FEF3C7;color:#92400E;border:1px solid #FDE68A;",
    danger: "background:#FEE2E2;color:#991B1B;border:1px solid #FECACA;",
    info: "background:#E0F2FE;color:#075985;border:1px solid #BAE6FD;",
    neutral: "background:#F1F5F9;color:#334155;border:1px solid #E2E8F0;",
  };
  return `<span style="display:inline-block;padding:2px 8px;border-radius:999px;font-size:12px;font-weight:600;white-space:nowrap;${styles[tone] || styles.neutral}">${escHtml(text)}</span>`;
}

function tierTone(tier) {
  const t = String(tier || "").toUpperCase();
  if (t.includes("CANCEL") || t.includes("DELAY")) return "danger";
  if (t.includes("DELIVER") || t.includes("FID") || t.includes("FINANC") || t.includes("ACTIVE") || t.includes("CONSTRUCTION")) return "ok";
  if (t.includes("PERMIT") || t.includes("FEED") || t.includes("PRE-OP") || t.includes("BINDING")) return "info";
  if (t.includes("MOU") || t.includes("EXPLOR") || t.includes("FEAS")) return "warn";
  return "neutral";
}

const REGION_CENTROIDS = [
  ["north europe", [52.2, 4.4]], ["ara", [51.9, 4.5]], ["rotterdam", [51.92, 4.48]], ["antwerp", [51.22, 4.4]],
  ["eu", [50.1, 8.7]], ["europe", [50.8, 10.4]], ["uk", [53.5, -1.8]], ["united kingdom", [53.5, -1.8]],
  ["med", [40.4, -3.7]], ["iberia", [39.9, -4.0]], ["spain", [40.4, -3.7]], ["france", [46.6, 2.2]],
  ["germany", [51.2, 10.4]], ["norway", [60.5, 8.5]], ["sweden", [62.0, 15.0]], ["finland", [61.9, 25.7]],
  ["north america", [38.5, -97.0]], ["us", [38.5, -97.0]], ["usa", [38.5, -97.0]], ["canada", [56.1, -106.3]],
  ["apac", [18.0, 108.0]], ["china", [31.2, 121.5]], ["singapore", [1.35, 103.8]], ["japan", [36.2, 138.3]],
  ["india", [20.6, 78.9]], ["australia", [-25.3, 133.8]], ["oceania", [-25.3, 133.8]],
  ["mena", [25.2, 55.3]], ["middle east", [24.5, 50.0]], ["africa", [6.5, 3.4]], ["nigeria", [6.5, 3.4]],
  ["latam", [-15.8, -56.0]], ["brazil", [-14.2, -51.9]], ["chile", [-24.5, -69.5]],
  ["polar", [70.0, 20.0]], ["offshore", [55.0, 3.0]], ["global", [24.0, 12.0]],
];

function coordsForRegion(regionText, hubs, idx) {
  if (Array.isArray(hubs) && hubs.length > 0) {
    const h = hubs[0];
    const lat = Number(h.lat);
    const lng = Number(h.lng);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      return [Number(lat.toFixed(3)), Number(lng.toFixed(3))];
    }
  }
  const low = String(regionText || "global").toLowerCase();
  let base = [24.0, 12.0];
  for (const [k, pt] of REGION_CENTROIDS) {
    if (low.includes(k)) { base = pt; break; }
  }
  const angle = (idx * 2.399963) % (Math.PI * 2);
  const rad = 0.65 + ((idx % 7) * 0.45);
  return [
    Number((base[0] + Math.sin(angle) * rad).toFixed(3)),
    Number((base[1] + Math.cos(angle) * rad).toFixed(3)),
  ];
}

function isMeaningful(v) {
  const s = String(v ?? "").trim().toLowerCase();
  return Boolean(s && s !== "tbd" && s !== "not stated" && s !== "n/a" && s !== "—" && s !== "-" && s !== "neither" && s !== "other" && s !== "global" && s !== "global / unspecified" && s !== "unknown");
}

function normEntity(s) {
  return String(s ?? "")
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/\b(inc|corp|corporation|ltd|limited|llc|plc|group|airlines|aviation|corp|sa|ag|nv|bv|se|gmbh)\b/g, " ")
    .replace(/[^a-z0-9]+/g, "")
    .trim();
}

function normPathwayKey(s) {
  const low = String(s ?? "").toLowerCase().trim();
  if (!low || low === "tbd" || low === "not stated") return "";
  if (low.includes("e-saf") || low.includes("ptl") || low.includes("power-to-liquid")) return "esaf";
  if (low.includes("alcohol-to-jet") || low.includes("atj")) return "atj";
  if (low.includes("hefa")) return "hefa";
  if (low.includes("ft") || low.includes("fischer")) return "ft";
  return low.replace(/[^a-z0-9]+/g, "");
}

function extractRegulatoryTags(r, mode) {
  const hay = [r.regime, r.udbPos, r.pathway, r.claimType, r.region, r.title].join(" ").toLowerCase();
  const tags = [];
  if (mode === "saf") {
    if (/refueleu|eu 2023\/2405|\beu\b|e-saf|ptl/.test(hay)) tags.push("ReFuelEU 2023/2405");
    if (/\budb\b|union database|\bpos\b|proof of sustainability|counts/.test(hay)) tags.push("UDB / PoS");
    if (/red ?iii|rfnbo|e-saf|ptl|2023\/1184|2023\/1185/.test(hay)) tags.push("RED III / RFNBO");
    if (/uk saf|\buk\b/.test(hay)) tags.push("UK SAF Mandate");
    if (/corsia|icao/.test(hay)) tags.push("ICAO CORSIA");
    if (/45z|40b|greet|\bna\b|\bus\b/.test(hay)) tags.push("US IRA 45Z");
    if (/singapore|japan|apac/.test(hay)) tags.push("SG/JP Mandate");
  } else {
    if (/fueleu|methanol|ammonia|bio-?lng|hvo|\beu\b|ara|rotterdam|antwerp|med/.test(hay)) tags.push("FuelEU 2023/1805");
    if (/eu ets|\beu\b|ara|rotterdam|antwerp|med/.test(hay)) tags.push("EU ETS Maritime");
    if (/afir|bunkering|sts|terminal|lng/.test(hay)) tags.push("AFIR 2023/1804");
    if (/imo|net-?zero|gfi|global/.test(hay)) tags.push("IMO Net-Zero / GFI");
    if (/methanol|ammonia|hydrogen|igf/.test(hay)) tags.push("IGF Code");
    if (/iscc|rsb|certif|bio-/.test(hay)) tags.push("ISCC / RSB");
  }
  return [...new Set(tags)].slice(0, 4);
}

function scoreSafRecord(rec, isLegacy) {
  let score = 0;
  if (isMeaningful(rec.volume)) score += 4;
  if (isMeaningful(rec.pathway)) score += 2;
  if (isMeaningful(rec.udbPos)) score += 2;
  if (isMeaningful(rec.regime)) score += 2;
  if (rec.sourceUrl) score += 1;
  if (!isLegacy) score += 2;
  return score;
}

function mergeSafPair(winner, loser) {
  const merged = { ...winner };
  for (const field of ["volume", "pathway", "udbPos", "regime", "years", "claimType", "sourceUrl", "sourceLabel", "region"]) {
    if (!isMeaningful(merged[field]) && isMeaningful(loser[field])) {
      merged[field] = loser[field];
    }
  }
  if (String(loser.date || "") > String(merged.date || "")) merged.date = loser.date;
  merged.digest = sha256Full({
    key: merged.key, buyer: merged.buyer, producer: merged.producer,
    region: merged.region, pathway: merged.pathway, tier: merged.tier,
    regime: merged.regime, volume: merged.volume, udbPos: merged.udbPos, date: merged.date,
  });
  merged.digestShort = merged.digest.slice(0, 10);
  merged.regTags = extractRegulatoryTags(merged, "saf");
  return merged;
}

function normalizeSafDeals(safDealsJson, safReportJson) {
  const candidates = [];

  const listA = Array.isArray(safDealsJson?.deals) ? safDealsJson.deals : [];
  for (const d of listA) {
    const buyer = toText(d.buyer, "Unknown");
    const producer = toText(d.producer, "TBD");
    const rawId = String(d.id || `${buyer}-${producer}`);
    const isLegacy = /^legacy-/i.test(rawId);
    const key = slugify(rawId.replace(/^legacy-/i, ""));
    const region = toText(d.regions || d.region, "Global");
    const pathway = toText(d.pathway || d.fuel_pathway, "Not stated");
    const status = toText(d.status || d.claim_tier, "Announced MoU");
    const mandate = toText(d.mandate || d.regulatory_regime, "Global / Unspecified");
    const srcUrl = toText(d.sourceUrl || d.primary_source_url || d.source_url, "");
    const record = {
      key: `saf:${key}`,
      slug: key,
      title: `${buyer} × ${producer}`,
      buyer,
      producer,
      region,
      pathway,
      tier: status,
      regime: mandate,
      volume: toText(d.volume, "TBD"),
      years: toText(d.years, "TBD"),
      claimType: toText(d.claimType || d.claim_type, "Not stated"),
      udbPos: toText(d.refueleuCounts || d.udb_pos_poc_status, "Not stated"),
      date: toText(d.verified || d.observed_utc || safDealsJson?.approved, new Date().toISOString().slice(0, 10)).slice(0, 10),
      sourceUrl: /^https?:\/\//i.test(srcUrl) ? srcUrl : "",
      sourceLabel: toText(d.sourceLabel || d.source_label, "Official Source"),
      hubs: [],
      _isLegacy: isLegacy,
    };
    record._score = scoreSafRecord(record, isLegacy);
    candidates.push(record);
  }

  const listB = Array.isArray(safReportJson?.deals) ? safReportJson.deals : [];
  for (const d of listB) {
    const buyer = toText(d.buyer, "Unknown");
    const producer = toText(d.producer, "TBD");
    const rawId = String(d.deal_id || `${buyer}-${producer}`);
    const isLegacy = /^legacy-/i.test(rawId);
    const key = slugify(rawId.replace(/^legacy-/i, ""));
    const region = toText(d.region, "Global");
    const pathway = toText(d.pathway, "Not stated");
    const status = toText(d.claim_tier, "Announced MoU");
    const regime = toText(d.regulatory_regime, "Global");
    const srcUrl = toText(d.primary_source_url, "");
    const vol = d.volume_kt_yr != null ? `${d.volume_kt_yr} kt/yr` : "TBD";
    const record = {
      key: `saf:${key}`,
      slug: key,
      title: `${buyer} × ${producer}`,
      buyer,
      producer,
      region,
      pathway,
      tier: status,
      regime,
      volume: vol,
      years: d.offtake_tenor_yr != null ? `${d.offtake_tenor_yr} yr` : "TBD",
      claimType: toText(d.feedstock_origin_status, "Not stated"),
      udbPos: toText(d.udb_pos_poc_status, "Not stated"),
      date: toText(d.observed_utc, new Date().toISOString().slice(0, 10)).slice(0, 10),
      sourceUrl: /^https?:\/\//i.test(srcUrl) ? srcUrl : "",
      sourceLabel: toText(d.source_type, "Public Source"),
      hubs: [],
      _isLegacy: isLegacy,
    };
    record._score = scoreSafRecord(record, isLegacy);
    candidates.push(record);
  }

  // Sort richest & non-legacy first so the richest canonical record wins and backfills any blank fields from duplicates
  candidates.sort((a, b) => (b._score - a._score) || String(b.date).localeCompare(String(a.date)));

  const out = [];
  const bySlug = new Map();
  const byPair = new Map();

  for (const c of candidates) {
    const nb = normEntity(c.buyer);
    const np = normEntity(c.producer);
    const pwKey = normPathwayKey(c.pathway);
    const isWildcardBuyer = !nb || nb === "tbd" || nb === "openmarket" || nb === "unknown";

    let existingIdx = -1;
    if (bySlug.has(c.slug)) {
      existingIdx = bySlug.get(c.slug);
    } else if (np && np !== "tbd") {
      const pairKey = `${nb}::${np}`;
      if (!isWildcardBuyer && byPair.has(pairKey)) {
        const candIdx = byPair.get(pairKey);
        const exPw = normPathwayKey(out[candIdx].pathway);
        if (!pwKey || !exPw || pwKey === exPw) existingIdx = candIdx;
      } else if (isWildcardBuyer && pwKey) {
        const wildKey = `${nb}::${np}::${pwKey}`;
        if (byPair.has(wildKey)) existingIdx = byPair.get(wildKey);
      }
    }

    if (existingIdx >= 0) {
      out[existingIdx] = mergeSafPair(out[existingIdx], c);
      continue;
    }

    const clean = { ...c };
    delete clean._isLegacy;
    delete clean._score;
    clean.digest = sha256Full(clean);
    clean.digestShort = clean.digest.slice(0, 10);
    clean.regTags = extractRegulatoryTags(clean, "saf");

    const idx = out.length;
    out.push(clean);
    bySlug.set(clean.slug, idx);
    if (np && np !== "tbd") {
      if (!isWildcardBuyer) byPair.set(`${nb}::${np}`, idx);
      else if (pwKey) byPair.set(`${nb}::${np}::${pwKey}`, idx);
    }
  }

  return out.sort((a, b) => String(b.date).localeCompare(String(a.date)) || a.title.localeCompare(b.title));
}

function normalizeSmfDeals(smfJson) {
  const list = Array.isArray(smfJson?.deals) ? smfJson.deals : [];
  const seen = new Set();
  const out = [];
  for (let i = 0; i < list.length; i++) {
    const d = list[i];
    const buyer = toText(d.buyer, "Unknown");
    const producer = toText(d.producer, "TBD");
    const title = toText(d.title, buyer && producer ? `${buyer} × ${producer}` : `Maritime Record ${i + 1}`);
    const key = slugify(d.id || title);
    if (seen.has(key)) continue;
    seen.add(key);
    const srcUrl = toText(d.sourceUrl || d.source_url, "");
    const record = {
      key: `smf:${key}`,
      slug: key,
      title,
      buyer,
      producer,
      region: toText(d.corridor, "Global"),
      pathway: toText(d.fuel_pathway || d.fuelPathway, "Not stated"),
      tier: toText(d.bankability_tier, "Exploratory / MoU"),
      regime: toText(d.bunkering_readiness, "Feasibility Only"),
      volume: toText(d.volume, "TBD"),
      years: "—",
      claimType: toText(d.claim_type, "Hybrid / Unspecified"),
      udbPos: toText(d.ghg_certification || d.cert_status, "Not stated"),
      date: toText(d.date || smfJson?.approved, new Date().toISOString().slice(0, 10)).slice(0, 10),
      sourceUrl: /^https?:\/\//i.test(srcUrl) ? srcUrl : "",
      sourceLabel: toText(d.sourceLabel, "Official Source"),
      hubs: Array.isArray(d.hubs) ? d.hubs : [],
      evidenceHashShort: toText(d.evidence_hash_short, ""),
      prevHashShort: toText(d.prev_hash_short, ""),
      snapshotRef: toText(d.snapshot_ref, ""),
    };
    const digest = sha256Full(record);
    record.digest = digest;
    record.digestShort = record.evidenceHashShort || digest.slice(0, 10);
    record.regTags = extractRegulatoryTags(record, "smf");
    out.push(record);
  }
  return out.sort((a, b) => String(b.date).localeCompare(String(a.date)) || a.title.localeCompare(b.title));
}

function sharedCss() {
  return `
:root{--navy:#0B132B;--navy-light:#162244;--accent:${cfg.accent};--accent-dark:${cfg.accentDark};--bg:${cfg.bg};--card:#FFFFFF;--ink:#0F172A;--muted:#64748B;--border:#E2E8F0;}
*{box-sizing:border-box}
body{margin:0;overflow-x:hidden;font-family:Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:var(--bg);color:var(--ink);line-height:1.58}
a{color:var(--accent);text-decoration:none}a:hover{text-decoration:underline}
.topbar{background:var(--navy);color:#fff;border-bottom:1px solid rgba(255,255,255,.08)}
.wrap{max-width:1240px;margin:0 auto;padding:0 20px}
.nav{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;padding:15px 0}
.brand{font-size:18px;font-weight:800;letter-spacing:-0.02em;color:#fff;display:flex;align-items:center;gap:10px}
.brand-dot{width:10px;height:10px;border-radius:50%;background:#2dd4bf;display:inline-block}
.nav-links{display:flex;gap:18px;flex-wrap:wrap;font-size:14px}
.nav-links a{color:#CBD5E1;font-weight:500}.nav-links a:hover{color:#fff}
.ext-icon{display:inline-block;margin-left:3px;font-size:.88em;opacity:.82}
.ticker-dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:#10B981;flex-shrink:0}
.ticker-dot.warn{background:#F59E0B}.ticker-dot.danger{background:#EF4444}.ticker-dot.info{background:#38BDF8}
.map-shell{border:1px solid #1e293b;border-radius:10px;overflow:hidden;background:#090e17;box-shadow:0 4px 18px rgba(9,14,23,.18)}
#cm-map,#cm-map.leaflet-container,.leaflet-container{background:#090e17}
#cm-map{height:400px;width:100%}
.leaflet-control-zoom{border:1px solid #1e293b !important;box-shadow:0 2px 8px rgba(0,0,0,.45) !important;border-radius:8px;overflow:hidden}
.leaflet-control-zoom a{background:#0d1520 !important;color:#e2e8f0 !important;border-bottom:1px solid #1e293b !important}
.leaflet-control-zoom a:hover{background:#162235 !important;color:#fff !important}
.leaflet-control-zoom a:last-child{border-bottom:none !important}
.leaflet-control-attribution{background:rgba(13,21,32,.88) !important;color:#94a3b8 !important;border-top:1px solid #1e293b;border-left:1px solid #1e293b;font-size:11px;padding:2px 6px !important}
.leaflet-control-attribution a{color:#cbd5e1 !important}
.leaflet-popup-content-wrapper,.leaflet-popup-tip{background:#0d1520 !important;color:#e2e8f0 !important;border:1px solid #1e293b;box-shadow:0 8px 24px rgba(0,0,0,.55)}
.leaflet-popup-content a{color:#38bdf8;font-weight:600}
.cm-osm-dark{filter:invert(100%) hue-rotate(180deg) brightness(95%) contrast(90%)}
.cm-desk-ticker{display:flex;align-items:stretch;background:#070d16;border-top:1px solid #1e293b;overflow:hidden;position:relative;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:12px;color:#cbd5e1}
.cm-desk-badge{position:relative;z-index:2;display:flex;align-items:center;gap:7px;padding:10px 14px;background:#0f192b;color:#2dd4bf;border-right:1px solid #334155;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;white-space:nowrap;flex-shrink:0}
.cm-desk-dot{width:7px;height:7px;border-radius:50%;background:#2dd4bf;box-shadow:0 0 8px rgba(45,212,191,.75);animation:cm-pulse 2.2s ease-in-out infinite}
.cm-desk-viewport{flex:1;min-width:0;overflow:hidden;display:flex;align-items:center;padding:8px 0;-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 18px,#000 calc(100% - 28px),transparent 100%);mask-image:linear-gradient(90deg,transparent 0,#000 18px,#000 calc(100% - 28px),transparent 100%)}
.cm-desk-track{display:flex;width:max-content;will-change:transform;animation:cm-desk-scroll var(--cm-ticker-dur,100s) linear infinite}
.cm-desk-group{display:flex;align-items:center;gap:22px;padding-left:16px;padding-right:10px;white-space:nowrap;flex-shrink:0}
.cm-desk-ticker:hover .cm-desk-track,.cm-desk-ticker:focus-within .cm-desk-track{animation-play-state:paused}
.cm-desk-item{appearance:none;background:transparent;border:none;padding:3px 7px;border-radius:4px;font:inherit;color:#cbd5e1;cursor:pointer;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;transition:background .15s,color .15s}
.cm-desk-item:hover,.cm-desk-item:focus-visible{background:rgba(45,212,191,.14);color:#fff;outline:1px solid rgba(45,212,191,.45)}
.cm-desk-item strong{color:#f1f5f9}
.cm-desk-sep{color:#334155}
@keyframes cm-desk-scroll{0%{transform:translate3d(0,0,0)}100%{transform:translate3d(-50%,0,0)}}
@keyframes cm-pulse{0%,100%{opacity:1}50%{opacity:.45}}
@media (prefers-reduced-motion:reduce){.cm-desk-track{animation:none !important}.cm-desk-viewport{overflow-x:auto;-webkit-mask-image:none;mask-image:none}.cm-desk-dot{animation:none}}
tr.row-highlight td{background:#ecfeff !important;box-shadow:inset 0 2px 0 #0d9488,inset 0 -2px 0 #0d9488;transition:background .3s ease}
.hero{background:linear-gradient(135deg,var(--navy) 0%,var(--navy-light) 100%);color:#fff;padding:42px 0 36px}
.hero h1{margin:0 0 12px;font-size:clamp(26px,3.6vw,38px);line-height:1.18;letter-spacing:-0.02em}
.hero p{margin:0;max-width:860px;color:#CBD5E1;font-size:16px}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;margin-top:24px}
.kpi{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);border-radius:10px;padding:14px 16px}
.kpi .label{font-size:11.5px;text-transform:uppercase;letter-spacing:.05em;color:#94A3B8}
.kpi .val{font-size:24px;font-weight:800;margin-top:4px;color:#fff}
.kpi .sub{font-size:12px;color:#94A3B8;margin-top:2px}
main{padding:28px 0 56px}
.card{background:var(--card);border:1px solid var(--border);border-radius:12px;padding:22px;margin-bottom:20px;box-shadow:0 1px 2px rgba(15,23,42,.04)}
.outlet-card{border-top:4px solid #0284C7;display:flex;flex-direction:column;justify-content:space-between}
.outlet-card.smf{border-top-color:#0F5C6E}
.btn{display:inline-block;background:var(--accent);color:#fff;padding:9px 16px;border-radius:8px;font-size:14px;font-weight:600;border:none;cursor:pointer}
.btn:hover{background:var(--accent-dark);text-decoration:none}
.btn-outline{background:#fff;color:var(--accent);border:1px solid var(--accent)}
.btn-outline:hover{background:#F0F9FF}
.controls{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:14px;align-items:center}
.controls input,.controls select{padding:9px 12px;border:1px solid var(--border);border-radius:8px;font-size:14px;background:#fff;color:var(--ink)}
.controls input{flex:1;min-width:220px}
.table-wrap{overflow-x:auto}
table{width:100%;border-collapse:collapse;font-size:13.5px}
th{text-align:left;padding:10px;border-bottom:2px solid var(--border);color:var(--muted);font-size:11.5px;text-transform:uppercase;letter-spacing:.04em;white-space:nowrap}
td{padding:11px 10px;border-bottom:1px solid var(--border);vertical-align:top}
tr:hover td{background:#F8FAFC}
tr.extra-row{display:none}
.tag{display:inline-block;padding:1px 6px;margin:2px 3px 0 0;border-radius:4px;font-size:10.5px;background:#f1f5f9;color:#334155;border:1px solid #e2e8f0;white-space:nowrap}
.mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px}
.grid-2{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:18px}
.faq-item{border-top:1px solid var(--border);padding:14px 0}.faq-item:first-child{border-top:none;padding-top:0}
.faq-item h3{margin:0 0 6px;font-size:15.5px;color:var(--navy)}
.faq-item p{margin:0;color:#334155;font-size:14px}
.form-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin-bottom:12px}
.form-grid input,textarea,.inquiry-select{width:100%;padding:10px 12px;border:1px solid var(--border);border-radius:8px;font:inherit;font-size:14px;background:#fff;color:var(--ink)}
.field-label{display:block;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:#334155;margin:0 0 6px}
.business-notice{background:#f0fdfa;border:1px solid #99f6e4;border-left:4px solid #0f766e;border-radius:8px;padding:10px 12px;font-size:12.5px;color:#115e59;margin-bottom:12px;line-height:1.5}
.desk-callout{display:inline-flex;align-items:center;gap:6px;background:#F8FAFC;border:1px solid var(--border);border-radius:8px;padding:7px 12px;font-size:13px;color:#334155;margin-bottom:14px;flex-wrap:wrap}
.desk-callout a{font-weight:700}
pre{background:#0F172A;color:#E2E8F0;padding:14px;border-radius:8px;overflow-x:auto;font-size:12.5px;line-height:1.5}
.legal-box{background:#F8FAFC;border:1px solid var(--border);border-radius:10px;padding:18px 20px;font-size:12.5px;color:#475569;line-height:1.6}
.legal-box h2{font-size:14px;color:var(--navy);margin:0 0 8px}
.footer{border-top:1px solid var(--border);padding:26px 0;color:var(--muted);font-size:13px;background:#fff}
.footer-flex{display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px}
.hp{position:absolute;left:-9999px;opacity:0}
.lang-switch{display:inline-flex;border:1px solid var(--border);border-radius:7px;overflow:hidden;margin-left:6px;background:#F8FAFC}
.lang-btn{background:transparent;color:#475569;border:0;padding:4px 8px;font-size:11.5px;font-weight:700;cursor:pointer;font-family:inherit}
.lang-btn+.lang-btn{border-left:1px solid var(--border)}
.lang-btn.active{background:var(--accent);color:#fff}
.lang-btn:hover:not(.active){background:#E2E8F0;color:var(--navy)}
@media (max-width:640px){.wrap{padding:0 14px}#cm-map{height:300px}.card{padding:16px}.cm-desk-badge{padding:8px 10px;font-size:10px;letter-spacing:.05em}.cm-desk-ticker{font-size:11px}}
`;
}

function inquirySectionHtml() {
  const siteLabel = SITE_MODE === "saf" ? "SAF.REPORT (SAF)" : (SITE_MODE === "smf" ? "SMF Ledger (SMF)" : "Clean Molecules Hub");
  const siteCodeVal = SITE_MODE === "hub" ? "hub" : cfg.siteCode;
  return `
    <section class="card" id="inquiry" aria-label="Client, auditor, M&amp;A and fuel source inquiry form">
      <div style="font-size:11.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--accent);margin-bottom:4px;">Client, Auditor &amp; M&amp;A Desk &middot; ${escHtml(siteLabel)}</div>
      <h2 style="margin:0 0 8px;font-size:20px;">Inquiries, Data Room Access &amp; Source Suggestions</h2>
      <p style="margin:0 0 12px;color:var(--muted);font-size:14px;">Select an inquiry type below so institutional, NDA Data Room, and verification inquiries are routed cleanly apart from anonymous SAF or maritime fuel source suggestions.</p>
      <div class="desk-callout">
        <span>Direct client, auditor &amp; M&amp;A desk:</span>
        <a href="mailto:info@cleanmolecules.org">info@cleanmolecules.org</a>
      </div>
      <form id="cmInquiryForm" data-site-code="${escHtml(siteCodeVal)}">
        <input class="hp" type="text" name="website" tabindex="-1" autocomplete="off"/>
        <div style="margin-bottom:12px;">
          <label class="field-label" for="inquiryType">Inquiry Type / Subject</label>
          <select id="inquiryType" name="inquiry_type" class="inquiry-select" required>
            <option value="institutional_data_access">1. Institutional / Enterprise Data Access (API &amp; Time-Series)</option>
            <option value="ma_data_room_nda">2. M&amp;A Data Room &amp; NDA Vault Inspection</option>
            <option value="auditor_verification">3. Auditor / Verification Inquiry</option>
            <option value="suggest_fuel_source">4. Suggest Official SAF / Maritime Fuel Source</option>
            <option value="technical_correction">5. Report Broken Link / Technical Correction</option>
          </select>
        </div>

        <div id="businessFields">
          <div class="business-notice">
            <strong>Zero-Tracking Privacy Notice:</strong> Business email and organization are used <em>solely</em> to process your NDA, verification, or Data Room access request, in full compliance with our zero-tracking GDPR / AVG policy.
          </div>
          <div class="form-grid">
            <div>
              <label class="field-label" for="bizEmail">Business Email Address *</label>
              <input id="bizEmail" type="email" name="email" placeholder="name@organization.com" required/>
            </div>
            <div>
              <label class="field-label" for="bizOrg">Organization *</label>
              <input id="bizOrg" type="text" name="organization" placeholder="Company, airline, shipowner, or auditor" required/>
            </div>
            <div>
              <label class="field-label" for="bizName">Name (optional)</label>
              <input id="bizName" type="text" name="name" placeholder="Full name or role"/>
            </div>
          </div>
        </div>

        <div id="publicFields" style="display:none;">
          <div class="form-grid">
            <div>
              <label class="field-label" for="pubUrl">Official Filing / Source URL (optional)</label>
              <input id="pubUrl" type="url" name="ref_url" placeholder="https://..."/>
            </div>
            <div>
              <label class="field-label" for="pubEmail">Reply Email (optional &mdash; stays anonymous if blank)</label>
              <input id="pubEmail" type="email" name="optional_email" placeholder="Optional reply email"/>
            </div>
          </div>
        </div>

        <div style="margin-bottom:4px;">
          <label class="field-label" for="inqMsg">Details / Message *</label>
          <textarea id="inqMsg" name="message" rows="4" required placeholder="Describe your data access scope, NDA/Data Room inquiry, audit reference, or official SAF / maritime fuel filing URL..."></textarea>
        </div>
        <div style="margin-top:12px;display:flex;gap:12px;align-items:center;flex-wrap:wrap;">
          <button type="submit" class="btn">Submit Securely</button>
          <span id="fbStatus" style="font-size:13.5px;color:var(--muted);" role="status" aria-live="polite"></span>
        </div>
      </form>
    </section>`;
}

function inquiryScriptHtml() {
  return `
  <script>
    (function(){
      var form = document.getElementById('cmInquiryForm');
      var sel = document.getElementById('inquiryType');
      var bizBox = document.getElementById('businessFields');
      var pubBox = document.getElementById('publicFields');
      var bizEmail = document.getElementById('bizEmail');
      var bizOrg = document.getElementById('bizOrg');
      var st = document.getElementById('fbStatus');
      if (!form || !sel) return;
      var BIZ_TYPES = { institutional_data_access: true, ma_data_room_nda: true, auditor_verification: true };
      function syncFields(){
        var isBiz = Boolean(BIZ_TYPES[sel.value]);
        if (bizBox) bizBox.style.display = isBiz ? '' : 'none';
        if (pubBox) pubBox.style.display = isBiz ? 'none' : '';
        if (bizEmail) bizEmail.required = isBiz;
        if (bizOrg) bizOrg.required = isBiz;
      }
      sel.addEventListener('change', syncFields);
      syncFields();

      form.addEventListener('submit', async function(e){
        e.preventDefault();
        if (!form.reportValidity()) return;
        if (st) { st.style.color = '#64748B'; st.textContent = 'Sending securely...'; }
        var fd = new FormData(form);
        var typeVal = String(fd.get('inquiry_type') || 'institutional_data_access');
        var isBiz = Boolean(BIZ_TYPES[typeVal]);
        var payload = {
          inquiry_type: typeVal,
          site_code: form.getAttribute('data-site-code') || 'hub',
          email: String(isBiz ? (fd.get('email') || '') : (fd.get('optional_email') || '')).trim(),
          organization: String(isBiz ? (fd.get('organization') || '') : '').trim(),
          name: String(isBiz ? (fd.get('name') || '') : '').trim(),
          url: String(!isBiz ? (fd.get('ref_url') || '') : '').trim() || window.location.href,
          message: String(fd.get('message') || '').trim(),
          website: String(fd.get('website') || '')
        };
        try {
          var res = await fetch('/api/v1/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
          var j = await res.json().catch(function(){ return {}; });
          if (res.ok && j.ok !== false) {
            if (st) { st.style.color = '#166534'; st.textContent = 'Thank you — received securely by info@cleanmolecules.org.'; }
            form.reset();
            syncFields();
          } else {
            if (st) { st.style.color = '#991B1B'; st.textContent = j.error || 'Could not submit. Please email info@cleanmolecules.org.'; }
          }
        } catch (err) {
          if (st) { st.style.color = '#991B1B'; st.textContent = 'Network error. Please email info@cleanmolecules.org.'; }
        }
      });
    })();
  </script>`;
}

function legalDisclaimerHtml() {
  return `
    <div class="legal-box" id="legal">
      <h2 data-i18n="legal_h2">Legal Notice, Methodological Scope &amp; GDPR Zero-Tracking Declaration</h2>
      <p style="margin:0 0 8px;"><strong>Informational &amp; Digest-Only Boundary:</strong> Clean Molecules Suite (<code>cleanmolecules.org</code>, <code>saf.report</code>, <code>smfledger.com</code>) publishes factual, timestamped attestations derived from public corporate, port, and regulatory sources covering aviation SAF (ReFuelEU Aviation EU 2023/2405, UK SAF Mandate, CORSIA, UDB/PoS) and sustainable maritime fuels (FuelEU Maritime, EU ETS). Content does <em>not</em> constitute investment, legal, financial, or statutory compliance certification advice.</p>
      <p style="margin:0 0 8px;"><strong>M&amp;A Data Scope &amp; Private Archive (<code>latest_attestation_only</code>):</strong> Public feeds and detail pages strictly enforce <code>public_scope: "latest_attestation_only"</code>, exposing latest verified record metadata and SHA-256 digests only. Full multi-year historical time series and raw NDA-only verification archives are strictly confidential and reserved for institutional/M&amp;A licensing.</p>
      <p style="margin:0;"><strong>GDPR Zero-Tracking:</strong> Interactive global maps on outlet pages load static <strong>Esri World Dark Gray</strong> basemap tiles (<code>server.arcgisonline.com</code>) with an automatic <strong>OpenStreetMap</strong> (<code>tile.openstreetmap.org</code>) fallback purely for static geographic display. This website sets <strong>no cookies</strong>, loads <strong>no third-party advertising or analytics trackers</strong>, and performs zero cross-site profiling. Optional inquiry or NDA submissions are processed solely to respond to the request (commercial, auditor, M&amp;A &amp; GDPR / AVG contact: <a href="mailto:info@cleanmolecules.org">info@cleanmolecules.org</a>).</p>
    </div>`;
}

function renderShell({ title, description, canonicalPath, jsonLd, extraHead = "", bodyHtml }) {
  const canonicalUrl = `${cfg.domain}${canonicalPath}`;
  const navHtml = cfg.nav.map((n) => renderAnchor(n.href, escHtml(n.label))).join("");
  const langSwitcher = SITE_MODE === "saf"
    ? `<div class="lang-switch" role="group" aria-label="Language"><button type="button" class="lang-btn active" data-lang="en" aria-pressed="true">EN</button><button type="button" class="lang-btn" data-lang="es" aria-pressed="false">ES</button><button type="button" class="lang-btn" data-lang="pt" aria-pressed="false">PT</button></div>`
    : "";
  const suiteLinks = [
    renderAnchor(SITE_MODE === "hub" ? "/" : "https://cleanmolecules.org/", "cleanmolecules.org"),
    renderAnchor(SITE_MODE === "saf" ? "/" : "https://saf.report/", "saf.report"),
    renderAnchor(SITE_MODE === "smf" ? "/" : "https://smfledger.com/", "smfledger.com"),
  ].join(" &middot; ");
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <title>${escHtml(title)}</title>
  <meta name="description" content="${escHtml(description)}"/>
  <link rel="canonical" href="${escHtml(canonicalUrl)}"/>
  <link rel="icon" type="image/svg+xml" href="/favicon.svg"/>
  <meta property="og:type" content="website"/>
  <meta property="og:title" content="${escHtml(title)}"/>
  <meta property="og:description" content="${escHtml(description)}"/>
  <meta property="og:url" content="${escHtml(canonicalUrl)}"/>
  <link rel="alternate" type="application/rss+xml" title="${escHtml(cfg.brand)} Feed" href="${escHtml(cfg.domain)}/feed.xml"/>
  ${extraHead}
  <style>${sharedCss()}</style>
  ${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>` : ""}
</head>
<body>
  <header class="topbar">
    <div class="wrap nav">
      <a class="brand" href="/"><span class="brand-dot"></span>${escHtml(cfg.brand)}</a>
      <nav class="nav-links">${navHtml}${langSwitcher}</nav>
    </div>
  </header>
  ${bodyHtml}
  <footer class="footer">
    <div class="wrap footer-flex">
      <div>&copy; 2026 Clean Molecules Suite (${suiteLinks}) &middot; Contact: <a href="mailto:info@cleanmolecules.org">info@cleanmolecules.org</a>.</div>
      <div>
        <a href="/llms.txt">llms.txt</a> &middot;
        <a href="/openapi.json">OpenAPI</a> &middot;
        <a href="/feed.xml">RSS</a> &middot;
        <a href="/sitemap.xml">Sitemap</a> &middot;
        ${renderAnchor("https://github.com/cadan19/cleanmolecules-org", "GitHub")}
      </div>
    </div>
  </footer>
</body>
</html>`;
}

function renderDetailPage(r) {
  const pagePath = `/d/${r.slug}/`;
  const title = `${r.title} (${r.region}, ${r.pathway}) | ${cfg.brand}`;
  const desc = `Verified ${SITE_MODE === "saf" ? "aviation SAF" : "sustainable maritime fuel"} record for ${r.title} (${r.region}). Pathway: ${r.pathway}. Tier: ${r.tier}. ${SITE_MODE === "saf" ? "Regime" : "Bunkering"}: ${r.regime}. SHA-256 digest ${r.digestShort}.`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    license: "https://creativecommons.org/licenses/by/4.0/",
    name: `${r.title} — ${cfg.brand}`,
    description: desc,
    url: `${cfg.domain}${pagePath}`,
    identifier: r.key,
    dateModified: r.date,
    creator: { "@type": "Organization", name: "Clean Molecules Suite", url: "https://cleanmolecules.org", email: "info@cleanmolecules.org" },
  };
  const bodyHtml = `
  <section class="hero">
    <div class="wrap">
      <div style="font-size:13px;color:#94A3B8;margin-bottom:8px;"><a href="/" style="color:#CBD5E1;">&larr; Back to ${escHtml(cfg.brand)} Ledger</a> &middot; ${escHtml(r.region)} &middot; <span class="mono">${escHtml(r.key)}</span></div>
      <h1>${escHtml(r.title)}</h1>
      <p>${escHtml(r.pathway)} &middot; ${escHtml(r.region)} &middot; Tier: <strong>${escHtml(r.tier)}</strong> &middot; Volume: <strong>${escHtml(r.volume)}</strong></p>
    </div>
  </section>
  <main class="wrap">
    <div class="grid-2">
      <div class="card">
        <h2 style="margin-top:0;font-size:18px;">Commercial &amp; Regulatory Reality</h2>
        <table><tbody>
          <tr><th>Record Key</th><td class="mono">${escHtml(r.key)}</td></tr>
          <tr><th>Buyer / Offtaker</th><td><strong>${escHtml(r.buyer)}</strong></td></tr>
          <tr><th>Producer / Supplier</th><td>${escHtml(r.producer)}</td></tr>
          <tr><th>${SITE_MODE === "saf" ? "Region" : "Corridor"}</th><td>${escHtml(r.region)}</td></tr>
          <tr><th>Fuel Pathway</th><td>${escHtml(r.pathway)}</td></tr>
          <tr><th>Bankability / Status</th><td>${badgePill(r.tier, tierTone(r.tier))}</td></tr>
          <tr><th>${SITE_MODE === "saf" ? "Regulatory Regime" : "Bunkering Readiness"}</th><td>${escHtml(r.regime)}</td></tr>
          <tr><th>Volume / Term</th><td>${escHtml(r.volume)}${r.years && r.years !== "—" ? ` &middot; ${escHtml(r.years)}` : ""}</td></tr>
          <tr><th>${SITE_MODE === "saf" ? "UDB / PoS Status" : "GHG Certification"}</th><td>${escHtml(r.udbPos)}</td></tr>
          <tr><th>Primary Source</th><td>${r.sourceUrl ? `<a href="${escHtml(r.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escHtml(r.sourceLabel)}<span class="ext-icon" aria-hidden="true">&#8599;</span></a>` : escHtml(r.sourceLabel)}</td></tr>
        </tbody></table>
      </div>
      <div class="card">
        <h2 style="margin-top:0;font-size:18px;">Digest &amp; Provenance Metadata</h2>
        <table><tbody>
          <tr><th>Verified Date</th><td class="mono">${escHtml(r.date)}</td></tr>
          <tr><th>SHA-256 Digest</th><td class="mono" style="word-break:break-all;">${escHtml(r.digest)}</td></tr>
          ${r.evidenceHashShort ? `<tr><th>Chain Evidence Hash</th><td class="mono">${escHtml(r.evidenceHashShort)}</td></tr>` : ""}
          ${r.prevHashShort ? `<tr><th>Previous Chain Hash</th><td class="mono">${escHtml(r.prevHashShort)}</td></tr>` : ""}
          ${r.snapshotRef ? `<tr><th>Snapshot Ref</th><td class="mono">${escHtml(r.snapshotRef)}</td></tr>` : ""}
          <tr><th>Scope Boundary</th><td>Digest-only factual metadata &middot; Contact: <a href="mailto:info@cleanmolecules.org">info@cleanmolecules.org</a></td></tr>
        </tbody></table>
      </div>
    </div>
    ${legalDisclaimerHtml()}
  </main>`;
  return renderShell({ title, description: desc, canonicalPath: pagePath, jsonLd, bodyHtml });
}

function renderHubHomePage(safDeals, smfDeals) {
  const totalCount = safDeals.length + smfDeals.length;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: cfg.title,
    description: cfg.desc,
    url: `${cfg.domain}/`,
    publisher: { "@type": "Organization", name: "Clean Molecules Suite", url: "https://cleanmolecules.org", email: "info@cleanmolecules.org" },
  };
  const bodyHtml = `
  <section class="hero">
    <div class="wrap">
      <div style="font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:#5eead4;font-weight:700;margin-bottom:8px;">Institutional Clean Fuels Benchmark Suite &middot; Aviation &amp; Maritime</div>
      <h1>${escHtml(cfg.tagline)}</h1>
      <p>${escHtml(cfg.desc)}</p>
      <div class="kpis">
        <div class="kpi"><div class="label">Verified Suite Records</div><div class="val">${totalCount}</div><div class="sub">${safDeals.length} SAF aviation &middot; ${smfDeals.length} SMF maritime</div></div>
        <div class="kpi"><div class="label">Aviation SAF Outlet</div><div class="val">${safDeals.length}</div><div class="sub">ReFuelEU, UK SAF, CORSIA &amp; UDB/PoS</div></div>
        <div class="kpi"><div class="label">Maritime Fuels Outlet</div><div class="val">${smfDeals.length}</div><div class="sub">FuelEU Maritime, EU ETS &amp; Bunkering</div></div>
        <div class="kpi"><div class="label">Digest-Only Boundary</div><div class="val">SHA-256</div><div class="sub">Public digests &middot; NDA Private Vault</div></div>
      </div>
    </div>
  </section>
  <main class="wrap">
    <div class="grid-2" style="margin-bottom:24px;">
      <div class="card outlet-card">
        <div>
          <div style="font-size:11.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#0F5C6E;margin-bottom:6px;">Outlet 01 &middot; Aviation SAF &amp; e-SAF</div>
          <h2 style="margin:0 0 10px;font-size:22px;">SAF.REPORT</h2>
          <p style="color:#334155;font-size:14.5px;margin:0 0 14px;">Dedicated aviation ledger tracking bankable SAF offtake deals, e-SAF FID decisions, HEFA/AtJ/PtL pathways, <strong>ReFuelEU Aviation (EU 2023/2405)</strong>, <strong>UK SAF Mandate</strong>, <strong>CORSIA</strong>, and <strong>UDB/PoS</strong> compliance signals.</p>
          <p style="font-size:13.5px;color:var(--muted);margin:0 0 18px;"><strong>${safDeals.length} verified records</strong> &middot; Esri dark world map, LIVE DESK ticker &amp; per-deal SEO dossiers</p>
        </div>
        <div>${renderAnchor("https://saf.report/", "Open saf.report &rarr;", 'class="btn" style="background:#0F5C6E;"')}</div>
      </div>
      <div class="card outlet-card smf">
        <div>
          <div style="font-size:11.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#0F5C6E;margin-bottom:6px;">Outlet 02 &middot; Sustainable Maritime Fuels</div>
          <h2 style="margin:0 0 10px;font-size:22px;">SMF Ledger</h2>
          <p style="color:#334155;font-size:14.5px;margin:0 0 14px;">Global maritime decarbonization ledger covering <strong>e-methanol</strong>, <strong>bio-methanol</strong>, <strong>green ammonia</strong>, <strong>HVO/Bio-Diesel</strong>, <strong>Bio-LNG</strong>, and hydrogen &mdash; tracking port bunkering readiness, <strong>FuelEU Maritime</strong>, and <strong>EU ETS</strong> signals.</p>
          <p style="font-size:13.5px;color:var(--muted);margin:0 0 18px;"><strong>${smfDeals.length} verified records</strong> &middot; Esri dark corridor map, LIVE DESK ticker &amp; hash-chained proofs</p>
        </div>
        <div>${renderAnchor("https://smfledger.com/", "Open smfledger.com &rarr;", 'class="btn" style="background:#0F5C6E;"')}</div>
      </div>
    </div>

    <div class="card" id="audit-brief">
      <div style="font-size:11.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--accent);margin-bottom:4px;">Institutional Due Diligence</div>
      <h2 style="margin:0 0 14px;font-size:21px;">Buyer &amp; Audit Brief (Aviation &amp; Maritime Fuels)</h2>
      <div class="faq-item">
        <h3>1. How does Clean Molecules separate delivering fuel volumes from press-release MoUs?</h3>
        <p>Every record on <code>saf.report</code> and <code>smfledger.com</code> is strictly tiered between <strong>Delivering / Financed (FID) / Under Construction</strong>, <strong>Permitted / FEED</strong>, and <strong>Announced MoU / Exploratory</strong>. Non-binding announcements never inflate verified physical supply figures.</p>
      </div>
      <div class="faq-item">
        <h3>2. Which regulatory regimes are tracked across both outlets?</h3>
        <p><strong>Aviation (<code>saf.report</code>):</strong> ReFuelEU Aviation (EU 2023/2405) + Union Database (UDB) / PoS, RED III (EU 2023/2413) &amp; RFNBO Delegated Acts (2023/1184 &amp; 2023/1185), UK SAF Mandate &amp; Revenue Certainty Mechanism, ICAO CORSIA (CEF), US IRA Section 45Z / 40B (GREET), Singapore Sustainable Air Hub (1% SAF levy 2026) &amp; Japan GX (10% SAF 2030). <strong>Maritime (<code>smfledger.com</code>):</strong> FuelEU Maritime (EU 2023/1805, 2% RFNBO sub-target), EU ETS Maritime (EU 2023/959 &amp; MRV 2015/757), AFIR (EU 2023/1804), IMO GHG Strategy &amp; Net-Zero Framework (GFI), IGF Code, and ISCC EU / RSB certification.</p>
      </div>
      <div class="faq-item">
        <h3>3. Why are public records digest-only and how are hashes verified?</h3>
        <p>Each feed publishes deterministic SHA-256 checksums over canonical JSON rows alongside factual metadata (parties, pathway, status, public primary source URL, UTC timestamp). No copyrighted third-party reports or paywalled text are reproduced.</p>
      </div>
      <div class="faq-item">
        <h3>4. What is public versus reserved for institutional &amp; M&amp;A licensing?</h3>
        <p>Public pages and feeds expose current verified snapshots and SHA-256 digests. Full multi-year historical time series, raw archived snapshots, and audit-ready bulk exports are reserved for institutional / M&amp;A licensing via <a href="mailto:info@cleanmolecules.org">info@cleanmolecules.org</a>.</p>
      </div>
    </div>

    <div class="card">
      <div style="font-size:11.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--accent);margin-bottom:4px;">Suite Architecture</div>
      <h2 style="margin:0 0 12px;font-size:20px;">Digest Boundaries &amp; Daily Automation</h2>
      <div class="grid-2">
        <div>
          <ul style="margin:0;padding-left:18px;font-size:14px;color:#334155;">
            <li><strong>Zero-tracking static delivery:</strong> Pre-rendered SEO pages served via Cloudflare Pages with explicit CSP headers.</li>
            <li><strong>Daily self-healing monitor:</strong> Automated freshness checks, retry queue handling (<code>cm_ops.retry_queue</code>), and alert escalation.</li>
            <li><strong>Unified inquiry intake:</strong> Segregated B2B/M&amp;A routing directly to <code>info@cleanmolecules.org</code> with XSS sanitization.</li>
          </ul>
        </div>
        <div>
          <pre style="margin:0;">Suite Hub : https://cleanmolecules.org/
Aviation  : https://saf.report/
Maritime  : https://smfledger.com/
Contact   : info@cleanmolecules.org</pre>
        </div>
      </div>
    </div>

    ${inquirySectionHtml()}
    ${legalDisclaimerHtml()}
  </main>
  ${inquiryScriptHtml()}`;

  return renderShell({ title: cfg.title, description: cfg.desc, canonicalPath: "/", jsonLd, bodyHtml });
}

function renderOutletHomePage(records) {
  const isSaf = SITE_MODE === "saf";
  const INITIAL_ROWS = 25;
  const regions = [...new Set(records.map((r) => r.region).filter(Boolean))].sort();
  const pathways = [...new Set(records.map((r) => r.pathway).filter(Boolean))].sort();
  const tiers = [...new Set(records.map((r) => r.tier).filter(Boolean))].sort();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    license: "https://creativecommons.org/licenses/by/4.0/",
    name: cfg.title,
    description: cfg.desc,
    url: `${cfg.domain}/`,
    dateModified: new Date().toISOString(),
    creator: { "@type": "Organization", name: "Clean Molecules Suite", url: "https://cleanmolecules.org", email: "info@cleanmolecules.org" },
  };

  const tickerButtons = records.slice(0, 36).map((r) => {
    const t = tierTone(r.tier);
    const dotCls = t === "danger" ? "danger" : (t === "warn" ? "warn" : (t === "info" ? "info" : ""));
    return `<button type="button" class="cm-desk-item" data-key="${escHtml(r.key)}" title="Jump to ${escHtml(r.title)} in ledger"><span class="ticker-dot ${dotCls}" aria-hidden="true"></span><strong>${escHtml(r.title)}</strong><span>(${escHtml(r.region)} &middot; ${escHtml(r.pathway)})</span><span class="cm-desk-sep">&middot;</span><span>${escHtml(r.tier)}</span><span class="cm-desk-sep">&middot;</span><span>#${escHtml(r.digestShort)}</span></button>`;
  }).join("");

  const mapPoints = records.map((r, idx) => {
    const [lat, lng] = coordsForRegion(r.region, r.hubs, idx);
    return {
      lat, lng,
      title: r.title,
      region: r.region,
      pathway: r.pathway,
      tier: r.tier,
      regime: r.regime,
      volume: r.volume,
      href: `/d/${r.slug}/`,
    };
  });

  const rowsHtml = records.map((r, idx) => {
    const extraCls = idx >= INITIAL_ROWS ? ' class="extra-row"' : "";
    return `<tr${extraCls} id="row-${escHtml(r.slug)}" data-key="${escHtml(r.key)}" data-region="${escHtml(r.region)}" data-pathway="${escHtml(r.pathway)}" data-tier="${escHtml(r.tier)}">
      <td><a href="/d/${escHtml(r.slug)}/" style="font-weight:600;">${escHtml(r.title)}</a><div class="mono" style="color:var(--muted);margin-top:2px;">${escHtml(r.key)} &middot; ${escHtml(r.date)}</div></td>
      <td><strong>${escHtml(r.region)}</strong><div style="font-size:12px;color:var(--muted);">${escHtml(r.pathway)}</div></td>
      <td>${badgePill(r.tier, tierTone(r.tier))}<div style="font-size:12px;color:var(--muted);margin-top:2px;">Vol: ${escHtml(r.volume)}</div></td>
      <td>${escHtml(r.regime)}<div style="font-size:11.5px;color:var(--muted);margin-top:2px;">${isSaf ? "UDB/PoS" : "GHG"}: ${escHtml(r.udbPos)}</div><div style="margin-top:3px;">${(r.regTags || []).map((t) => `<span class="tag">${escHtml(t)}</span>`).join("")}</div></td>
      <td class="mono" style="white-space:nowrap;">
        <a href="/d/${escHtml(r.slug)}/">Dossier &rarr;</a>
        <div style="color:var(--muted);margin-top:2px;">#${escHtml(r.digestShort)}</div>
      </td>
    </tr>`;
  }).join("\n");

  const extraHead = `<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" crossorigin=""/>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" crossorigin=""></script>`;

  const bodyHtml = `
  <section class="hero">
    <div class="wrap">
      <h1 data-i18n="hero_h1">${escHtml(cfg.tagline)}</h1>
      <p data-i18n="hero_p">${escHtml(cfg.desc)}</p>
      <div class="kpis">
        <div class="kpi"><div class="label" data-i18n="kpi_rec">Verified Records</div><div class="val">${records.length}</div><div class="sub">${isSaf ? "Approved aviation SAF deals" : "Verified maritime fuel records"}</div></div>
        <div class="kpi"><div class="label" data-i18n="kpi_reg">${isSaf ? "Regions Covered" : "Corridors Covered"}</div><div class="val">${regions.length}</div><div class="sub">Global project &amp; hub footprint</div></div>
        <div class="kpi"><div class="label" data-i18n="kpi_pw">Fuel Pathways</div><div class="val">${pathways.length}</div><div class="sub">${isSaf ? "HEFA, AtJ, e-SAF &amp; PtL" : "Methanol, Ammonia, HVO, Bio-LNG"}</div></div>
        <div class="kpi"><div class="label" data-i18n="kpi_focus">Regulatory Focus</div><div class="val">${isSaf ? "ReFuelEU" : "FuelEU"}</div><div class="sub">${isSaf ? "UK SAF &middot; CORSIA &middot; UDB/PoS" : "EU ETS &middot; Bunkering Readiness"}</div></div>
      </div>
    </div>
  </section>
  <main class="wrap">
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
        <h2 style="margin:0;font-size:19px;">Global ${isSaf ? "Aviation SAF &amp; e-SAF" : "Maritime Fuels &amp; Bunkering"} Footprint (${records.length} Records)</h2>
        <div style="font-size:12.5px;color:#334155;font-weight:500;"><span style="color:#10B981;">&#9679;</span> Delivering / FID &nbsp; <span style="color:#38BDF8;">&#9679;</span> Permitted / FEED &nbsp; <span style="color:#F59E0B;">&#9679;</span> Announced / MoU &nbsp; <span style="color:#EF4444;">&#9679;</span> Delayed / Cancelled</div>
      </div>
      <div class="map-shell">
        <div id="cm-map" role="region" aria-label="Interactive global clean fuels map"></div>
        <div class="cm-desk-ticker" role="region" aria-label="Live Desk Ticker">
          <span class="cm-desk-badge"><span class="cm-desk-dot" aria-hidden="true"></span><span>LIVE DESK</span></span>
          <div class="cm-desk-viewport">
            <div class="cm-desk-track" id="cmDeskTrack">
              <div class="cm-desk-group">${tickerButtons}</div>
              <div class="cm-desk-group" aria-hidden="true">${tickerButtons}</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="card" id="ledger">
      <div style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
        <h2 style="margin:0;font-size:20px;">${isSaf ? "Bankable SAF" : "Sustainable Maritime Fuels"} Ledger (<span id="shownCount">${Math.min(INITIAL_ROWS, records.length)}</span> of ${records.length} shown)</h2>
        <div style="font-size:13px;color:var(--muted);">Updated UTC: <span class="mono">${escHtml(new Date().toISOString().slice(0, 19))}Z</span> &middot; <a href="/feed.xml">RSS Feed</a></div>
      </div>
      <div class="controls">
        <input id="q" type="search" placeholder="Filter by buyer, producer, pathway, or key..."/>
        <select id="rg"><option value="">All ${isSaf ? "Regions" : "Corridors"} (${regions.length})</option>${regions.map((x) => `<option value="${escHtml(x)}">${escHtml(x)}</option>`).join("")}</select>
        <select id="pw"><option value="">All Pathways (${pathways.length})</option>${pathways.map((x) => `<option value="${escHtml(x)}">${escHtml(x)}</option>`).join("")}</select>
        <select id="tr"><option value="">All Status Tiers (${tiers.length})</option>${tiers.map((x) => `<option value="${escHtml(x)}">${escHtml(x)}</option>`).join("")}</select>
      </div>
      <div class="table-wrap">
        <table id="ledgerTable">
          <thead>
            <tr>
              <th>Project / Parties</th>
              <th>${isSaf ? "Region &amp; Pathway" : "Corridor &amp; Pathway"}</th>
              <th>Status &amp; Volume</th>
              <th>${isSaf ? "Regime &amp; UDB/PoS" : "Bunkering &amp; GHG"}</th>
              <th>Evidence Digest</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
      </div>
      ${records.length > INITIAL_ROWS ? `<div style="text-align:center;margin-top:16px;"><button id="toggleAllBtn" type="button" class="btn btn-outline">Show all ${records.length} deals</button></div>` : ""}
    </div>

    <div class="card">
      <h2 style="margin-top:0;font-size:18px;" data-i18n="ma_scope_h2">M&amp;A Data Scope &amp; Digest-Only Verification</h2>
      <p style="color:var(--muted);font-size:14px;margin:0;">Public feeds enforce <code>public_scope: latest_attestation_only</code>, serving current verified deal metadata and deterministic SHA-256 digests only. Multi-year historical time series and NDA-only verification archives remain confidential via <a href="mailto:info@cleanmolecules.org">info@cleanmolecules.org</a>.</p>
    </div>

    ${inquirySectionHtml()}
    ${legalDisclaimerHtml()}
  </main>
  ${inquiryScriptHtml()}
  <script>
    window.__CM_POINTS__ = ${JSON.stringify(mapPoints).replaceAll("</", "<\\/")};
    (function(){
      var INITIAL = ${INITIAL_ROWS};
      var expanded = false;
      var q = document.getElementById('q'), rg = document.getElementById('rg'), pw = document.getElementById('pw'), trSel = document.getElementById('tr');
      var btn = document.getElementById('toggleAllBtn'), cnt = document.getElementById('shownCount');
      var rows = Array.from(document.querySelectorAll('#ledgerTable tbody tr'));
      function esc(s){
        return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
      }
      function apply(){
        var qv = (q.value || '').toLowerCase(), rgv = rg.value, pwv = pw.value, trv = trSel.value;
        var filtering = Boolean(qv || rgv || pwv || trv);
        var shown = 0;
        rows.forEach(function(tr, idx){
          var match = (!rgv || tr.dataset.region === rgv) && (!pwv || tr.dataset.pathway === pwv) && (!trv || tr.dataset.tier === trv) && (!qv || tr.textContent.toLowerCase().includes(qv));
          var show = match && (filtering || expanded || idx < INITIAL);
          tr.style.display = show ? 'table-row' : 'none';
          if (show) shown++;
        });
        if (cnt) cnt.textContent = String(shown);
        if (btn) {
          btn.style.display = filtering ? 'none' : 'inline-block';
          var dLang = window.__safLangDict;
          if (dLang) {
            btn.textContent = (expanded ? dLang.btn_top25 : dLang.btn_all).replace('{n}', '${records.length}');
          } else {
            btn.textContent = expanded ? 'Show top 25' : 'Show all ${records.length} deals';
          }
        }
      }
      if (btn) btn.addEventListener('click', function(){ expanded = !expanded; apply(); });
      q.addEventListener('input', apply); rg.addEventListener('change', apply); pw.addEventListener('change', apply); trSel.addEventListener('change', apply);
      apply();

      var track = document.getElementById('cmDeskTrack');
      var highlightTimer = null;
      function updateTickerSpeed(){
        if (!track) return;
        var firstGroup = track.querySelector('.cm-desk-group');
        var w = firstGroup ? firstGroup.getBoundingClientRect().width : 0;
        var dur = Math.max(80, Math.min(140, Math.round((w || 3600) / 40)));
        track.style.setProperty('--cm-ticker-dur', dur + 's');
      }
      updateTickerSpeed();
      window.addEventListener('resize', updateTickerSpeed);
      if (track) {
        track.addEventListener('click', function(ev){
          var item = ev.target.closest('.cm-desk-item');
          if (!item) return;
          var key = item.getAttribute('data-key');
          var idx = rows.findIndex(function(tr){ return tr.dataset.key === key; });
          if (idx < 0) return;
          var targetRow = rows[idx];
          if (q.value || rg.value || pw.value || trSel.value) {
            q.value = ''; rg.value = ''; pw.value = ''; trSel.value = '';
          }
          if (idx >= INITIAL) expanded = true;
          apply();
          targetRow.scrollIntoView({ behavior: 'smooth', block: 'center' });
          rows.forEach(function(tr){ tr.classList.remove('row-highlight'); });
          targetRow.classList.add('row-highlight');
          if (highlightTimer) clearTimeout(highlightTimer);
          highlightTimer = setTimeout(function(){ targetRow.classList.remove('row-highlight'); }, 4000);
        });
      }

      if (window.L && document.getElementById('cm-map')) {
        var map = L.map('cm-map', { scrollWheelZoom: false }).setView([28, 10], 2);
        var primaryTiles = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
          maxZoom: 16,
          attribution: 'Tiles &copy; <a href="https://www.esri.com/" target="_blank" rel="noopener noreferrer">Esri</a> &mdash; Esri, DeLorme, NAVTEQ'
        }).addTo(map);
        var refLabels = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}', {
          maxZoom: 16,
          opacity: 0.72,
          zIndex: 2
        }).addTo(map);
        var tileErrors = 0;
        var fallbackApplied = false;
        primaryTiles.on('tileerror', function(){
          tileErrors++;
          if (!fallbackApplied && tileErrors >= 2) {
            fallbackApplied = true;
            map.removeLayer(primaryTiles);
            map.removeLayer(refLabels);
            L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
              maxZoom: 19,
              className: 'cm-osm-dark',
              attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'
            }).addTo(map);
          }
        });
        (window.__CM_POINTS__ || []).forEach(function(p){
          var fill = '#94A3B8', stroke = '#F1F5F9';
          var tl = String(p.tier || '').toUpperCase();
          if (tl.includes('CANCEL') || tl.includes('DELAY')) { fill = '#EF4444'; stroke = '#FEE2E2'; }
          else if (tl.includes('DELIVER') || tl.includes('FID') || tl.includes('FINANC') || tl.includes('CONSTRUCTION')) { fill = '#10B981'; stroke = '#D1FAE5'; }
          else if (tl.includes('PERMIT') || tl.includes('FEED')) { fill = '#38BDF8'; stroke = '#E0F2FE'; }
          else if (tl.includes('MOU') || tl.includes('EXPLOR')) { fill = '#F59E0B'; stroke = '#FEF3C7'; }
          L.circleMarker([p.lat, p.lng], { radius: 6, color: stroke, weight: 1.5, fillColor: fill, fillOpacity: 0.92 })
            .addTo(map)
            .bindPopup(
              '<strong>' + esc(p.title) + '</strong><br/>' +
              esc(p.region) + ' &middot; ' + esc(p.pathway) + '<br/>' +
              'Tier: ' + esc(p.tier) + '<br/>' +
              'Volume: ' + esc(p.volume) + '<br/>' +
              '<a href="' + esc(p.href) + '">Open Deal Dossier &rarr;</a>'
            );
        });
      }
    })();
  </script>${SITE_MODE === "saf" ? `
  <script>
    (function(){
      var I18N = {
        en: {
          title: "SAF.REPORT | Bankable Aviation SAF, e-SAF FID & ReFuelEU Ledger",
          hero_h1: "The Bankable SAF Index — e-SAF FID, Offtake, UDB & ReFuelEU Aviation Ledger",
          hero_p: "Independent public ledger tracking verified aviation SAF offtake deals, e-SAF FID milestones, HEFA/AtJ/PtL pathways, ReFuelEU Aviation (EU 2023/2405), UK SAF Mandate, CORSIA, and UDB/PoS signals.",
          kpi_rec: "Verified Records",
          kpi_reg: "Regions Covered",
          kpi_pw: "Fuel Pathways",
          kpi_focus: "Regulatory Focus",
          ma_scope_h2: "M&A Data Scope & Digest-Only Verification",
          legal_h2: "Legal Notice, Methodological Scope & GDPR Zero-Tracking Declaration",
          btn_all: "Show all {n} deals",
          btn_top25: "Show top 25"
        },
        es: {
          title: "SAF.REPORT | Índice SAF Bancable — e-SAF FID, Offtake y ReFuelEU Aviation",
          hero_h1: "Índice Bancable de SAF — e-SAF FID, Offtake, UDB y ReFuelEU Aviation",
          hero_p: "Registro público independiente de acuerdos verificados de SAF, decisiones FID de e-SAF, rutas HEFA/AtJ/PtL, ReFuelEU Aviation (UE 2023/2405), UK SAF Mandate, CORSIA y señales UDB/PoS.",
          kpi_rec: "Registros Verificados",
          kpi_reg: "Regiones Cubiertas",
          kpi_pw: "Rutas Tecnológicas",
          kpi_focus: "Foco Regulatorio",
          ma_scope_h2: "Alcance de Datos M&A y Verificación Solo-Digest",
          legal_h2: "Aviso Legal, Alcance Metodológico y Privacidad Zero-Tracking RGPD",
          btn_all: "Mostrar los {n} acuerdos",
          btn_top25: "Mostrar top 25"
        },
        pt: {
          title: "SAF.REPORT | Índice SAF Bancável — e-SAF FID, Offtake e ReFuelEU Aviation",
          hero_h1: "Índice Bancável de SAF — e-SAF FID, Offtake, UDB e ReFuelEU Aviation",
          hero_p: "Registo público independente de acordos verificados de SAF, marcos FID de e-SAF, rotas HEFA/AtJ/PtL, ReFuelEU Aviation (UE 2023/2405), UK SAF Mandate, CORSIA e sinais UDB/PoS.",
          kpi_rec: "Registos Verificados",
          kpi_reg: "Regiões Cobertas",
          kpi_pw: "Rotas de Combustível",
          kpi_focus: "Foco Regulatório",
          ma_scope_h2: "Escopo de Dados M&A e Verificação Apenas-Digest",
          legal_h2: "Aviso Legal, Escopo Metodológico e Privacidade Zero-Tracking RGPD",
          btn_all: "Mostrar os {n} acordos",
          btn_top25: "Mostrar top 25"
        }
      };
      var TOTAL = ${records.length};
      function applyLang(code, pushUrl){
        var lang = (code === 'es' || code === 'pt') ? code : 'en';
        var dict = I18N[lang];
        document.documentElement.lang = lang;
        document.title = dict.title;
        document.querySelectorAll('[data-i18n]').forEach(function(el){
          var k = el.getAttribute('data-i18n');
          if (dict[k]) el.textContent = dict[k];
        });
        window.__safLangDict = dict;
        var btn = document.getElementById('toggleAllBtn');
        if (btn) {
          var isExp = btn.textContent.toLowerCase().includes('25');
          btn.textContent = (isExp ? dict.btn_top25 : dict.btn_all).replace('{n}', String(TOTAL));
        }
        document.querySelectorAll('.lang-btn').forEach(function(b){
          var act = b.getAttribute('data-lang') === lang;
          b.classList.toggle('active', act);
          b.setAttribute('aria-pressed', act ? 'true' : 'false');
        });
        if (pushUrl) {
          var u = new URL(location.href);
          u.searchParams.set('lang', lang);
          history.replaceState({}, '', u.pathname + u.search + u.hash);
        }
      }
      var ql = (new URLSearchParams(location.search).get('lang') || 'en').toLowerCase();
      applyLang(ql, false);
      document.querySelectorAll('.lang-btn').forEach(function(b){
        b.addEventListener('click', function(){ applyLang(b.getAttribute('data-lang'), true); });
      });
    })();
  </script>` : ""}`;

  return renderShell({ title: cfg.title, description: cfg.desc, canonicalPath: "/", jsonLd, extraHead, bodyHtml });
}

function buildFaviconSvg() {
  const label = cfg.faviconLabel || "CM";
  const fontSize = label.length <= 2 ? 28 : 21.5;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="${escXml(cfg.brand)}">`,
    `  <rect width="64" height="64" rx="14" fill="#0F5C6E"/>`,
    `  <rect x="2" y="2" width="60" height="60" rx="12" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="1.5"/>`,
    `  <text x="32" y="33" text-anchor="middle" dominant-baseline="central" font-family="Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif" font-weight="800" font-size="${fontSize}" letter-spacing="-0.5" fill="#FFFFFF">${escXml(label)}</text>`,
    `</svg>`,
    ``,
  ].join("\n");
}

function buildLlmsTxt(safDeals, smfDeals, full = false) {
  const active = SITE_MODE === "saf" ? safDeals : (SITE_MODE === "smf" ? smfDeals : [...safDeals, ...smfDeals]);
  const lines = [
    `# ${cfg.brand} (${cfg.domain})`,
    ``,
    `> ${cfg.desc}`,
    ``,
    `## Suite & Contact`,
    `- Hub: https://cleanmolecules.org/`,
    `- Aviation SAF Outlet: https://saf.report/`,
    `- Maritime Fuels Outlet: https://smfledger.com/`,
    `- Contact: info@cleanmolecules.org`,
    `- Coverage: ${safDeals.length} SAF records + ${smfDeals.length} SMF records`,
    ``,
  ];
  const slice = full ? active : active.slice(0, 15);
  lines.push(`## Records (${slice.length} of ${active.length})`);
  for (const r of slice) {
    lines.push(`- **${r.title}** | key=\`${r.key}\` | region=\`${r.region}\` | pathway=\`${r.pathway}\` | tier=\`${r.tier}\` | volume=\`${r.volume}\` | sha256=\`${r.digestShort}\``);
  }
  return lines.join("\n") + "\n";
}

function buildOpenApi() {
  return {
    openapi: "3.1.0",
    info: {
      title: `${cfg.brand} Public API`,
      version: "1.0.0",
      description: cfg.desc,
      contact: { email: "info@cleanmolecules.org" },
    },
    servers: [{ url: API_BASE }],
    paths: {
      "/api/v1/saf-deals.json": { get: { summary: "Approved aviation SAF deals", responses: { "200": { description: "JSON feed" } } } },
      "/api/v1/smf-deals.json": { get: { summary: "Verified sustainable maritime fuel deals", responses: { "200": { description: "JSON feed" } } } },
      "/api/v1/feedback": { post: { summary: "Submit B2B/M&A inquiry or public source suggestion", responses: { "200": { description: "Accepted" } } } },
    },
  };
}

function buildRss(records) {
  const items = records.slice(0, 50).map((r) => {
    const pubDate = r.date ? new Date(`${r.date}T00:00:00Z`).toUTCString() : new Date().toUTCString();
    const link = SITE_MODE === "hub" ? cfg.domain : `${cfg.domain}/d/${r.slug}/`;
    return `    <item>
      <title>${escXml(`${r.title} — ${r.region} (${r.pathway} · ${r.tier})`)}</title>
      <link>${escXml(link)}</link>
      <guid isPermaLink="false">${escXml(`${r.key}-${r.digestShort}`)}</guid>
      <pubDate>${escXml(pubDate)}</pubDate>
      <description>${escXml(`Region: ${r.region} | Pathway: ${r.pathway} | Tier: ${r.tier} | Volume: ${r.volume} | SHA-256: ${r.digestShort}`)}</description>
    </item>`;
  }).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n  <channel>\n    <title>${escXml(cfg.title)}</title>\n    <link>${escXml(cfg.domain)}/</link>\n    <description>${escXml(cfg.desc)}</description>\n    <language>en-us</language>\n    <lastBuildDate>${escXml(new Date().toUTCString())}</lastBuildDate>\n    <atom:link href="${escXml(cfg.domain)}/feed.xml" rel="self" type="application/rss+xml"/>\n${items}\n  </channel>\n</rss>\n`;
}

function buildSitemap(urls) {
  const today = new Date().toISOString().slice(0, 10);
  const entries = urls.map((u) => `  <url><loc>${escXml(u.loc)}</loc><lastmod>${today}</lastmod><priority>${u.priority}</priority></url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
}

async function fetchJson(url) {
  const res = await fetch(url, { headers: { Accept: "application/json", "User-Agent": "cleanmolecules-pages-builder/1.0" } });
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  return res.json();
}

async function main() {
  const [safDealsJson, safReportJson, smfJson] = await Promise.all([
    fetchJson(`${BUILD_ORIGIN}/api/v1/saf-deals.json`),
    fetchJson(`${BUILD_ORIGIN}/api/v1/saf-report-deals.json`),
    fetchJson(`${BUILD_ORIGIN}/api/v1/smf-deals.json`),
  ]);

  const safDeals = normalizeSafDeals(safDealsJson, safReportJson);
  const smfDeals = normalizeSmfDeals(smfJson);

  fs.rmSync(DIST_DIR, { recursive: true, force: true });
  fs.mkdirSync(DIST_DIR, { recursive: true });

  const sitemapUrls = [{ loc: `${cfg.domain}/`, priority: "1.0" }];
  if (SITE_MODE === "hub") {
    fs.writeFileSync(path.join(DIST_DIR, "index.html"), renderHubHomePage(safDeals, smfDeals), "utf8");
  } else {
    const active = SITE_MODE === "saf" ? safDeals : smfDeals;
    fs.writeFileSync(path.join(DIST_DIR, "index.html"), renderOutletHomePage(active), "utf8");
    for (const r of active) {
      const outDir = path.join(DIST_DIR, "d", r.slug);
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(path.join(outDir, "index.html"), renderDetailPage(r), "utf8");
      sitemapUrls.push({ loc: `${cfg.domain}/d/${r.slug}/`, priority: "0.8" });
    }
  }

  fs.writeFileSync(path.join(DIST_DIR, "favicon.svg"), buildFaviconSvg(), "utf8");
  fs.writeFileSync(path.join(DIST_DIR, "llms.txt"), buildLlmsTxt(safDeals, smfDeals, false), "utf8");
  fs.writeFileSync(path.join(DIST_DIR, "llms-full.txt"), buildLlmsTxt(safDeals, smfDeals, true), "utf8");
  fs.writeFileSync(path.join(DIST_DIR, "openapi.json"), JSON.stringify(buildOpenApi(), null, 2) + "\n", "utf8");
  fs.writeFileSync(path.join(DIST_DIR, "feed.xml"), buildRss(SITE_MODE === "smf" ? smfDeals : safDeals), "utf8");
  fs.writeFileSync(path.join(DIST_DIR, "sitemap.xml"), buildSitemap(sitemapUrls), "utf8");
  fs.writeFileSync(path.join(DIST_DIR, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${cfg.domain}/sitemap.xml\n`, "utf8");
  fs.writeFileSync(
    path.join(DIST_DIR, "_headers"),
    [
      "/*",
      "  X-Content-Type-Options: nosniff",
      "  Referrer-Policy: strict-origin-when-cross-origin",
      "  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' https://unpkg.com https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://unpkg.com; img-src 'self' data: https://server.arcgisonline.com https://tile.openstreetmap.org https://*.tile.openstreetmap.org https://cleanmolecules.org https://saf.report https://smfledger.com; connect-src 'self' https://cleanmolecules.org https://saf.report https://smfledger.com; font-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'",
      "",
    ].join("\n"),
    "utf8"
  );
  console.log(`Built ${cfg.brand} (${SITE_MODE}): saf=${safDeals.length}, smf=${smfDeals.length}, sitemap=${sitemapUrls.length} -> ${DIST_DIR}`);
}

main().catch((err) => { console.error(err); process.exit(1); });
