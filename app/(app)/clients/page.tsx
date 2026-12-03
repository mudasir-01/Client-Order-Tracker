"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useData } from "@/components/DataProvider";
import { Badge, Card, Empty, PageHeader, inputCls } from "@/components/ui";
import { fmtDate, money, orderMoney, todayISO } from "@/lib/utils";

export default function ClientsPage() {
  const { clients, orders, payments, loading } = useData();
  const [q, setQ] = useState("");
  const [f, setF] = useState("");
  const [sort, setSort] = useState("recent");

  const rows = useMemo(() => {
    return clients
      .map((c) => {
        const os = orders.filter((o) => o.client_id === c.id);
        const act = os.filter((o) => o.status !== "cancelled");
        const total = act.reduce((a, o) => a + o.price, 0);
        const owes = act.reduce((a, o) => a + orderMoney(o, payments).balance, 0);
        const last = os.map((o) => o.order_date).sort().pop() ?? "";
        const open = os.filter((o) => o.status === "pending" || o.status === "in_progress").length;
        return { c, n: os.length, total, owes, last, open };
      })
      .filter((x) => {
        if (q && !`${x.c.name} ${x.c.email} ${x.c.phone} ${x.c.company}`.toLowerCase().includes(q.toLowerCase())) return false;
        if (f === "new" || f === "returning") return x.c.client_type === f;
        if (f === "owes") return x.owes > 0;
        if (f === "open") return x.open > 0;
        return true;
      })
      .sort((a, b) => (sort === "value" ? b.total - a.total : sort === "name" ? a.c.name.localeCompare(b.c.name) : (b.last || b.c.created_at).localeCompare(a.last || a.c.created_at)));
  }, [clients, orders, payments, q, f, sort]);

  const today = todayISO();

  return (
    <>
      <PageHeader title="Clients" sub={`${clients.length} clients · ${clients.filter((c) => c.client_type === "returning").length} returning`} />
      <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <input type="search" className={inputCls} placeholder="Search name, email, phone, company…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className={inputCls} value={f} onChange={(e) => setF(e.target.value)}>
          <option value="">All clients</option>
          <option value="new">New clients</option>
          <option value="returning">Returning clients</option>
          <option value="open">Has open orders</option>
          <option value="owes">Owes money</option>
        </select>
        <select className={inputCls} value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="recent">Sort: last order</option>
          <option value="value">Sort: highest value</option>
          <option value="name">Sort: name A–Z</option>
        </select>
      </div>
      {loading ? <Empty>Loading…</Empty> : rows.length === 0 ? (
        <Card><Empty>{clients.length ? "No clients match." : "No clients yet. Click “+ Client” at the top."}</Empty></Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map(({ c, n, total, owes, last, open }) => (
            <Link key={c.id} href={`/clients/${c.id}`} className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-brand-500">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-slate-100 font-display font-semibold text-slate-600">{c.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase()}</div>
                  <div className="min-w-0">
                    <div className="truncate font-semibold group-hover:text-brand-700">{c.name}</div>
                    <div className="truncate text-xs text-slate-500">{c.company || c.email || c.phone || "No contact info"}</div>
                  </div>
                </div>
                <Badge cls={c.client_type === "returning" ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-blue-50 text-blue-700 ring-blue-200"}>{c.client_type === "returning" ? "Returning" : "New"}</Badge>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-sm">
                <div><div className="text-xs text-slate-500">Orders</div><div className="font-semibold">{n}{open ? <span className="ml-1 text-xs font-normal text-amber-600">({open} open)</span> : null}</div></div>
                <div><div className="text-xs text-slate-500">Total</div><div className="font-semibold tabular-nums">{money(total)}</div></div>
                <div><div className="text-xs text-slate-500">Owes</div><div className={`font-semibold tabular-nums ${owes ? "text-rose-600" : "text-slate-400"}`}>{money(owes)}</div></div>
              </div>
              <div className="mt-2 flex justify-between text-xs text-slate-500">
                <span>{last ? `Last order ${fmtDate(last)}` : "No orders yet"}</span>
                {c.follow_up && <span className={c.follow_up < today ? "font-semibold text-rose-600" : ""}>Follow up {fmtDate(c.follow_up)}</span>}
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
