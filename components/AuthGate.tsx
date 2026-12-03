"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import { supabase, supabaseConfigured } from "@/lib/supabase";

export default function AuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    if (!supabaseConfigured) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session === null) router.replace("/login");
  }, [session, router]);

  if (!supabaseConfigured) {
    return (
      <div className="mx-auto max-w-lg p-8">
        <h1 className="font-display text-2xl font-semibold">Setup baqi hai</h1>
        <p className="mt-3 text-slate-600">
          Supabase ki keys nahi mili. Project folder mein <code>.env.local</code> file banayein aur
          <code> NEXT_PUBLIC_SUPABASE_URL</code> aur <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> daalein
          (README.md mein steps hain). Vercel pe ho to Project Settings &gt; Environment Variables mein daalein.
        </p>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="grid min-h-screen place-items-center text-slate-500">Loading…</div>
    );
  }
  return <>{children}</>;
}
