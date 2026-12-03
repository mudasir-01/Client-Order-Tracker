"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useData } from "@/components/DataProvider";
import OrderForm from "@/components/OrderForm";
import PaymentForm from "@/components/PaymentForm";
import { Badge, Button, Card, Empty, OrderBadge, PayBadge } from "@/components/ui";
import { supabase } from "@/lib/supabase";
import type { OrderStatus, Payment } from "@/lib/types";
import { fmtDate, isOverdue, money, orderMoney, todayISO } from "@/lib/utils";

const FLOW: { v: OrderStatus; l: string }[] = [
  { v: "pending", l: "Pending" },
  { v: "in_progress", l: "In progress" },
  { v: "completed", l: "Completed" },
];

export default function OrderPage() {
  const { id } = useParams<{ id: string }>();
  const { orders, clients, payments, refresh, loading } = useData();
  const [edit, setEdit] = useState(false);
  const [payForm, setPayForm] = useState<Payment | "new" | null>(null);
  const [busy, setBusy] = useState(false);

  const o = orders.find((x) => x.id === id);
  if (loading) return <Empty>Loading…</Empty>;
  if (!o) return <Empty>Order not found. <Link href="/orders" className="text-brand-600">Back to orders</Link></Empty>;
  const c = clients.find((x) => x.id === o.client_id);
  const m = orderMoney(o, payments);
  const ps = payments.filter((p) => p.order_id === o.id);

  async function setStatus(s: OrderStatus) {
    if (!o) return;
    setBusy(true);
    await supabase.from("orders").update({ status: s, completed_at: s === "completed" ? o.completed_at ?? todayISO() : null }).eq("id", o.id);
    await refresh();
    setBusy(false);
  }
  async function confirmPayment(p: Payment) {
    setBusy(true);
    await supabase.from("payments").update({ status: "received" }).eq("id", p.id);
    await refresh();
    setBusy(false);
  }

  const step = FLOW.findIndex((f) => f.v === o.status);

  return (
    <>
      <div className="mb-4 text-sm"><Link href="/orders" className="text-slate-500 hover:text-ink">← Orders</Link></div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">Order #{o.order_no}</h1>
            <OrderBadge status={o.status} />
            <PayBadge state={m.state} />
            {isOverdue(o) && <Badge cls="bg-rose-50 text-rose-700 ring-rose-200">Overdue</Badge>}
          </div>
          <p className="mt-1 text-sm text-slate-500">{o.service} for {c ? <Link href={`/clients/${c.id}`} className="font-medium text-brand-700 hover:underline">{c.name}</Link> : "Unknown"} · ordered {fmtDate(o.order_date)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setEdit(true)}>Edit order</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          {/* Order status */}
          <Card className="p-5">
            <h2 className="font-display text-base font-semibold">Order status</h2>
            <p className="text-xs text-slate-500">Where the work stands. This is separate from payment.</p>
            {o.status === "cancelled" ? (
              <div className="mt-4 flex items-center justify-between rounded-lg bg-slate-50 p-3 text-sm">This order is cancelled.<Button onClick={() => setStatus("pending")} disabled={busy}>Re-open</Button></div>
            ) : (
              <>
                <div className="mt-4 grid grid-cols-3 gap-2">
                  {FLOW.map((f, i) => (
                    <button key={f.v} disabled={busy} onClick={() => setStatus(f.v)}
                      className={`rounded-lg border px-2 py-3 text-sm font-medium transition ${i <= step ? "border-brand-500 bg-brand-50 text-brand-700" : "border-slate-200 text-slate-500 hover:bg-slate-50"}`}>
                      <div className={`mx-auto mb-1 grid h-6 w-6 place-items-center rounded-full text-xs ${i <= step ? "bg-brand-600 text-white" : "bg-slate-200"}`}>{i < step || o.status === "completed" ? "✓" : i + 1}</div>
                      {f.l}
                    </button>
                  ))}
                </div>
                <button onClick={() => setStatus("cancelled")} disabled={busy} className="mt-3 text-xs text-slate-400 hover:text-rose-600">Cancel this order</button>
              </>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="mb-3 font-display text-base font-semibold">Details</h2>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <dt className="text-slate-500">Service</dt><dd>{o.service}</dd>
              <dt className="text-slate-500">Details</dt><dd>{o.details || "—"}</dd>
              <dt className="text-slate-500">Order date</dt><dd>{fmtDate(o.order_date)}</dd>
              <dt className="text-slate-500">Due date</dt><dd className={isOverdue(o) ? "font-semibold text-rose-600" : ""}>{o.due_date ? fmtDate(o.due_date) : "—"}</dd>
              {o.completed_at && <><dt className="text-slate-500">Completed</dt><dd>{fmtDate(o.completed_at)}</dd></>}
              {c && <><dt className="text-slate-500">Client contact</dt><dd className="break-words">{[c.email, c.phone].filter(Boolean).join(" · ") || "—"}</dd></>}
            </dl>
            {o.notes && <p className="mt-4 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-sm">{o.notes}</p>}
          </Card>
        </div>

        {/* Payment */}
        <Card className="overflow-hidden">
          <div className="bg-side p-5 text-white">
            <div className="text-xs text-slate-400">Order total</div>
            <div className="font-display text-3xl font-semibold">{money(m.price)}</div>
            <div className="mt-4 grid grid-cols-3 gap-2 text-sm">
              <div><div className="text-xs text-slate-400">Received</div><div className="font-semibold text-emerald-400">{money(m.received)}</div></div>
              <div><div className="text-xs text-slate-400">To verify</div><div className="font-semibold text-violet-300">{money(m.pending)}</div></div>
              <div><div className="text-xs text-slate-400">Balance</div><div className={`font-semibold ${m.balance ? "text-amber-300" : "text-emerald-400"}`}>{money(m.balance)}</div></div>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
              <div className="h-full bg-emerald-400" style={{ width: `${m.price ? Math.min(100, (m.received / m.price) * 100) : 0}%` }} />
            </div>
          </div>
          <div className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold">Payments</h2>
              <Button variant="primary" onClick={() => setPayForm("new")}>+ Add payment</Button>
            </div>
            {ps.length === 0 ? <p className="py-6 text-center text-sm text-slate-500">No payments yet.</p> : (
              <ul className="divide-y divide-slate-100">
                {ps.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 py-3">
                    <div className="min-w-0 flex-1 cursor-pointer" onClick={() => setPayForm(p)}>
                      <div className="font-semibold tabular-nums">{money(p.amount)}</div>
                      <div className="truncate text-xs text-slate-500">{fmtDate(p.paid_on)} · {p.method}{p.reference ? ` · ${p.reference}` : ""}</div>
                    </div>
                    {p.status === "pending" ? (
                      <button disabled={busy} onClick={() => confirmPayment(p)} className="rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-700">Confirm received</button>
                    ) : (
                      <Badge cls="bg-emerald-50 text-emerald-700 ring-emerald-200">Received</Badge>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
      </div>

      {edit && <OrderForm order={o} onClose={() => setEdit(false)} />}
      {payForm && <PaymentForm order={o} payment={payForm === "new" ? undefined : payForm} balance={m.balance} onClose={() => setPayForm(null)} />}
    </>
  );
}
