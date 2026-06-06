"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase-browser";
import { BUDGET_BANDS } from "@/lib/recommend";

const BANDS = [
  { key: "under50", label: "Under $50" },
  { key: "50to100", label: "$50 – $100" },
  { key: "100to250", label: "$100 – $250" },
  { key: "250plus", label: "$250+" },
];

export default function OnboardingPage() {
  const supabase = createClient();
  const router = useRouter();

  const [budget, setBudget] = useState("50to100");
  const [avoidInput, setAvoidInput] = useState("");
  const [avoid, setAvoid] = useState([]);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  // Prefill if profile already exists.
  useEffect(() => {
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase
        .from("profiles")
        .select("budget_band, avoid_brands, body_notes")
        .eq("id", user.id)
        .maybeSingle();
      if (data) {
        if (data.budget_band) setBudget(data.budget_band);
        if (Array.isArray(data.avoid_brands)) setAvoid(data.avoid_brands);
        if (data.body_notes) setBody(data.body_notes);
      }
      setLoading(false);
    })();
  }, [supabase]);

  function addBrandsFromInput() {
    const parts = avoidInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length) {
      setAvoid((prev) => Array.from(new Set([...prev, ...parts])));
      setAvoidInput("");
    }
  }

  function removeBrand(b) {
    setAvoid((prev) => prev.filter((x) => x !== b));
  }

  async function handleContinue() {
    setBusy(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }

    const { error } = await supabase.from("profiles").upsert(
      {
        id: user.id,
        budget_band: budget,
        avoid_brands: avoid,
        body_notes: body,
        onboarded: true,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );

    setBusy(false);
    if (error) {
      alert(error.message);
      return;
    }
    router.push("/train");
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="animate-fade text-sm text-ash">Loading…</p>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-xl px-6 py-12">
      <p className="kicker text-[11px] text-ash">Step 1 of 2 · the essentials</p>
      <h1 className="mt-4 font-serif text-4xl font-light leading-tight">
        Let&rsquo;s set the <span className="italic text-clay">basics.</span>
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-ash">
        Just three things. We&rsquo;ll learn the rest from how you react to
        clothes.
      </p>

      {/* budget */}
      <section className="mt-12">
        <h2 className="font-serif text-xl">Budget range</h2>
        <p className="mt-1 text-[13px] text-ash">Per item, roughly.</p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          {BANDS.map((b) => (
            <button
              key={b.key}
              onClick={() => setBudget(b.key)}
              className={`rounded-xl border px-4 py-4 text-left text-sm transition-all ${
                budget === b.key
                  ? "border-ink bg-ink text-bone"
                  : "border-stone bg-bone hover:border-ink"
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>
      </section>

      {/* avoid brands */}
      <section className="mt-12">
        <h2 className="font-serif text-xl">Brands to avoid</h2>
        <p className="mt-1 text-[13px] text-ash">
          e.g. Shein, Temu, Fashion Nova. Press enter or comma to add.
        </p>
        <div className="mt-4 flex gap-2">
          <input
            value={avoidInput}
            onChange={(e) => setAvoidInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === ",") {
                e.preventDefault();
                addBrandsFromInput();
              }
            }}
            placeholder="Type a brand…"
            className="flex-1 rounded-xl border border-stone bg-bone px-4 py-3 text-sm outline-none placeholder:text-ash/60 focus:border-ink"
          />
          <button
            onClick={addBrandsFromInput}
            className="rounded-xl border border-stone px-4 text-sm transition-colors hover:border-ink"
          >
            Add
          </button>
        </div>
        {avoid.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {avoid.map((b) => (
              <span
                key={b}
                className="inline-flex items-center gap-2 rounded-full bg-sand px-3 py-1.5 text-[13px]"
              >
                {b}
                <button
                  onClick={() => removeBrand(b)}
                  className="text-ash hover:text-ink"
                  aria-label={`Remove ${b}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </section>

      {/* body notes */}
      <section className="mt-12">
        <h2 className="font-serif text-xl">
          Fit notes <span className="text-ash">(optional)</span>
        </h2>
        <p className="mt-1 text-[13px] text-ash">
          e.g. tall, petite, curvy, larger bust, long / short torso.
        </p>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={3}
          placeholder="Anything that helps us pick flattering cuts…"
          className="mt-4 w-full resize-none rounded-xl border border-stone bg-bone px-4 py-3 text-sm outline-none placeholder:text-ash/60 focus:border-ink"
        />
      </section>

      <div className="mt-12 flex items-center justify-between">
        <span className="text-[12px] text-ash">You can change these anytime.</span>
        <button
          onClick={handleContinue}
          disabled={busy}
          className="group inline-flex items-center gap-2 rounded-full bg-ink px-7 py-3.5 text-sm text-bone transition-all hover:gap-3 disabled:opacity-50"
        >
          {busy ? "Saving…" : "Start training"}
          <span className="transition-transform group-hover:translate-x-0.5">
            &rarr;
          </span>
        </button>
      </div>
    </main>
  );
}
