"use client";

import { useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { PAYMENT_METHODS, SERVICES } from "@/lib/constants";
import type { Order, OrderStatus } from "@/lib/types";
import { joinServices, money, orderMoney, splitServices, todayISO } from "@/lib/utils";
import { useData } from "./DataProvider";
import { Button, Field, Modal, PayBadge, inputCls } from "./ui";

type PayMode = "none" | "received" | "pending";

export default function OrderForm({ order, defaultClientId, onClose }: { order?: Order; defaultClientId?: string; onClose: () => void }) {
  const { clients, payments, refresh } = useData();
  const sorted = useMemo(() => [...clients].sort((a, b) => a.name.localeCompare(b.name)), [clients]);
  const [clientId, setClientId] = useState(order?.client_id ?? defaultClientId ?? (sorted[0]?.id || "__new"));
  const [nc, setNc] = useState({ name: "", email: "", phone: "" });
  const [f, setF] = useState({
    details: order?.details ?? "",
    price: order ? String(order.price) : "",
    status: (order?.status ?? "pending") as OrderStatus,
    order_date: order?.order_date ?? todayISO(),
    due_date: order?.due_date ?? "",
    notes: order?.notes ?? "",
  });
  const [services, setServices] = useState<string[]>(order ? splitServices(order.service) : [SERVICES[0]]);
  const toggleService = (s: string) =>
    setServices((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]));
  // first payment (new orders only)
  const [payMode, setPayMode] = useState<PayMode>("none");
  const [pay, setPay] = useState({ amount: "", method: PAYMENT_METHODS[0], reference: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [confirmDel, setConfirmDel] = useState(false);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  const price = Number(f.price) || 0;
  const existing = order ? orderMoney({ ...order, price }, payments) : null;
  const firstAmt = payMode === "none" ? 0 : Number(pay.amount) || 0;
  const received = existing ? existing.received : payMode === "received" ? firstAmt : 0;
  const pendingAmt = existing ? existing.pending : payMode === "pending" ? firstAmt : 0;
  const balance = Math.max(0, price - received);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (services.length === 0) return setErr("Choose at least one service.");
    if (payMode !== "none" && firstAmt <= 0) return setErr("Enter the amount the client paid, or choose “No payment yet”.");
    if (firstAmt > price && price > 0) return setErr("Payment is more than the order price.");
    setBusy(true);
    let cid = clientId;
    if (cid === "__new") {
      if (!nc.name.trim()) { setBusy(false); return setErr("Enter the new client's name."); }
      const r = await supabase.from("clients").insert({ name: nc.name.trim(), email: nc.email || null, phone: nc.phone || null }).select("id").single();
      if (r.error) { setBusy(false); return setErr(r.error.message); }
      cid = r.data.id;
    }
    const body = {
      client_id: cid,
      service: joinServices(SERVICES.filter((s) => services.includes(s)).concat(services.filter((s) => !SERVICES.includes(s)))),
      details: f.details || null,
      price,
      status: f.status,
      order_date: f.order_date || todayISO(),
      due_date: f.due_date || null,
      notes: f.notes || null,
      completed_at: f.status === "completed" ? order?.completed_at ?? todayISO() : null,
    };
    const res = order
      ? await supabase.from("orders").update(body).eq("id", order.id).select("id").single()
      : await supabase.from("orders").insert(body).select("id").single();
    if (res.error) { setBusy(false); return setErr(res.error.message); }
    if (!order && payMode !== "none") {
      const p = await supabase.from("payments").insert({
        order_id: res.data.id,
        amount: firstAmt,
        method: pay.method,
        reference: pay.reference || null,
        status: payMode,
        paid_on: todayISO(),
      });
      if (p.error) { setBusy(false); return setErr("Order saved, but payment failed: " + p.error.message); }
    }
    setBusy(false);
    await refresh();
    onClose();
  }

  async function remove() {
    if (!order) return;
    if (!confirmDel) return setConfirmDel(true);
    setBusy(true);
    const { error } = await supabase.from("orders").delete().eq("id", order.id);
    setBusy(false);
    if (error) return setErr(error.message);
    await refresh();
    onClose();
    window.location.href = "/orders";
  }

  return (
    <Modal title={order ? `Edit order #${order.order_no}` : "New order"} onClose={onClose} wide>
      <form onSubmit={save} className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1fr)_260px]">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Client *" className="sm:col-span-2">
            <select className={inputCls} value={clientId} onChange={(e) => setClientId(e.target.value)}>
              {sorted.map((c) => <option key={c.id} value={c.id}>{c.name}{c.company ? ` (${c.company})` : ""}</option>)}
              <option value="__new">+ Add a new client…</option>
            </select>
          </Field>
          {clientId === "__new" && (
            <div className="grid grid-cols-1 gap-3 rounded-xl bg-slate-50 p-3 sm:col-span-2 sm:grid-cols-3">
              <Field label="New client name *"><input className={inputCls} value={nc.name} onChange={(e) => setNc({ ...nc, name: e.target.value })} /></Field>
              <Field label="Email"><input type="email" className={inputCls} value={nc.email} onChange={(e) => setNc({ ...nc, email: e.target.value })} /></Field>
              <Field label="Phone"><input className={inputCls} value={nc.phone} onChange={(e) => setNc({ ...nc, phone: e.target.value })} /></Field>
            </div>
          )}
          <div className="sm:col-span-2">
            <span className="mb-1 block text-xs font-medium text-slate-500">Services * (choose one or more)</span>
            <div className="flex flex-wrap gap-2">
              {[...new Set([...SERVICES, ...services])].map((s) => {
                const on = services.includes(s);
                return (
                  <button
                    type="button"
                    key={s}
                    onClick={() => toggleService(s)}
                    aria-pressed={on}
                    className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg border px-3 text-sm font-medium transition ${on ? "border-brand-500 bg-brand-50 text-brand-700" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}
                  >
                    <span className={`grid h-4 w-4 place-items-center rounded border text-[10px] ${on ? "border-brand-600 bg-brand-600 text-white" : "border-slate-300"}`}>{on ? "✓" : ""}</span>
                    {s}
                  </button>
                );
              })}
            </div>
          </div>
          <Field label="Order price (USD) *">
            <input type="number" min="0" step="0.01" inputMode="decimal" className={inputCls} value={f.price} onChange={set("price")} required />
          </Field>
          <Field label="Details" className="sm:col-span-2">
            <input className={inputCls} placeholder="e.g. 1,000 skip traced records, Dallas TX" value={f.details} onChange={set("details")} />
          </Field>
          <Field label="Order status">
            <select className={inputCls} value={f.status} onChange={set("status")}>
              <option value="pending">Pending (not started)</option>
              <option value="in_progress">In progress</option>
              <option value="completed">Completed / delivered</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </Field>
          <Field label="Order date"><input type="date" className={inputCls} value={f.order_date} onChange={set("order_date")} /></Field>
          <Field label="Delivery / due date"><input type="date" className={inputCls} value={f.due_date} onChange={set("due_date")} /></Field>

          {!order && (
            <div className="rounded-xl border border-slate-200 p-4 sm:col-span-2">
              <div className="mb-3 text-sm font-semibold">Payment from client</div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {([
                  ["none", "No payment yet"],
                  ["received", "Received in my account"],
                  ["pending", "Client sent it, I have to check"],
                ] as [PayMode, string][]).map(([v, l]) => (
                  <label key={v} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm ${payMode === v ? "border-brand-500 bg-brand-50 text-brand-700" : "border-slate-200"}`}>
                    <input type="radio" name="paymode" className="accent-brand-600" checked={payMode === v} onChange={() => setPayMode(v)} />
                    {l}
                  </label>
                ))}
              </div>
              {payMode !== "none" && (
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <Field label="Amount (USD) *">
                    <input type="number" min="0" step="0.01" inputMode="decimal" className={inputCls} value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} />
                  </Field>
                  <Field label="Method">
                    <select className={inputCls} value={pay.method} onChange={(e) => setPay({ ...pay, method: e.target.value })}>
                      {PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}
                    </select>
                  </Field>
                  <Field label="Transaction ID / ref"><input className={inputCls} value={pay.reference} onChange={(e) => setPay({ ...pay, reference: e.target.value })} /></Field>
                  {price > 0 && (
                    <div className="flex gap-2 sm:col-span-3">
                      <button type="button" onClick={() => setPay({ ...pay, amount: String(price) })} className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium hover:bg-slate-200">Full {money(price)}</button>
                      <button type="button" onClick={() => setPay({ ...pay, amount: String(Math.round(price * 50) / 100) })} className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium hover:bg-slate-200">50% advance</button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <Field label="Notes" className="sm:col-span-2"><textarea rows={2} className={inputCls} value={f.notes} onChange={set("notes")} /></Field>
        </div>

        {/* Live summary */}
        <aside className="h-fit rounded-xl bg-side p-5 text-white md:sticky md:top-4">
          <div className="text-xs text-slate-400">Order total</div>
          <div className="font-display text-3xl font-semibold">{money(price)}</div>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-slate-400">Received</dt><dd className="text-emerald-400">{money(received)}</dd></div>
            {pendingAmt > 0 && <div className="flex justify-between"><dt className="text-slate-400">Sent, to verify</dt><dd className="text-violet-300">{money(pendingAmt)}</dd></div>}
            <div className="flex justify-between border-t border-white/10 pt-2 font-semibold"><dt>Balance due</dt><dd className={balance > 0 ? "text-amber-300" : "text-emerald-400"}>{money(balance)}</dd></div>
          </dl>
          {existing && (
            <p className="mt-4 text-xs text-slate-400">Add or confirm payments on the order page.</p>
          )}
          <div className="mt-4">
            <PayBadge state={price <= 0 ? "none" : received >= price ? "paid" : pendingAmt > 0 ? "verifying" : received > 0 ? "partial" : "unpaid"} />
          </div>
        </aside>

        {err && <p className="text-sm text-rose-600 md:col-span-2">{err}</p>}
        <div className="flex flex-wrap justify-between gap-2 md:col-span-2">
          {order ? <Button type="button" variant="danger" onClick={remove} disabled={busy}>{confirmDel ? "Click again to delete order" : "Delete order"}</Button> : <span />}
          <div className="flex gap-2">
            <Button type="button" onClick={onClose}>Cancel</Button>
            <Button variant="primary" disabled={busy}>{busy ? "Saving…" : order ? "Save changes" : "Create order"}</Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
