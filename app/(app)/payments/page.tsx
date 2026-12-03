"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useData } from "@/components/DataProvider";
import { Badge, Card, Empty, PageHeader, Stat } from "@/components/ui";
import { supabase } from "@/lib/supabase";
import { fmtDate, money, todayISO } from "@/lib/utils";

export default function PaymentsPage() {
  const { payments, orders, clients, refresh, loading } = useData();
  const [tab, setTab] = useState<"all" | "pending" | "received">("all");
  const [busy, setBusy] = useState<string | null>(null);
  const ym = todayISO().slice(0, 7);

  const info = (orderId: string) => {
    const o = orders.find((x) => x.id === orderId);
    const c = o ? clients.find((x) => x.id === o.client_id) : undefined;
    return { o, c };
  };

  const rows = useMemo(() => payments.filter((p) => tab === "all" || p.status === tab), [payments, tab]);
  const pending = payments.filter((p) => p.status === "pending");
  const monthRec = payments.filter((p) => p.status === "received" && p.paid_on.startsWith(ym)).reduce((a, p) => a + p.amount, 0);
  const allRec = payments.filter((p) => p.status === "received").reduce((a, p) => a + p.amount, 0);

  async function confirm(id: string) {
    setBusy(id);
    await supabase.from("payments").update({ status: "received" }).eq("id", id);
    await refresh();
    setBusy(null);
  }

  return (
    <>
      <PageHeader title="Payments" sub="Every payment from every client, in one place" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="Received this month" value={money(monthRec)} tone="green" />
        <Stat label="Received all time" value={money(allRec)} />
        <Stat label="Waiting for you to verify" value={money(pending.reduce((a, p) => a + p.amount, 0))} sub={`${pending.length} payment${pending.length === 1 ? "" : "s"}`} tone={pending.length ? "violet" : undefined} />
      </div>

      <div className="my-4 inline-flex gap-1 rounded-xl bg-white p-1 ring-1 ring-slate-200">
        {(["all", "pending", "received"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`rounded-lg px-3 py-2 text-sm font-medium ${tab === t ? "bg-side text-white" : "text-slate-600 hover:bg-slate-100"}`}>
            {t === "all" ? "All" : t === "pending" ? `To verify (${pending.length})` : "Received"}
          </button>
        ))}
      </div>

      <Card className="overflow-hidden">
        {loading ? <Empty>Loading…</Empty> : rows.length === 0 ? <Empty>No payments here yet. Add payments from an order page.</Empty> : (
          <ul className="divide-y divide-slate-100">
            {rows.map((p) => {
              const { o, c } = info(p.order_id);
              return (
                <li key={p.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                  <div className="w-24 font-display text-lg font-semibold tabular-nums">{money(p.amount)}</div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{c?.name ?? "Unknown"} {o && <Link href={`/orders/${o.id}`} className="text-sm font-normal text-brand-700 hover:underline">#{o.order_no} {o.service}</Link>}</div>
                    <div className="truncate text-xs text-slate-500">{fmtDate(p.paid_on)} · {p.method}{p.reference ? ` · ref ${p.reference}` : ""}</div>
                  </div>
                  {p.status === "pending" ? (
                    <button disabled={busy === p.id} onClick={() => confirm(p.id)} className="rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white hover:bg-violet-700 disabled:opacity-60">
                      {busy === p.id ? "Saving…" : "Confirm received"}
                    </button>
                  ) : (
                    <Badge cls="bg-emerald-50 text-emerald-700 ring-emerald-200">Received</Badge>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </>
  );
}
