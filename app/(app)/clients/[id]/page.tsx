"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import ClientForm from "@/components/ClientForm";
import { useData } from "@/components/DataProvider";
import OrderForm from "@/components/OrderForm";
import { Badge, Button, Card, Empty, OrderBadge, PayBadge, Stat } from "@/components/ui";
import { fmtDate, money, orderMoney, todayISO } from "@/lib/utils";

export default function ClientPage() {
  const { id } = useParams<{ id: string }>();
  const { clients, orders, payments, loading } = useData();
  const [edit, setEdit] = useState(false);
  const [newOrder, setNewOrder] = useState(false);
  const c = clients.find((x) => x.id === id);
  if (loading) return <Empty>Loading…</Empty>;
  if (!c) return <Empty>Client not found. <Link href="/clients" className="text-brand-600">Back</Link></Empty>;

  const os = orders.filter((o) => o.client_id === c.id);
  const act = os.filter((o) => o.status !== "cancelled");
  const total = act.reduce((a, o) => a + o.price, 0);
  const rec = act.reduce((a, o) => a + orderMoney(o, payments).received, 0);
  const owes = act.reduce((a, o) => a + orderMoney(o, payments).balance, 0);

  return (
    <>
      <div className="mb-4 text-sm"><Link href="/clients" className="text-slate-500 hover:text-ink">← Clients</Link></div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">{c.name}</h1>
            <Badge cls={c.client_type === "returning" ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-blue-50 text-blue-700 ring-blue-200"}>{c.client_type === "returning" ? "Returning" : "New"}</Badge>
          </div>
          <p className="mt-1 text-sm text-slate-500">{[c.company, c.source && `via ${c.source}`, `client since ${fmtDate(c.created_at.slice(0, 10))}`].filter(Boolean).join(" · ")}</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setEdit(true)}>Edit</Button>
          <Button variant="primary" onClick={() => setNewOrder(true)}>+ Order</Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Orders" value={String(os.length)} />
        <Stat label="Total business" value={money(total)} />
        <Stat label="Received" value={money(rec)} tone="green" />
        <Stat label="Owes you" value={money(owes)} tone={owes ? "red" : undefined} />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <Card className="h-fit p-5">
          <h2 className="mb-3 font-display text-base font-semibold">Contact</h2>
          <dl className="space-y-2 text-sm">
            <div><dt className="text-xs text-slate-500">Email</dt><dd className="break-words">{c.email ? <a href={`mailto:${c.email}`} className="text-brand-700 hover:underline">{c.email}</a> : "—"}</dd></div>
            <div><dt className="text-xs text-slate-500">Phone</dt><dd>{c.phone ? <a href={`tel:${c.phone}`} className="text-brand-700 hover:underline">{c.phone}</a> : "—"}</dd></div>
            {c.follow_up && (
              <div><dt className="text-xs text-slate-500">Next follow-up</dt><dd className={c.follow_up < todayISO() ? "font-semibold text-rose-600" : ""}>{fmtDate(c.follow_up)}{c.follow_up_note ? `: ${c.follow_up_note}` : ""}</dd></div>
            )}
          </dl>
          {c.notes && <p className="mt-4 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-sm">{c.notes}</p>}
        </Card>

        <Card className="overflow-hidden">
          <h2 className="px-5 pt-5 font-display text-base font-semibold">Order history</h2>
          {os.length === 0 ? <Empty>No orders yet.</Empty> : (
            <ul className="mt-2 divide-y divide-slate-100">
              {os.map((o) => {
                const m = orderMoney(o, payments);
                return (
                  <li key={o.id}>
                    <Link href={`/orders/${o.id}`} className="flex flex-wrap items-center gap-3 px-5 py-3 hover:bg-slate-50">
                      <div className="min-w-0 flex-1">
                        <div className="font-medium">#{o.order_no} · {o.service}</div>
                        <div className="truncate text-xs text-slate-500">{fmtDate(o.order_date)}{o.details ? ` · ${o.details}` : ""}</div>
                      </div>
                      <OrderBadge status={o.status} />
                      <PayBadge state={m.state} />
                      <div className="w-20 text-right font-semibold tabular-nums">{money(o.price)}</div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      {edit && <ClientForm client={c} onClose={() => setEdit(false)} />}
      {newOrder && <OrderForm defaultClientId={c.id} onClose={() => setNewOrder(false)} />}
    </>
  );
}
