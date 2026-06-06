"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase-browser";

function LoginForm() {
  const supabase = createClient();
  const router = useRouter();
  const params = useSearchParams();
  const redirectTo = params.get("redirect") || "/onboarding";

  const [mode, setMode] = useState("signup"); // 'signup' | 'login'
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [err, setErr] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    setBusy(true);

    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (error) throw error;

        // If email confirmation is OFF, a session is returned immediately.
        if (data.session) {
          router.push("/onboarding");
          router.refresh();
        } else {
          setMsg(
            "Check your inbox to confirm your email, then come back and sign in."
          );
          setMode("login");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        router.push(redirectTo);
        router.refresh();
      }
    } catch (e2) {
      setErr(e2.message || "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-6">
        <Link href="/" className="font-serif text-xl tracking-tight">
          Florans<span className="text-clay">.</span>
        </Link>
      </div>

      <div className="flex flex-1 items-center justify-center px-6 pb-24">
        <div className="w-full max-w-sm animate-rise">
          <p className="kicker text-[11px] text-ash">
            {mode === "signup" ? "Create your account" : "Welcome back"}
          </p>
          <h1 className="mt-4 font-serif text-4xl font-light leading-tight">
            {mode === "signup" ? (
              <>
                Start training
                <br />
                your <span className="italic text-clay">taste.</span>
              </>
            ) : (
              <>
                Sign back
                <br />
                <span className="italic text-clay">in.</span>
              </>
            )}
          </h1>

          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            <div>
              <label className="mb-1.5 block text-[12px] text-ash">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@email.com"
                className="w-full rounded-xl border border-stone bg-bone px-4 py-3 text-sm outline-none transition-colors placeholder:text-ash/60 focus:border-ink"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[12px] text-ash">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-stone bg-bone px-4 py-3 text-sm outline-none transition-colors placeholder:text-ash/60 focus:border-ink"
              />
            </div>

            {err && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-[13px] text-red-700">
                {err}
              </p>
            )}
            {msg && (
              <p className="rounded-lg bg-sand px-3 py-2 text-[13px] text-ink">
                {msg}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-full bg-ink py-3.5 text-sm text-bone transition-all hover:bg-black disabled:opacity-50"
            >
              {busy
                ? "One moment…"
                : mode === "signup"
                ? "Create account"
                : "Sign in"}
            </button>
          </form>

          <p className="mt-6 text-center text-[13px] text-ash">
            {mode === "signup" ? (
              <>
                Already have an account?{" "}
                <button
                  onClick={() => {
                    setMode("login");
                    setErr(null);
                  }}
                  className="text-ink underline underline-offset-2"
                >
                  Sign in
                </button>
              </>
            ) : (
              <>
                New here?{" "}
                <button
                  onClick={() => {
                    setMode("signup");
                    setErr(null);
                  }}
                  className="text-ink underline underline-offset-2"
                >
                  Create an account
                </button>
              </>
            )}
          </p>
        </div>
      </div>
    </main>
  );
}

// Wrap in Suspense because useSearchParams requires it for production builds.
export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center">
          <p className="animate-fade text-sm text-ash">Loading…</p>
        </main>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
