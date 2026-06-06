"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase-browser";

const LINKS = [
  { href: "/search", label: "Discover" },
  { href: "/saved", label: "Saved" },
  { href: "/profile", label: "Profile" },
];

export default function NavBar() {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  async function signOut() {
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-30 border-b border-stone/70 bg-bone/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
        <Link href="/search" className="font-serif text-xl tracking-tight">
          Florans<span className="text-clay">.</span>
        </Link>

        <nav className="flex items-center gap-1">
          {LINKS.map((l) => {
            const active = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`rounded-full px-4 py-1.5 text-[13px] transition-colors ${
                  active
                    ? "bg-ink text-bone"
                    : "text-ash hover:text-ink"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
          <button
            onClick={signOut}
            className="ml-1 rounded-full px-3 py-1.5 text-[13px] text-ash transition-colors hover:text-ink"
          >
            Sign out
          </button>
        </nav>
      </div>
    </header>
  );
}
