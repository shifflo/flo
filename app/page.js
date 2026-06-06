import Link from "next/link";
import { createClient } from "@/lib/supabase-server";
import { redirect } from "next/navigation";

export default async function Home() {
  // If already signed in, skip the marketing page.
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/search");

  return (
    <main className="min-h-screen overflow-hidden">
      {/* nav */}
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-6">
        <span className="font-serif text-xl tracking-tight">
          Florans<span className="text-clay">.</span>
        </span>
        <Link
          href="/login"
          className="text-[13px] text-ash transition-colors hover:text-ink"
        >
          Sign in
        </Link>
      </div>

      {/* hero */}
      <section className="mx-auto max-w-5xl px-6 pt-12 pb-24 sm:pt-20">
        <p className="kicker animate-fade text-[11px] text-ash">
          Personalized fashion search
        </p>

        <h1 className="mt-6 max-w-3xl font-serif text-5xl font-light leading-[1.02] tracking-tight sm:text-7xl">
          <span className="block animate-rise">Find clothes</span>
          <span
            className="block animate-rise italic text-clay"
            style={{ animationDelay: "0.08s" }}
          >
            you&rsquo;ll actually
          </span>
          <span
            className="block animate-rise"
            style={{ animationDelay: "0.16s" }}
          >
            like.
          </span>
        </h1>

        <p
          className="mt-8 max-w-md animate-rise text-base leading-relaxed text-ash sm:text-lg"
          style={{ animationDelay: "0.24s" }}
        >
          Stop scrolling through thousands of products. Train your taste in
          minutes and get recommendations from across the internet, ranked for
          you.
        </p>

        <div
          className="mt-10 flex animate-rise flex-col gap-3 sm:flex-row sm:items-center"
          style={{ animationDelay: "0.32s" }}
        >
          <Link
            href="/login"
            className="group inline-flex items-center justify-center gap-2 rounded-full bg-ink px-8 py-4 text-sm text-bone transition-all hover:gap-3 hover:bg-black"
          >
            Get started
            <span className="transition-transform group-hover:translate-x-0.5">
              &rarr;
            </span>
          </Link>
          <span className="text-[13px] text-ash">
            Free. About 2 minutes to set up.
          </span>
        </div>
      </section>

      {/* three-step strip */}
      <section className="border-t border-stone/70 bg-sand/40">
        <div className="mx-auto grid max-w-5xl gap-px px-6 py-16 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-stone/70">
          {[
            {
              n: "01",
              t: "Tell us the essentials",
              d: "Budget, brands to skip, and any fit notes. Nothing tedious.",
            },
            {
              n: "02",
              t: "Train your taste",
              d: "Like, save, or pass on pieces. Each tap sharpens the model.",
            },
            {
              n: "03",
              t: "Search, personalized",
              d: "“Find me a black skirt” returns picks ranked to your taste.",
            },
          ].map((s, i) => (
            <div
              key={s.n}
              className="animate-rise px-0 py-2 sm:px-8"
              style={{ animationDelay: `${0.1 * i}s` }}
            >
              <span className="font-serif text-2xl text-clay">{s.n}</span>
              <h3 className="mt-3 font-serif text-xl">{s.t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ash">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* concept line */}
      <section className="mx-auto max-w-5xl px-6 py-24 text-center">
        <p className="mx-auto max-w-2xl font-serif text-2xl font-light leading-snug sm:text-3xl">
          Think Google Search with a taste algorithm. Less searching,{" "}
          <span className="italic text-clay">better results.</span>
        </p>
        <Link
          href="/login"
          className="mt-10 inline-flex items-center gap-2 rounded-full border border-ink px-7 py-3.5 text-sm transition-all hover:bg-ink hover:text-bone"
        >
          Train your taste
          <span>&rarr;</span>
        </Link>
      </section>

      <footer className="border-t border-stone/70">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-8 text-[12px] text-ash">
          <span className="font-serif text-base text-ink">
            Florans<span className="text-clay">.</span>
          </span>
          <span>An MVP demo · mock catalog · simulated ranking</span>
        </div>
      </footer>
    </main>
  );
}
