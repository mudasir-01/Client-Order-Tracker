"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { PAYMENT_METHODS } from "@/lib/constants";
import type { Order, Payment, PaymentRecordStatus } from "@/lib/types";
import { money, todayISO } from "@/lib/utils";
import { useData } from "./DataProvider";
import { Button, Field, Modal, inputCls } from "./ui";

export default function PaymentForm({ order, payment, balance, onClose }: { order: Order; payment?: Payment; balance: number; onClose: () => void }) {
  const { refresh } = useData();
  const [f, setF] = useState({
    amount: payment ? String(payment.amount) : balance > 0 ? String(balance) : "",
    method: payment?.method ?? PAYMENT_METHODS[0],
    reference: payment?.reference ?? "",
    status: (payment?.status ?? "received") as PaymentRecordStatus,
    paid_on: payment?.paid_on ?? todayISO(),
    notes: payment?.notes ?? "",
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const amount = Number(f.amount) || 0;
    if (amount <= 0) return setErr("Enter an amount.");
    setBusy(true);
    const body = { ...f, amount, order_id: order.id, reference: f.reference || null, notes: f.notes || null };
    const res = payment
      ? await supabase.from("payments").update(body).eq("id", payment.id)
      : await supabase.from("payments").insert(body);
    setBusy(false);
    if (res.error) return setErr(res.error.message);
    await refresh();
    onClose();
  }

  async function remove() {
    if (!payment) return;
    setBusy(true);
    await supabase.from("payments").delete().eq("id", payment.id);
    await refresh();
    onClose();
  }

  return (
    <Modal title={payment ? "Edit payment" : `Add payment for order #${order.order_no}`} onClose={onClose}>
      <form onSubmit={save} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600 sm:col-span-2">
          Balance due on this order: <b className="text-ink">{money(balance)}</b>
        </div>
        <Field label="Amount (USD) *"><input type="number" min="0" step="0.01" inputMode="decimal" className={inputCls} value={f.amount} onChange={set("amount")} autoFocus /></Field>
        <Field label="Date"><input type="date" className={inputCls} value={f.paid_on} onChange={set("paid_on")} /></Field>
        <Field label="Payment status" className="sm:col-span-2">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {([["received", "Received in my account"], ["pending", "Client sent it, I have to check"]] as [PaymentRecordStatus, string][]).map(([v, l]) => (
              <label key={v} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm ${f.status === v ? "border-brand-500 bg-brand-50 text-brand-700" : "border-slate-200"}`}>
                <input type="radio" className="accent-brand-600" checked={f.status === v} onChange={() => setF({ ...f, status: v })} />
                {l}
              </label>
            ))}
          </div>
        </Field>
        <Field label="Method">
          <select className={inputCls} value={f.method} onChange={set("method")}>
            {[...new Set([...PAYMENT_METHODS, f.method])].map((m) => <option key={m}>{m}</option>)}
          </select>
        </Field>
        <Field label="Transaction ID / ref"><input className={inputCls} value={f.reference} onChange={set("reference")} /></Field>
        <Field label="Notes" className="sm:col-span-2"><input className={inputCls} value={f.notes} onChange={set("notes")} /></Field>
        {err && <p className="text-sm text-rose-600 sm:col-span-2">{err}</p>}
        <div className="flex justify-between gap-2 sm:col-span-2">
          {payment ? <Button type="button" variant="danger" onClick={remove} disabled={busy}>Delete payment</Button> : <span />}
          <div className="flex gap-2">
            <Button type="button" onClick={onClose}>Cancel</Button>
            <Button variant="primary" disabled={busy}>{busy ? "Saving…" : "Save payment"}</Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
