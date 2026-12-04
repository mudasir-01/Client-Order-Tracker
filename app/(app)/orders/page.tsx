"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useData } from "@/components/DataProvider";
import { Card, Empty, OrderBadge, PageHeader, PayBadge, inputCls } from "@/components/ui";
import { SERVICES } from "@/lib/constants";
import type { OrderStatus, PaymentState } from "@/lib/types";
import { fmtDate, isOverdue, money, orderMoney, splitServices } from "@/lib/utils";

const TABS: { v: "" | OrderStatus; l: string }[] = [
  { v: "", l: "All" },
  { v: "pending", l: "Pending" },
  { v: "in_progress", l: "In progress" },
  { v: "completed", l: "Completed" },
  { v: "cancelled", l: "Cancelled" },
];

export default function OrdersPage() {
  const { orders, clients, payments, loading } = useData();
  const [tab, setTab] = useState<"" | OrderStatus>("");
  const [q, setQ] = useState("");
  const [pay, setPay] = useState<"" | PaymentState>("");
  const [svc, setSvc] = useState("");

  const rows = useMemo(() => {
    const cmap = new Map(clients.map((c) => [c.id, c]));
    return orders
      .map((o) => ({ o, c: cmap.get(o.client_id), m: orderMoney(o, payments) }))
      .filter(({ o, c, m }) => {
        if (tab && o.status !== tab) return false;
        if (pay && m.state !== pay) return false;
        if (svc && !splitServices(o.service).includes(svc)) return false;
        if (q) {
          const hay = `${o.order_no} ${c?.name} ${c?.email} ${c?.phone} ${o.service} ${o.details} ${o.notes}`.toLowerCase();
          if (!hay.includes(q.toLowerCase())) return false;
        }
        return true;
      });
  }, [orders, clients, payments, tab, pay, svc, q]);

  const counts = (s: "" | OrderStatus) => (s ? orders.filter((o) => o.status === s).length : orders.length);
  const sum = rows.reduce((a, r) => a + r.m.price, 0);
  const rec = rows.reduce((a, r) => a + r.m.received, 0);
  const bal = rows.filter((r) => r.o.status !== "cancelled").reduce((a, r) => a + r.m.balance, 0);

  return (
    <>
      <PageHeader title="Orders" sub={`${rows.length} shown · ${money(sum)} booked · ${money(rec)} received · ${money(bal)} due`} />

      <div className="mb-4 flex gap-1 overflow-x-auto rounded-xl bg-white p-1 ring-1 ring-slate-200">
        {TABS.map((t) => (
          <button key={t.v} onClick={() => setTab(t.v)} className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium ${tab === t.v ? "bg-side text-white" : "text-slate-600 hover:bg-slate-100"}`}>
            {t.l} <span className="ml-1 opacity-60">{counts(t.v)}</span>
          </button>
        ))}
      </div>

      <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <input type="search" className={inputCls} placeholder="Search order #, client, service, notes…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className={inputCls} value={pay} onChange={(e) => setPay(e.target.value as "" | PaymentState)}>
          <option value="">All payments</option>
          <option value="unpaid">Unpaid</option>
          <option value="partial">Partially paid</option>
          <option value="verifying">Sent, verify</option>
          <option value="paid">Paid</option>
        </select>
        <select className={inputCls} value={svc} onChange={(e) => setSvc(e.target.value)}>
          <option value="">All services</option>
          {[...new Set([...SERVICES, ...orders.flatMap((o) => splitServices(o.service))])].map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>

      <Card className="overflow-hidden">
        {loading ? <Empty>Loading…</Empty> : rows.length === 0 ? (
          <Empty>{orders.length ? "No orders match these filters." : "No orders yet. Click “+ New order” at the top."}</Empty>
        ) : (
          <>
            {/* desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-medium">Order</th><th className="px-3 py-3 font-medium">Client</th><th className="px-3 py-3 font-medium">Service</th>
                    <th className="px-3 py-3 font-medium">Due</th><th className="px-3 py-3 font-medium">Order status</th><th className="px-3 py-3 font-medium">Payment</th>
                    <th className="px-3 py-3 text-right font-medium">Price</th><th className="px-5 py-3 text-right font-medium">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map(({ o, c, m }) => (
                    <tr key={o.id} className="cursor-pointer hover:bg-slate-50" onClick={() => (window.location.href = `/orders/${o.id}`)}>
                      <td className="px-5 py-3"><Link href={`/orders/${o.id}`} className="font-semibold text-brand-700">#{o.order_no}</Link><div className="text-xs text-slate-500">{fmtDate(o.order_date)}</div></td>
                      <td className="px-3 py-3"><div className="font-medium">{c?.name ?? "Unknown"}</div><div className="text-xs text-slate-500">{c?.company}</div></td>
                      <td className="px-3 py-3">{o.service}<div className="max-w-[16rem] truncate text-xs text-slate-500">{o.details}</div></td>
                      <td className={`whitespace-nowrap px-3 py-3 ${isOverdue(o) ? "font-semibold text-rose-600" : ""}`}>{o.due_date ? fmtDate(o.due_date) : <span className="text-slate-400">none</span>}</td>
                      <td className="px-3 py-3"><OrderBadge status={o.status} /></td>
                      <td className="px-3 py-3"><PayBadge state={m.state} /></td>
                      <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">{money(m.price)}</td>
                      <td className={`whitespace-nowrap px-5 py-3 text-right font-semibold tabular-nums ${m.balance > 0 && o.status !== "cancelled" ? "text-rose-600" : "text-slate-400"}`}>{money(m.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* mobile list */}
            <ul className="divide-y divide-slate-100 md:hidden">
              {rows.map(({ o, c, m }) => (
                <li key={o.id}>
                  <Link href={`/orders/${o.id}`} className="block px-4 py-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="truncate font-semibold">{c?.name ?? "Unknown"}</div>
                        <div className="truncate text-xs text-slate-500">#{o.order_no} · {o.service} · {fmtDate(o.order_date)}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold tabular-nums">{money(m.price)}</div>
                        {m.balance > 0 && o.status !== "cancelled" && <div className="text-xs text-rose-600">{money(m.balance)} due</div>}
                      </div>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5"><OrderBadge status={o.status} /><PayBadge state={m.state} />{isOverdue(o) && <span className="text-xs font-semibold text-rose-600">Overdue</span>}</div>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>
    </>
  );
}
