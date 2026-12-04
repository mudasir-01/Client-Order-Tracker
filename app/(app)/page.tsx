"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useData } from "@/components/DataProvider";
import { Card, Empty, OrderBadge, PageHeader, PayBadge, Stat } from "@/components/ui";
import { SERVICE_COLORS, SERVICES } from "@/lib/constants";
import { fmtDate, isOverdue, money, monthLabel, orderMoney, splitServices, todayISO } from "@/lib/utils";

export default function Dashboard() {
  const { clients, orders, payments, loading, error } = useData();
  const today = todayISO();
  const ym = today.slice(0, 7);

  const d = useMemo(() => {
    const active = orders.filter((o) => o.status !== "cancelled");
    const received = payments.filter((p) => p.status === "received");
    const totalReceived = received.reduce((a, p) => a + p.amount, 0);
    const monthReceived = received.filter((p) => p.paid_on.startsWith(ym)).reduce((a, p) => a + p.amount, 0);
    const toCollect = active.reduce((a, o) => a + orderMoney(o, payments).balance, 0);
    const verify = payments.filter((p) => p.status === "pending");
    const pending = orders.filter((o) => o.status === "pending").length;
    const inProg = orders.filter((o) => o.status === "in_progress").length;
    const monthOrders = active.filter((o) => o.order_date.startsWith(ym));

    // last 6 months booked value by service
    const months: string[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const x = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push(`${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}`);
    }
    const svc = (s: string) => (SERVICES.includes(s) ? s : "Other");
    // An order with several services counts its price split equally between them.
    const shares = (o: { service: string; price: number }) => {
      const list = splitServices(o.service).map(svc);
      const n = list.length || 1;
      return (list.length ? list : ["Other"]).map((s) => ({ s, v: o.price / n }));
    };
    const chart = months.map((m) => {
      const by: Record<string, number> = {};
      active.filter((o) => o.order_date.startsWith(m)).forEach((o) => shares(o).forEach((x) => (by[x.s] = (by[x.s] || 0) + x.v)));
      return { m, by, total: Object.values(by).reduce((a, b) => a + b, 0) };
    });
    const max = Math.max(1, ...chart.map((c) => c.total));

    const bySvc = SERVICES.map((s) => ({ s, v: active.reduce((a, o) => a + shares(o).filter((x) => x.s === s).reduce((b, x) => b + x.v, 0), 0) }))
      .filter((x) => x.v > 0)
      .sort((a, b) => b.v - a.v);

    // follow-ups
    type Item = { date: string; title: string; sub: string; href: string; kind: "due" | "collect" | "client" | "verify" };
    const items: Item[] = [];
    const cname = (id: string) => clients.find((c) => c.id === id)?.name ?? "Unknown";
    orders.forEach((o) => {
      if (o.due_date && (o.status === "pending" || o.status === "in_progress"))
        items.push({ date: o.due_date, title: cname(o.client_id), sub: `${o.service} delivery due`, href: `/orders/${o.id}`, kind: "due" });
      const mny = orderMoney(o, payments);
      if (o.status === "completed" && mny.balance > 0 && mny.state !== "verifying")
        items.push({ date: o.completed_at ?? o.due_date ?? o.order_date, title: cname(o.client_id), sub: `Collect ${money(mny.balance)} for ${o.service}`, href: `/orders/${o.id}`, kind: "collect" });
    });
    verify.forEach((p) => {
      const o = orders.find((x) => x.id === p.order_id);
      if (o) items.push({ date: p.paid_on, title: cname(o.client_id), sub: `Check ${money(p.amount)} via ${p.method ?? "payment"}`, href: `/orders/${o.id}`, kind: "verify" });
    });
    clients.forEach((c) => {
      if (c.follow_up) items.push({ date: c.follow_up, title: c.name, sub: `Follow up${c.follow_up_note ? `: ${c.follow_up_note}` : ""}`, href: `/clients/${c.id}`, kind: "client" });
    });
    items.sort((a, b) => a.date.localeCompare(b.date));

    return { totalReceived, monthReceived, toCollect, verify, pending, inProg, monthOrders, chart, max, bySvc, items };
  }, [orders, payments, clients, ym]);

  if (loading) return <div className="py-20 text-center text-slate-500">Loading your data…</div>;
  if (error) return <div className="rounded-xl bg-rose-50 p-4 text-rose-700">Could not load data: {error}. Did you run supabase/schema.sql?</div>;

  const best = d.chart.reduce((a, b) => (b.total > a.total ? b : a), d.chart[0]);
  const verifyAmt = d.verify.reduce((a, p) => a + p.amount, 0);
  const cname = (id: string) => clients.find((c) => c.id === id)?.name ?? "Unknown";

  return (
    <>
      <PageHeader title="Dashboard" sub={new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })} />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat label="Received this month" value={money(d.monthReceived)} sub={`${money(d.totalReceived)} all time`} tone="green" />
        <Stat label="Still to collect" value={money(d.toCollect)} sub="Unpaid balance on orders" tone={d.toCollect > 0 ? "red" : undefined} />
        <Stat label="Payments to verify" value={money(verifyAmt)} sub={`${d.verify.length} payment${d.verify.length === 1 ? "" : "s"} sent by clients`} tone={d.verify.length ? "violet" : undefined} />
        <Stat label="Open orders" value={String(d.pending + d.inProg)} sub={`${d.pending} pending · ${d.inProg} in progress`} tone={d.pending ? "amber" : undefined} />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card className="p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-lg font-semibold">
              {best.total > 0 ? `Best month: ${monthLabel(best.m)} at ${money(best.total)}` : "Orders booked by month"}
            </h2>
            <span className="text-xs text-slate-500">{d.monthOrders.length} orders this month</span>
          </div>
          <div className="mt-6 grid h-56 grid-cols-6 items-end gap-2 border-b border-slate-200 sm:gap-4">
            {d.chart.map((c) => (
              <div key={c.m} className="flex h-full flex-col justify-end">
                <div className="mb-1 text-center text-[11px] text-slate-500">{c.total ? money(c.total) : ""}</div>
                <div className="flex flex-col-reverse overflow-hidden rounded-t-md" style={{ height: `${(c.total / d.max) * 85}%` }}>
                  {SERVICES.filter((s) => c.by[s]).map((s) => (
                    <div key={s} title={`${s}: ${money(c.by[s])}`} style={{ height: `${(c.by[s] / c.total) * 100}%`, background: SERVICE_COLORS[s] }} />
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-2 grid grid-cols-6 gap-2 text-center text-xs text-slate-500 sm:gap-4">
            {d.chart.map((c) => <div key={c.m}>{monthLabel(c.m)}</div>)}
          </div>
          {d.bySvc.length > 0 && (
            <div className="mt-6 space-y-2.5">
              <div className="text-xs font-medium text-slate-500">All-time by service <span className="font-normal">(orders with 2 services are split equally)</span></div>
              {d.bySvc.map((x) => (
                <div key={x.s} className="grid grid-cols-[8.5rem_minmax(0,1fr)_auto] items-center gap-3 text-sm">
                  <span className="truncate">{x.s}</span>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full" style={{ width: `${(x.v / d.bySvc[0].v) * 100}%`, background: SERVICE_COLORS[x.s] }} />
                  </div>
                  <span className="tabular-nums text-slate-700">{money(x.v)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="font-display text-lg font-semibold">To do</h2>
          <p className="text-xs text-slate-500">Due orders, payments to check, money to collect, follow-ups</p>
          {d.items.length === 0 ? (
            <Empty>Nothing pending. Nice.</Empty>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {d.items.slice(0, 10).map((it, i) => {
                const od = it.date < today, td = it.date === today;
                return (
                  <li key={i}>
                    <Link href={it.href} className="flex items-center gap-3 py-3 hover:bg-slate-50">
                      <span className={`w-[4.5rem] shrink-0 rounded-md px-2 py-1 text-center text-xs font-semibold ${it.kind === "verify" ? "bg-violet-50 text-violet-700" : od ? "bg-rose-50 text-rose-700" : td ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600"}`}>
                        {it.kind === "verify" ? "Verify" : od ? "Overdue" : td ? "Today" : fmtDate(it.date)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{it.title}</span>
                        <span className="block truncate text-xs text-slate-500">{it.sub}{od && it.kind !== "verify" ? ` · ${fmtDate(it.date)}` : ""}</span>
                      </span>
                      <span className="text-slate-300">›</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <Card className="mt-4 overflow-hidden">
        <div className="flex items-center justify-between px-5 pt-5">
          <h2 className="font-display text-lg font-semibold">Recent orders</h2>
          <Link href="/orders" className="text-sm font-medium text-brand-600 hover:underline">View all</Link>
        </div>
        {orders.length === 0 ? (
          <Empty>No orders yet. Click “+ New order” at the top, or import your spreadsheet.</Empty>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs text-slate-500">
                <tr><th className="px-5 py-2 font-medium">Order</th><th className="px-3 py-2 font-medium">Client</th><th className="hidden px-3 py-2 font-medium sm:table-cell">Service</th><th className="px-3 py-2 font-medium">Status</th><th className="px-3 py-2 font-medium">Payment</th><th className="px-5 py-2 text-right font-medium">Amount</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.slice(0, 6).map((o) => {
                  const m = orderMoney(o, payments);
                  return (
                    <tr key={o.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3"><Link href={`/orders/${o.id}`} className="font-semibold text-brand-700">#{o.order_no}</Link><div className="text-xs text-slate-500">{fmtDate(o.order_date)}</div></td>
                      <td className="px-3 py-3 font-medium">{cname(o.client_id)}</td>
                      <td className="hidden px-3 py-3 sm:table-cell">{o.service}</td>
                      <td className="px-3 py-3"><OrderBadge status={o.status} />{isOverdue(o) && <div className="mt-1 text-xs font-medium text-rose-600">Overdue</div>}</td>
                      <td className="px-3 py-3"><PayBadge state={m.state} /></td>
                      <td className="whitespace-nowrap px-5 py-3 text-right tabular-nums">{money(o.price)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
