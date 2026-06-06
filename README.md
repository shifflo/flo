# Taste — Personalized Fashion Search (MVP)

**Find clothes you'll actually like.** Train your taste in minutes and get
recommendations ranked for you — Google Search with a taste algorithm.

This is a working early product, not a landing page. It has real auth, a real
database, protected routes, taste training, and a search page whose results are
genuinely re-ranked from your behavior. The product catalog and ranking model
are mocked/simulated so the whole thing runs with zero external data, and the
code is structured so the mock layer can be swapped for a real engine.

---

## Stack

- **Next.js 14** (App Router) + **React 18**
- **Tailwind CSS** for styling (luxury-neutral palette, Fraunces + Jost type)
- **Supabase** — Auth (email/password) + Postgres with Row Level Security
- `@supabase/ssr` for cookie-based sessions across Server/Client Components

---

## Folder structure

```
taste/
├── app/
│   ├── layout.js                # fonts + root layout
│   ├── globals.css              # Tailwind + grain texture + range styles
│   ├── page.js                  # landing page (redirects to /search if logged in)
│   ├── login/page.js            # signup + login (Supabase Auth)
│   ├── auth/callback/route.js   # email-confirmation / magic-link handler
│   ├── onboarding/page.js       # budget, brands to avoid, fit notes
│   ├── train/page.js            # taste training deck (like/dislike/save/skip)
│   ├── search/page.js           # personalized search + feed
│   ├── saved/page.js            # saved items
│   └── profile/page.js          # view/edit prefs + taste summary
├── components/
│   ├── NavBar.js                # top nav + sign out
│   ├── ProductImage.js          # elegant generated image placeholder
│   ├── ActionButtons.js         # like/dislike/save/skip circle buttons
│   └── ResultCard.js            # search/saved result card
├── lib/
│   ├── supabase-browser.js      # browser Supabase client
│   ├── supabase-server.js       # server Supabase client (cookies)
│   ├── products.js              # ~50 mock products (AUTO-GENERATED, replaceable)
│   └── recommend.js             # simulated ranking engine (replaceable)
├── middleware.js                # session refresh + protected-route guard
├── supabase/
│   └── schema.sql               # tables + RLS policies + signup trigger
├── .env.local.example
├── tailwind.config.js
├── next.config.js
└── package.json
```

---

## 1. Supabase setup

1. Create a free project at <https://supabase.com> → **New project**. Pick a
   region and a database password.
2. Open **SQL Editor → New query**, paste the entire contents of
   [`supabase/schema.sql`](./supabase/schema.sql), and click **Run**. This creates:
   - `profiles` (budget, avoided brands, fit notes) — RLS: each user sees only their row
   - `interactions` (every like/dislike/save/skip) — RLS: each user sees only their rows
   - a trigger that auto-creates a `profiles` row on signup
3. **Auth settings** (**Authentication → Providers → Email**):
   - Email is enabled by default.
   - For the fastest local demo, turn **"Confirm email" OFF** so signup logs you
     straight in. (Leave it on for production; the app already handles the
     confirmation redirect via `/auth/callback`.)
4. **Redirect URLs** (**Authentication → URL Configuration**): add
   `http://localhost:3000/auth/callback` and, after deploying, your production
   equivalent `https://your-domain/auth/callback`.

---

## 2. Environment variables

Copy the example file and fill in your project values (from **Settings → API**):

```bash
cp .env.local.example .env.local
```

```bash
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
```

**Security notes**

- Only the **anon public** key goes in the frontend. It is safe to expose
  *because* RLS restricts every read/write to `auth.uid()`.
- **Never** put the `service_role` key in this app or any client bundle.
- `.env.local` is gitignored.

---

## 3. Run locally

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. Flow: **Get started → sign up → onboarding →
train your taste (rate ~12 pieces) → search**.

---

## 4. Deploy (Vercel)

1. Push this folder to a Git repo.
2. Import it at <https://vercel.com/new>.
3. Add the two env vars (`NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`) in **Project → Settings → Environment Variables**.
4. Deploy. Then add `https://your-domain/auth/callback` to Supabase
   **Authentication → URL Configuration → Redirect URLs**.

Any Node host (Netlify, Render, Fly, a container) works too — it's a standard
Next.js app.

---

## How the simulated personalization works

All of it lives in [`lib/recommend.js`](./lib/recommend.js), deliberately
transparent and rule-based so it's easy to reason about and easy to replace:

- **`buildTasteProfile(actions)`** turns behavior into weighted affinities for
  style tags, fit tags, colors, and brands. Weights: save `+2`, like `+1`,
  skip `−0.25`, dislike `−2`.
- **`queryRelevance(product, query)`** is the mock *retrieval* layer. It parses
  the query into category words ("skirt" → `Skirts`), color words ("black"),
  and free text, then hard-filters by category/color and scores keyword hits.
- **`scoreProduct(...)`** combines taste affinity, budget fit, price proximity,
  light body-note → fit mapping, and query relevance into a 0–99 match score
  plus human-readable "why we picked this" reasons.
- **`rankResults(...)`** applies the avoided-brands filter and sorts.

Every user action (including on the search and saved pages) is persisted to
`interactions`, so the ranking sharpens as you use it.

---

## 5. Turning this into a real algorithm / search engine

The mock layer is isolated to two files (`lib/products.js`,
`lib/recommend.js`). A realistic path:

1. **Real catalog ingestion.** Replace `products.js` with a `products` table
   populated by crawlers / affiliate feeds (e.g. retailer product APIs, ShopStyle/
   Skimlinks/Rakuten feeds). Keep the same field shape (`styleTags`, `fitTags`,
   `color`, `price`, `url`) so nothing downstream changes.
2. **Real retrieval.** Swap `queryRelevance` for a proper search index —
   Postgres full-text or `pgvector`, or a hosted search engine (Typesense,
   Meilisearch, Algolia, OpenSearch). Embed the query and product text and do
   semantic + keyword (hybrid) retrieval.
3. **Visual + text embeddings.** Generate CLIP-style image embeddings per
   product and store them (`pgvector`). "More like this" and taste similarity
   become nearest-neighbor lookups against the centroid of a user's liked/saved
   items.
4. **Learned ranking.** Log impressions and outcomes, then train a
   learning-to-rank model (e.g. gradient-boosted trees / LightGBM, or a
   two-tower neural ranker) on like/save/click/purchase signals. Serve scores
   from an API route and keep `scoreProduct`'s interface (`→ {score, reasons}`)
   so the UI is unchanged.
5. **Online personalization.** Move weighting from per-request to a maintained
   per-user taste vector updated on each interaction (the `interactions` table
   already captures everything needed). Add contextual bandits to balance
   exploration (new styles) vs exploitation (known favorites) — the TikTok-style
   feedback loop.
6. **Explanations.** Replace the heuristic "why" strings with attributions from
   the ranker (top contributing features) or a short LLM-generated rationale.
7. **Productionization.** Add caching, rate limiting, an affiliate-link
   redirect service for click tracking, and an offline eval harness (NDCG /
   click-through) to measure ranking quality as you iterate.

---

*MVP notes: product imagery is rendered as generated placeholders, product URLs
point to `example.com`, and ranking is simulated. Everything else — auth,
database, RLS, persistence, protected routes, and the full user flow — is real.*
