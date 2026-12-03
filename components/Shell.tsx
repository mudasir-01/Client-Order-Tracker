"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useData } from "./DataProvider";
import { orderMoney } from "@/lib/utils";
import OrderForm from "./OrderForm";
import ClientForm from "./ClientForm";

const NAV = [
  { href: "/", label: "Dashboard", icon: "M3 12l9-8 9 8M5 10v10h5v-6h4v6h5V10" },
  { href: "/orders", label: "Orders", icon: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6" },
  { href: "/clients", label: "Clients", icon: "M16 20v-1a4 4 0 00-4-4H6a4 4 0 00-4 4v1M9 11a4 4 0 100-8 4 4 0 000 8zM22 20v-1a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8" },
  { href: "/payments", label: "Payments", icon: "M2 7h20v12H2zM2 11h20M6 15h4" },
  { href: "/import-export", label: "Import / Export", icon: "M12 3v12m0 0l-4-4m4 4l4-4M4 17v3h16v-3" },
];

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { orders, payments } = useData();
  const [open, setOpen] = useState(false);
  const [newOrder, setNewOrder] = useState(false);
  const [newClient, setNewClient] = useState(false);

  const verifyCount = payments.filter((p) => p.status === "pending").length;
  const openCount = orders.filter((o) => o.status === "pending" || o.status === "in_progress").length;
  const dueTotal = orders.filter((o) => o.status !== "cancelled").reduce((a, o) => a + orderMoney(o, payments).balance, 0);

  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  const count = (href: string) => (href === "/orders" ? openCount : href === "/payments" ? verifyCount : 0);

  async function logout() {
    await supabase.auth.signOut();
    router.replace("/login");
  }

  const nav = (
    <nav className="flex flex-col gap-1">
      {NAV.map((n) => (
        <Link
          key={n.href}
          href={n.href}
          onClick={() => setOpen(false)}
          className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
            active(n.href) ? "bg-white/10 text-white" : "text-slate-400 hover:bg-white/5 hover:text-white"
          }`}
        >
          <Icon d={n.icon} />
          <span className="flex-1">{n.label}</span>
          {count(n.href) > 0 && (
            <span className={`rounded-full px-2 py-0.5 text-xs ${n.href === "/payments" ? "bg-violet-500 text-white" : "bg-white/10 text-slate-200"}`}>
              {count(n.href)}
            </span>
          )}
        </Link>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Sidebar (desktop) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-side px-4 py-6 lg:flex">
        <Brand />
        <div className="mt-8 flex-1">{nav}</div>
        <div className="rounded-xl bg-white/5 p-4">
          <div className="text-xs text-slate-400">To collect</div>
          <div className="font-display text-xl font-semibold text-white">${dueTotal.toLocaleString("en-US", { maximumFractionDigits: 2 })}</div>
        </div>
        <button onClick={logout} className="mt-3 rounded-lg px-3 py-2 text-left text-sm text-slate-400 hover:bg-white/5 hover:text-white">Log out</button>
      </aside>

      {/* Top bar (mobile) */}
      <header className="sticky top-0 z-30 flex items-center justify-between bg-side px-4 py-3 lg:hidden">
        <Brand />
        <button onClick={() => setOpen(!open)} className="rounded-lg p-2 text-white hover:bg-white/10" aria-label="Menu">
          <Icon d={open ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16"} />
        </button>
      </header>
      {open && (
        <div className="fixed inset-x-0 top-[60px] z-30 bg-side px-4 pb-4 shadow-xl lg:hidden">
          {nav}
          <button onClick={logout} className="mt-2 w-full rounded-lg px-3 py-2.5 text-left text-sm text-slate-400 hover:bg-white/5">Log out</button>
        </div>
      )}

      <div className="lg:pl-64">
        <div className="sticky top-[60px] z-20 flex justify-end gap-2 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:top-0 lg:px-8">
          <button onClick={() => setNewClient(true)} className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50">+ Client</button>
          <button onClick={() => setNewOrder(true)} className="min-h-[40px] rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white shadow-sm hover:bg-brand-700">+ New order</button>
        </div>
        <main className="mx-auto max-w-7xl px-4 py-6 lg:px-8 lg:py-8">{children}</main>
      </div>

      {newOrder && <OrderForm onClose={() => setNewOrder(false)} />}
      {newClient && <ClientForm onClose={() => setNewClient(false)} />}
    </div>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="grid h-9 w-9 place-items-center rounded-xl bg-brand-500 font-display text-lg font-bold text-white">V</div>
      <div>
        <div className="font-display text-base font-semibold leading-tight text-white">VA Desk</div>
        <div className="text-[11px] leading-tight text-slate-400">Clients &amp; orders</div>
      </div>
    </div>
  );
}
