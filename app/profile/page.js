"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase-browser";
import NavBar from "@/components/NavBar";
import { buildTasteProfile } from "@/lib/recommend";

const BANDS = [
  { key: "under50", label: "Under $50" },
  { key: "50to100", label: "$50 – $100" },
  { key: "100to250", label: "$100 – $250" },
  { key: "250plus", label: "$250+" },
];

export default function ProfilePage() {
  const supabase = createClient();
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [budget, setBudget] = useState("50to100");
  const [avoidInput, setAvoidInput] = useState("");
  const [avoid, setAvoid] = useState([]);
  const [body, setBody] = useState("");
  const [actions, setActions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savedMsg, setSavedMsg] = useState(false);

  const load = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    setUser(user);
    if (!user) return;
    const [{ data: p }, { data: inter }] = await Promise.all([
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
    if (p) {
      if (p.budget_band) setBudget(p.budget_band);
      if (Array.isArray(p.avoid_brands)) setAvoid(p.avoid_brands);
      if (p.body_notes) setBody(p.body_notes);
    }
    setActions(inter || []);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    load();
  }, [load]);

  const profile = useMemo(() => buildTasteProfile(actions), [actions]);
  const topStyles = useMemo(
    () =>
      Object.entries(profile.style)
        .filter(([, v]) => v > 0)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([k]) => k),
    [profile]
  );

  const counts = useMemo(() => {
    const c = { like: 0, dislike: 0, save: 0, skip: 0 };
    actions.forEach((a) => (c[a.action] = (c[a.action] || 0) + 1));
    return c;
  }, [actions]);

  function addBrands() {
    const parts = avoidInput.split(",").map((s) => s.trim()).filter(Boolean);
    if (parts.length) {
      setAvoid((prev) => Array.from(new Set([...prev, ...parts])));
      setAvoidInput("");
    }
  }

  async function save() {
    if (!user) return;
    await supabase.from("profiles").upsert(
      {
        id: user.id,
        budget_band: budget,
        avoid_brands: avoid,
        body_notes: body,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2000);
  }

  async function resetTraining() {
    if (!user) return;
    if (!confirm("Clear all your taste data? This can't be undone.")) return;
    await supabase.from("interactions").delete().eq("user_id", user.id);
    setActions([]);
  }

  if (loading) {
    return (
      <>
        <NavBar />
        <main className="mx-auto max-w-2xl px-5 pt-16">
          <p className="animate-fade text-center text-sm text-ash">Loading…</p>
        </main>
      </>
    );
  }

  return (
    <>
      <NavBar />
      <main className="mx-auto max-w-2xl px-5 pb-24 pt-8">
        <p className="kicker text-[11px] text-ash">Your account</p>
        <h1 className="mt-3 font-serif text-3xl font-light sm:text-4xl">
          Profile
        </h1>
        <p className="mt-2 text-[13px] text-ash">{user?.email}</p>

        {/* taste summary */}
        <section className="mt-10 rounded-xl2 border border-stone bg-sand/40 p-6">
          <h2 className="font-serif text-xl">Your taste so far</h2>
          {profile.sampleSize === 0 ? (
            <p className="mt-2 text-sm text-ash">
              No signal yet.{" "}
              <button
                onClick={() => router.push("/train")}
                className="text-ink underline underline-offset-2"
              >
                Train your taste →
              </button>
            </p>
          ) : (
            <>
              <div className="mt-4 flex flex-wrap gap-4 text-sm">
                <Stat n={counts.like} label="liked" />
                <Stat n={counts.save} label="saved" />
                <Stat n={counts.dislike} label="passed" />
              </div>
              {topStyles.length > 0 && (
                <div className="mt-5">
                  <p className="text-[12px] text-ash">Leaning toward</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {topStyles.map((t) => (
                      <span
                        key={t}
                        className="rounded-full bg-bone px-3 py-1 text-[12px] capitalize"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        {/* budget */}
        <section className="mt-10">
          <h2 className="font-serif text-xl">Budget range</h2>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {BANDS.map((b) => (
              <button
                key={b.key}
                onClick={() => setBudget(b.key)}
                className={`rounded-xl border px-4 py-3.5 text-left text-sm transition-all ${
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

        {/* avoid */}
        <section className="mt-10">
          <h2 className="font-serif text-xl">Brands to avoid</h2>
          <div className="mt-4 flex gap-2">
            <input
              value={avoidInput}
              onChange={(e) => setAvoidInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") {
                  e.preventDefault();
                  addBrands();
                }
              }}
              placeholder="Add a brand…"
              className="flex-1 rounded-xl border border-stone bg-bone px-4 py-3 text-sm outline-none placeholder:text-ash/60 focus:border-ink"
            />
            <button
              onClick={addBrands}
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
                    onClick={() => setAvoid((p) => p.filter((x) => x !== b))}
                    className="text-ash hover:text-ink"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </section>

        {/* body notes */}
        <section className="mt-10">
          <h2 className="font-serif text-xl">Fit notes</h2>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={3}
            placeholder="tall, petite, curvy, larger bust, long / short torso…"
            className="mt-4 w-full resize-none rounded-xl border border-stone bg-bone px-4 py-3 text-sm outline-none placeholder:text-ash/60 focus:border-ink"
          />
        </section>

        {/* actions */}
        <div className="mt-10 flex items-center justify-between">
          <button
            onClick={resetTraining}
            className="text-[13px] text-ash underline-offset-2 hover:text-red-700 hover:underline"
          >
            Reset taste data
          </button>
          <div className="flex items-center gap-3">
            {savedMsg && (
              <span className="animate-fade text-[13px] text-clay">Saved ✓</span>
            )}
            <button
              onClick={save}
              className="rounded-full bg-ink px-7 py-3.5 text-sm text-bone transition-all hover:bg-black"
            >
              Save changes
            </button>
          </div>
        </div>
      </main>
    </>
  );
}

function Stat({ n, label }) {
  return (
    <div>
      <span className="font-serif text-2xl">{n}</span>
      <span className="ml-1.5 text-[13px] text-ash">{label}</span>
    </div>
  );
}
