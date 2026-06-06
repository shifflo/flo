"use client";

import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase-browser";
import PRODUCTS from "@/lib/products";
import ProductImage from "@/components/ProductImage";

const GOAL = 12; // rate at least this many before unlocking search

export default function TrainPage() {
  const supabase = createClient();
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [index, setIndex] = useState(0);
  const [count, setCount] = useState(0);
  const [recorded, setRecorded] = useState({});
  const [drag, setDrag] = useState({ x: 0, active: false });
  const [flyOut, setFlyOut] = useState(null); // 'left' | 'right' | null
  const startX = useRef(0);

  // Shuffle once per mount.
  const deck = useMemo(() => {
    const arr = [...PRODUCTS];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }, []);

  useEffect(() => {
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setUser(user);
      if (!user) return;
      const { data } = await supabase
        .from("interactions")
        .select("product_id, action")
        .eq("user_id", user.id);
      if (data) {
        const map = {};
        data.forEach((r) => (map[r.product_id] = r.action));
        setRecorded(map);
        setCount(Object.keys(map).length);
      }
    })();
  }, [supabase]);

  const current = deck[index];
  const next = deck[index + 1];

  const commit = useCallback(
    async (action) => {
      if (!current || flyOut) return;
      setFlyOut(action === "like" ? "right" : "left");

      setRecorded((prev) => ({ ...prev, [current.id]: action }));
      setCount((c) => (recorded[current.id] ? c : c + 1));

      if (user) {
        supabase
          .from("interactions")
          .upsert(
            {
              user_id: user.id,
              product_id: current.id,
              action,
              product: current,
            },
            { onConflict: "user_id,product_id" }
          )
          .then(() => {});
      }

      // advance after the fly-out animation
      setTimeout(() => {
        setIndex((i) => Math.min(i + 1, deck.length));
        setDrag({ x: 0, active: false });
        setFlyOut(null);
      }, 280);
    },
    [current, flyOut, user, supabase, recorded, deck.length]
  );

  // ---- drag handlers (mouse + touch) ----
  function onDown(clientX) {
    if (flyOut) return;
    startX.current = clientX;
    setDrag({ x: 0, active: true });
  }
  function onMove(clientX) {
    if (!drag.active) return;
    setDrag({ x: clientX - startX.current, active: true });
  }
  function onUp() {
    if (!drag.active) return;
    const threshold = 110;
    if (drag.x > threshold) commit("like");
    else if (drag.x < -threshold) commit("dislike");
    else setDrag({ x: 0, active: false });
  }

  // keyboard
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "ArrowLeft") commit("dislike");
      else if (e.key === "ArrowRight") commit("like");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [commit]);

  const done = index >= deck.length;
  const canContinue = count >= GOAL;
  const progress = Math.min(100, Math.round((count / GOAL) * 100));

  // card transform
  let tx = drag.x;
  if (flyOut === "right") tx = 600;
  if (flyOut === "left") tx = -600;
  const rot = tx / 18;
  const likeOpacity = Math.max(0, Math.min(1, drag.x / 110));
  const nopeOpacity = Math.max(0, Math.min(1, -drag.x / 110));

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-6 py-8">
      <div className="flex items-center justify-between">
        <p className="kicker text-[11px] text-ash">Step 2 · train your taste</p>
        <button
          onClick={() => router.push("/search")}
          className="text-[13px] text-ash underline-offset-2 hover:text-ink hover:underline"
        >
          Skip for now
        </button>
      </div>

      <div className="mt-4">
        <div className="h-[3px] w-full overflow-hidden rounded-full bg-stone">
          <div
            className="h-full rounded-full bg-ink transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="mt-2 text-[12px] text-ash">
          {count} rated ·{" "}
          {canContinue ? "you can search anytime" : `${GOAL - count} more to unlock search`}
        </p>
      </div>

      {/* swipe area */}
      <div className="relative flex flex-1 items-center justify-center py-6">
        {!done && current ? (
          <div className="relative h-[460px] w-full select-none">
            {/* peek of next card behind */}
            {next && (
              <div className="absolute inset-0 scale-[0.95] opacity-60">
                <CardShell product={next} />
              </div>
            )}

            {/* active draggable card */}
            <div
              className="absolute inset-0 cursor-grab touch-none active:cursor-grabbing"
              style={{
                transform: `translateX(${tx}px) rotate(${rot}deg)`,
                transition: drag.active ? "none" : "transform 0.28s cubic-bezier(0.16,1,0.3,1)",
              }}
              onMouseDown={(e) => onDown(e.clientX)}
              onMouseMove={(e) => onMove(e.clientX)}
              onMouseUp={onUp}
              onMouseLeave={onUp}
              onTouchStart={(e) => onDown(e.touches[0].clientX)}
              onTouchMove={(e) => onMove(e.touches[0].clientX)}
              onTouchEnd={onUp}
            >
              <CardShell product={current}>
                {/* LIKE / NOPE stamps */}
                <div
                  className="pointer-events-none absolute left-5 top-5 rotate-[-12deg] rounded-lg border-2 border-emerald-500 px-3 py-1 text-lg font-semibold uppercase tracking-wide text-emerald-500"
                  style={{ opacity: likeOpacity }}
                >
                  Like
                </div>
                <div
                  className="pointer-events-none absolute right-5 top-5 rotate-[12deg] rounded-lg border-2 border-rose-400 px-3 py-1 text-lg font-semibold uppercase tracking-wide text-rose-400"
                  style={{ opacity: nopeOpacity }}
                >
                  Nope
                </div>
              </CardShell>
            </div>
          </div>
        ) : (
          <div className="animate-fade text-center">
            <h2 className="font-serif text-3xl font-light">That&rsquo;s the deck.</h2>
            <p className="mt-3 text-sm text-ash">
              You rated {count} pieces. Your taste profile is ready.
            </p>
          </div>
        )}
      </div>

      {/* buttons (backup for swipe) */}
      {!done && current && (
        <div className="flex items-center justify-center gap-8 pb-2">
          <button
            onClick={() => commit("dislike")}
            aria-label="Dislike"
            className="flex h-16 w-16 items-center justify-center rounded-full border border-stone bg-bone text-rose-400 shadow-sm transition-all hover:scale-105 hover:border-rose-300 active:scale-90"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-7 w-7">
              <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
            </svg>
          </button>
          <button
            onClick={() => commit("like")}
            aria-label="Like"
            className="flex h-16 w-16 items-center justify-center rounded-full border border-stone bg-bone text-emerald-500 shadow-sm transition-all hover:scale-105 hover:border-emerald-300 active:scale-90"
          >
            <svg viewBox="0 0 24 24" fill="currentColor" className="h-7 w-7">
              <path d="M12 20s-7-4.6-9.5-9C1 8 2.5 4.5 6 4.5c2 0 3.2 1.2 4 2.5.8-1.3 2-2.5 4-2.5 3.5 0 5 3.5 3.5 6.5C19 15.4 12 20 12 20z" />
            </svg>
          </button>
        </div>
      )}

      <button
        onClick={() => router.push("/search")}
        disabled={!canContinue && !done}
        className="mt-6 w-full rounded-full bg-ink py-4 text-sm text-bone transition-all hover:bg-black disabled:cursor-not-allowed disabled:opacity-40"
      >
        {canContinue || done ? "Go to your search →" : `Rate ${GOAL - count} more to continue`}
      </button>
      <p className="mt-3 text-center text-[11px] text-ash">
        Swipe right to like · left to pass · or use the buttons
      </p>
    </main>
  );
}

// The visual card (image + info). Children render overlay stamps.
function CardShell({ product, children }) {
  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl2 border border-stone bg-bone shadow-[0_20px_60px_-30px_rgba(0,0,0,0.35)]">
      <ProductImage product={product} rounded="rounded-none" className="h-[330px] w-full" />
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-ash">
              {product.brand}
            </p>
            <h2 className="mt-1 font-serif text-xl leading-snug">{product.name}</h2>
          </div>
          <span className="shrink-0 font-serif text-lg">${product.price}</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {product.styleTags.map((t) => (
            <span key={t} className="rounded-full bg-sand px-2.5 py-1 text-[11px] text-ink/70">
              {t}
            </span>
          ))}
        </div>
      </div>
      {children}
    </div>
  );
}
