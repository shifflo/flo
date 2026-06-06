"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase-browser";
import NavBar from "@/components/NavBar";
import ResultCard from "@/components/ResultCard";

export default function SavedPage() {
  const supabase = createClient();
  const [user, setUser] = useState(null);
  const [actions, setActions] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    setUser(user);
    if (!user) return;
    const { data } = await supabase
      .from("interactions")
      .select("product_id, action, product, created_at")
      .eq("user_id", user.id)
      .eq("action", "save")
      .order("created_at", { ascending: false });
    setActions(data || []);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    load();
  }, [load]);

  const stateById = useMemo(() => {
    const m = {};
    actions.forEach((a) => (m[a.product_id] = a.action));
    return m;
  }, [actions]);

  async function handleAction(product, action) {
    if (!user) return;
    if (action === "unsave" || action === "dislike") {
      setActions((prev) => prev.filter((a) => a.product_id !== product.id));
      if (action === "unsave") {
        await supabase
          .from("interactions")
          .delete()
          .eq("user_id", user.id)
          .eq("product_id", product.id);
      } else {
        await supabase.from("interactions").upsert(
          { user_id: user.id, product_id: product.id, action, product },
          { onConflict: "user_id,product_id" }
        );
      }
      return;
    }
    // like just updates the row
    await supabase.from("interactions").upsert(
      { user_id: user.id, product_id: product.id, action, product },
      { onConflict: "user_id,product_id" }
    );
  }

  return (
    <>
      <NavBar />
      <main className="mx-auto max-w-5xl px-5 pb-24 pt-8">
        <p className="kicker text-[11px] text-ash">Your collection</p>
        <h1 className="mt-3 font-serif text-3xl font-light sm:text-4xl">
          Saved pieces
        </h1>

        {loading ? (
          <p className="mt-16 animate-fade text-center text-sm text-ash">
            Loading…
          </p>
        ) : actions.length === 0 ? (
          <div className="mt-16 rounded-xl2 border border-dashed border-stone py-20 text-center">
            <p className="font-serif text-2xl">Nothing saved yet.</p>
            <p className="mt-2 text-sm text-ash">
              Tap the bookmark on anything you love.
            </p>
            <Link
              href="/search"
              className="mt-6 inline-flex rounded-full bg-ink px-6 py-3 text-sm text-bone hover:bg-black"
            >
              Discover pieces
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {actions.map((a) => (
              <ResultCard
                key={a.product_id}
                product={a.product}
                state={stateById[a.product_id]}
                onAction={handleAction}
                showScore={false}
              />
            ))}
          </div>
        )}
      </main>
    </>
  );
}
