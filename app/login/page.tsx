"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase, supabaseConfigured } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: string; ok?: boolean } | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => data.session && router.replace("/"));
  }, [router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) return setMsg({ t: error.message === "Invalid login credentials" ? "Email ya password ghalat hai." : error.message });
      router.replace("/");
    } else {
      const { data, error } = await supabase.auth.signUp({ email, password });
      setBusy(false);
      if (error) return setMsg({ t: error.message });
      if (data.session) router.replace("/");
      else setMsg({ ok: true, t: "Account ban gaya. Apni email check karein aur confirm link pe click karein, phir login karein." });
    }
  }

  const input = "w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 text-base text-white outline-none placeholder:text-slate-500 focus:border-brand-500";

  return (
    <div className="grid min-h-screen place-items-center bg-side px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-brand-500 font-display text-xl font-bold text-white">V</div>
          <div>
            <div className="font-display text-xl font-semibold text-white">VA Desk</div>
            <div className="text-sm text-slate-400">Clients, orders &amp; payments</div>
          </div>
        </div>
        {!supabaseConfigured && (
          <p className="mb-4 rounded-lg bg-amber-500/10 p-3 text-sm text-amber-300">Supabase keys missing. README.md ke steps follow karein.</p>
        )}
        <form onSubmit={submit} className="space-y-4 rounded-2xl border border-white/10 bg-white/[.03] p-6">
          <h1 className="font-display text-lg font-semibold text-white">{mode === "login" ? "Log in" : "Create your account"}</h1>
          <input className={input} type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
          <input className={input} type="password" placeholder="Password (min 6)" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} autoComplete={mode === "login" ? "current-password" : "new-password"} />
          {msg && <p className={`text-sm ${msg.ok ? "text-emerald-400" : "text-rose-400"}`}>{msg.t}</p>}
          <button disabled={busy} className="w-full rounded-lg bg-brand-500 py-2.5 font-semibold text-white hover:bg-brand-600 disabled:opacity-60">
            {busy ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
          </button>
        </form>
        <button onClick={() => setMode(mode === "login" ? "signup" : "login")} className="mt-4 w-full text-center text-sm text-slate-400 hover:text-white">
          {mode === "login" ? "First time? Create account" : "Already have an account? Log in"}
        </button>
      </div>
    </div>
  );
}
