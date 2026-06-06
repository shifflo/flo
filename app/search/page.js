"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase-browser";
import PRODUCTS from "@/lib/products";
import NavBar from "@/components/NavBar";
import ResultCard from "@/components/ResultCard";
import {
  buildTasteProfile,
  rankResults,
  personalizedFeed,
} from "@/lib/recommend";

const SUGGESTIONS = [
  "black skirt",
  "linen trousers",
  "minimal coat",
  "going-out top",
  "vintage denim",
];

export default function SearchPage() {
  const supabase = createClient();

  const [user, setUser] = useState(null);
  const [prefs, setPrefs] = useState({});
  const [actions, setActions] = useState([]); // interaction rows
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [loading, setLoading] = useState(true);

  // load profile + interactions
  const refresh = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    setUser(user);
    if (!user) return;

    const [{ data: profile }, { data: inter }] = await Promise.all([
      supabase
        .from("profiles")
        .select("budget_band, avoid_brands, body_notes")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("interactions")
        .select("product_id, action, product")
        .eq("user_id", user.id),
    ]);

    setPrefs(profile || {});
    setActions(inter || []);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const profile = useMemo(() => buildTasteProfile(actions), [actions]);
  const stateById = useMemo(() => {
    const m = {};
    actions.forEach((a) => (m[a.product_id] = a.action));
    return m;
  }, [actions]);

  const results = useMemo(() => {
    if (submitted) {
      return rankResults(PRODUCTS, submitted, profile, prefs);
    }
    return personalizedFeed(PRODUCTS, profile, prefs);
  }, [submitted, profile, prefs]);

  async function handleAction(product, action) {
    if (!user) return;

    if (action === "unsave") {
      // revert a save back to neutral by deleting the row
      setActions((prev) => prev.filter((a) => a.product_id !== product.id));
      await supabase
        .from("interactions")
        .delete()
        .eq("user_id", user.id)
        .eq("product_id", product.id);
      return;
    }

    // optimistic local update
    setActions((prev) => {
      const others = prev.filter((a) => a.product_id !== product.id);
      return [...others, { product_id: product.id, action, product }];
    });

    await supabase.from("interactions").upsert(
      {
        user_id: user.id,
        product_id: product.id,
        action,
        product,
      },
      { onConflict: "user_id,product_id" }
    );
  }

  function submit(q) {
    const v = (q ?? query).trim();
    setSubmitted(v);
  }

  return (
    <>
      <NavBar />
      <main className="mx-auto max-w-5xl px-5 pb-24 pt-8">
        {/* heading */}
        <p className="kicker text-[11px] text-ash">Personalized for you</p>
        <h1 className="mt-3 font-serif text-3xl font-light sm:text-4xl">
          What are you looking for?
        </h1>

        {/* search bar */}
        <div className="mt-6">
          <div className="flex items-center gap-2 rounded-full border border-stone bg-bone px-5 py-3.5 transition-colors focus-within:border-ink">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              className="h-5 w-5 text-ash"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3-3" strokeLinecap="round" />
            </svg>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submit()}
              placeholder="Find me a black skirt"
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-ash/70"
            />
            {submitted && (
              <button
                onClick={() => {
                  setQuery("");
                  setSubmitted("");
                }}
                className="text-[12px] text-ash hover:text-ink"
              >
                Clear
              </button>
            )}
            <button
              onClick={() => submit()}
              className="rounded-full bg-ink px-4 py-1.5 text-[13px] text-bone hover:bg-black"
            >
              Search
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => {
                  setQuery(s);
                  submit(s);
                }}
                className="rounded-full border border-stone px-3 py-1.5 text-[12px] text-ash transition-colors hover:border-ink hover:text-ink"
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* context line */}
        <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-ash">
          {submitted ? (
            <span>
              Ranked results for{" "}
              <span className="text-ink">&ldquo;{submitted}&rdquo;</span>
            </span>
          ) : (
            <span>A feed tuned to everything you&rsquo;ve liked and saved</span>
          )}
          {profile.sampleSize > 0 && (
            <span className="text-ash/70">
              · learning from {profile.sampleSize} interactions
            </span>
          )}
        </div>

        {/* results */}
        {loading ? (
          <p className="mt-16 animate-fade text-center text-sm text-ash">
            Loading your taste…
          </p>
        ) : results.length === 0 ? (
          <div className="mt-16 text-center">
            <p className="font-serif text-2xl">No matches.</p>
            <p className="mt-2 text-sm text-ash">
              Try a broader search, or adjust your budget in your profile.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((p, i) => (
              <div
                key={p.id}
                className="animate-cardin"
                style={{ animationDelay: `${Math.min(i * 0.04, 0.4)}s` }}
              >
                <ResultCard
                  product={p}
                  state={stateById[p.id]}
                  onAction={handleAction}
                />
              </div>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
