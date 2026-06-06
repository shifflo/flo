// ---------------------------------------------------------------------------
// Simulated personalization engine.
//
// This is intentionally transparent and rule-based so it can be swapped for a
// real model later. The public surface is:
//
//   buildTasteProfile(actions)  -> derives weighted preferences from behavior
//   scoreProduct(product, profile, prefs) -> { score, reasons }
//   rankResults(products, query, profile, prefs) -> sorted result cards
//
// `actions` is an array of { product_id, action, product } rows from Supabase.
// `prefs`  is the onboarding row: { budget_band, avoid_brands[], body_notes }.
// ---------------------------------------------------------------------------

export const BUDGET_BANDS = {
  under50: { label: "Under $50", min: 0, max: 50 },
  "50to100": { label: "$50–$100", min: 50, max: 100 },
  "100to250": { label: "$100–$250", min: 100, max: 250 },
  "250plus": { label: "$250+", min: 250, max: Infinity },
};

// Weight each behavior contributes to taste signal.
const ACTION_WEIGHT = { like: 1, save: 2, dislike: -2, skip: -0.25 };

function bump(map, key, w) {
  if (!key) return;
  map[key] = (map[key] || 0) + w;
}

// Turn raw behavior into weighted tag / brand / color / fit affinities.
export function buildTasteProfile(actions = []) {
  const style = {};
  const fit = {};
  const color = {};
  const brand = {};
  let priceSum = 0;
  let priceN = 0;

  for (const a of actions) {
    const w = ACTION_WEIGHT[a.action] ?? 0;
    const p = a.product;
    if (!p || w === 0) continue;

    (p.styleTags || []).forEach((t) => bump(style, t, w));
    (p.fitTags || []).forEach((t) => bump(fit, t, w));
    bump(color, p.color, w);
    bump(brand, p.brand, w);

    if (w > 0) {
      priceSum += p.price * w;
      priceN += w;
    }
  }

  return {
    style,
    fit,
    color,
    brand,
    favPrice: priceN > 0 ? priceSum / priceN : null,
    sampleSize: actions.length,
  };
}

function dot(map, tags) {
  if (!tags) return 0;
  return tags.reduce((s, t) => s + (map[t] || 0), 0);
}

function topKeys(map, n = 2) {
  return Object.entries(map)
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([k]) => k);
}

// Score a single product and explain why.
// `queryBonus` (from queryRelevance) lets exact query matches rank above
// loosely-related items even when taste signal is similar.
export function scoreProduct(product, profile, prefs = {}, queryBonus = 0) {
  const reasons = [];
  let raw = 0;

  // --- Style affinity (the dominant signal) ---
  const styleScore = dot(profile.style, product.styleTags);
  raw += styleScore * 6;
  if (styleScore > 0) {
    const liked = product.styleTags.filter((t) => (profile.style[t] || 0) > 0);
    if (liked.length)
      reasons.push(`Matches your ${liked.slice(0, 2).join(" + ")} streak`);
  }

  // --- Fit affinity (tie to body notes when possible) ---
  const fitScore = dot(profile.fit, product.fitTags);
  raw += fitScore * 4;
  if (fitScore > 0) {
    const f = product.fitTags.filter((t) => (profile.fit[t] || 0) > 0);
    if (f.length) reasons.push(`${f[0]} fit, like pieces you saved`);
  }

  // --- Color affinity ---
  const colorScore = profile.color[product.color] || 0;
  raw += colorScore * 2;
  if (colorScore > 1) reasons.push(`You gravitate toward ${product.color}`);

  // --- Brand affinity ---
  const brandScore = profile.brand[product.brand] || 0;
  raw += brandScore * 2;
  if (brandScore > 1) reasons.push(`More from ${product.brand}, a brand you like`);

  // --- Budget fit ---
  const band = BUDGET_BANDS[prefs.budget_band];
  if (band) {
    if (product.price >= band.min && product.price <= band.max) {
      raw += 8;
      reasons.push(`In your ${band.label} budget`);
    } else {
      raw -= 10; // out of budget is a strong negative
    }
  }

  // --- Price proximity to demonstrated taste ---
  if (profile.favPrice != null) {
    const diff = Math.abs(product.price - profile.favPrice);
    raw += Math.max(0, 6 - diff / 25);
  }

  // --- Body-notes nudge (lightweight keyword mapping) ---
  const notes = (prefs.body_notes || "").toLowerCase();
  const fitset = new Set(product.fitTags || []);
  const bodyHints = [
    [["bust", "chest", "busty"], ["supportive-bust", "wrap", "forgiving-bust"], "flatters a fuller bust"],
    [["petite", "short"], ["cropped", "mini", "fitted", "high-waist"], "works for petite frames"],
    [["tall", "long torso"], ["maxi", "longline", "high-waist"], "good length for tall frames"],
    [["curvy"], ["wrap", "bias-cut", "a-line", "high-waist"], "flattering for curves"],
  ];
  for (const [keys, fits, why] of bodyHints) {
    if (keys.some((k) => notes.includes(k)) && fits.some((f) => fitset.has(f))) {
      raw += 5;
      reasons.push(why);
      break;
    }
  }

  // Cold start: no behavior yet — keep things neutral-positive.
  if (profile.sampleSize === 0) raw += 14;

  // Query relevance (exact color/category/keyword matches).
  raw += queryBonus;

  // Map to a 0–99 band with real spread so ranking is legible.
  // Base 50, then add the accumulated signal at a gentle slope.
  const score = Math.round(Math.max(8, Math.min(99, 50 + raw * 0.9)));

  if (reasons.length === 0) reasons.push("A fresh pick to refine your taste");

  return { score, reasons: reasons.slice(0, 2) };
}

// Known vocabulary so we can tell "what kind of thing" vs "descriptor".
const CATEGORY_WORDS = {
  skirt: "Skirts",
  skirts: "Skirts",
  dress: "Dresses",
  dresses: "Dresses",
  gown: "Dresses",
  top: "Tops",
  tops: "Tops",
  blouse: "Tops",
  shirt: "Tops",
  tee: "Tops",
  cami: "Tops",
  tank: "Tops",
  pant: "Bottoms",
  pants: "Bottoms",
  trouser: "Bottoms",
  trousers: "Bottoms",
  short: "Bottoms",
  shorts: "Bottoms",
  bottoms: "Bottoms",
  coat: "Outerwear",
  jacket: "Outerwear",
  trench: "Outerwear",
  outerwear: "Outerwear",
  sweater: "Knitwear",
  knit: "Knitwear",
  cardigan: "Knitwear",
  hoodie: "Knitwear",
  vest: "Knitwear",
  jean: "Denim",
  jeans: "Denim",
  denim: "Denim",
  blazer: "Suiting",
  suit: "Suiting",
  jumpsuit: "Suiting",
  shoe: "Shoes",
  shoes: "Shoes",
  boot: "Shoes",
  boots: "Shoes",
  heel: "Shoes",
  heels: "Shoes",
  flat: "Shoes",
  flats: "Shoes",
};

const COLOR_WORDS = new Set([
  "black", "white", "ivory", "cream", "camel", "charcoal", "stone", "blush",
  "rose", "sage", "champagne", "butter", "indigo", "rust", "green", "navy",
  "khaki", "oatmeal", "chocolate", "grey", "gray", "sand", "taupe", "blue",
  "nude", "burgundy", "ink", "tan", "beige", "neutral",
]);

// Text relevance for the search query (mock retrieval layer).
// Returns null if the product should be excluded, otherwise a relevance
// bonus (0+) that feeds into the final score so closer matches rank higher.
function queryRelevance(product, query) {
  if (!query) return 0;
  const tokens = query.toLowerCase().trim().split(/\s+/).filter(Boolean);

  const wantedCats = new Set();
  const wantedColors = new Set();
  const freeTokens = [];
  for (const t of tokens) {
    if (CATEGORY_WORDS[t]) wantedCats.add(CATEGORY_WORDS[t]);
    else if (COLOR_WORDS.has(t)) wantedColors.add(t === "gray" ? "grey" : t);
    else freeTokens.push(t);
  }

  // Hard filter: if the query names a category, the product must be in it.
  if (wantedCats.size && !wantedCats.has(product.category)) return null;

  let bonus = 0;

  // Color: requested color is a strong preference. Exact match = big bonus;
  // mismatch when a color was explicitly requested = exclude.
  if (wantedColors.size) {
    if (wantedColors.has(product.color)) bonus += 22;
    else return null;
  }

  // Free-text tokens match name / style / fit / brand.
  const hay = [
    product.name,
    product.brand,
    ...(product.styleTags || []),
    ...(product.fitTags || []),
  ]
    .join(" ")
    .toLowerCase();
  for (const t of freeTokens) {
    if (hay.includes(t)) bonus += 6;
  }
  // If there were only free tokens (no cat/color) and none hit, drop it.
  if (!wantedCats.size && !wantedColors.size && freeTokens.length) {
    const anyHit = freeTokens.some((t) => hay.includes(t));
    if (!anyHit) return null;
  }

  return bonus;
}

// Full ranked search.
export function rankResults(products, query, profile, prefs = {}) {
  const avoid = (prefs.avoid_brands || []).map((b) => b.toLowerCase().trim());

  const out = [];
  for (const p of products) {
    if (avoid.includes((p.brand || "").toLowerCase())) continue;
    const rel = queryRelevance(p, query);
    if (rel === null) continue; // excluded by category/color filter
    const { score, reasons } = scoreProduct(p, profile, prefs, rel);
    out.push({ ...p, matchScore: score, why: reasons });
  }
  return out.sort((a, b) => b.matchScore - a.matchScore);
}

// For the search page "personalized for you" default feed (no query).
export function personalizedFeed(products, profile, prefs, seenIds = new Set()) {
  return rankResults(products, "", profile, prefs)
    .filter((p) => !seenIds.has(p.id))
    .slice(0, 12);
}
