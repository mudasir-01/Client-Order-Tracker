"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Client, ClientType } from "@/lib/types";
import { useData } from "./DataProvider";
import { Button, Field, Modal, inputCls } from "./ui";

export default function ClientForm({ client, onClose, onSaved }: { client?: Client; onClose: () => void; onSaved?: (id: string) => void }) {
  const { refresh, orders } = useData();
  const [f, setF] = useState({
    name: client?.name ?? "",
    email: client?.email ?? "",
    phone: client?.phone ?? "",
    company: client?.company ?? "",
    source: client?.source ?? "",
    client_type: (client?.client_type ?? "new") as ClientType,
    follow_up: client?.follow_up ?? "",
    follow_up_note: client?.follow_up_note ?? "",
    notes: client?.notes ?? "",
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [confirmDel, setConfirmDel] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!f.name.trim()) return;
    setBusy(true);
    const body = { ...f, name: f.name.trim(), follow_up: f.follow_up || null };
    const res = client
      ? await supabase.from("clients").update(body).eq("id", client.id).select("id").single()
      : await supabase.from("clients").insert(body).select("id").single();
    setBusy(false);
    if (res.error) return setErr(res.error.message);
    await refresh();
    onSaved?.(res.data.id);
    onClose();
  }

  async function remove() {
    if (!client) return;
    if (!confirmDel) return setConfirmDel(true);
    setBusy(true);
    const { error } = await supabase.from("clients").delete().eq("id", client.id);
    setBusy(false);
    if (error) return setErr(error.message);
    await refresh();
    onClose();
    window.location.href = "/clients";
  }

  const n = client ? orders.filter((o) => o.client_id === client.id).length : 0;

  return (
    <Modal title={client ? "Edit client" : "New client"} onClose={onClose}>
      <form onSubmit={save} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Name *" className="sm:col-span-2"><input className={inputCls} value={f.name} onChange={set("name")} required autoFocus /></Field>
        <Field label="Email"><input type="email" className={inputCls} value={f.email} onChange={set("email")} /></Field>
        <Field label="Phone / WhatsApp"><input type="tel" className={inputCls} value={f.phone} onChange={set("phone")} /></Field>
        <Field label="Company / brokerage"><input className={inputCls} value={f.company} onChange={set("company")} /></Field>
        <Field label="Found via"><input className={inputCls} placeholder="Upwork, Fiverr, referral…" value={f.source} onChange={set("source")} /></Field>
        <Field label="Client type">
          <select className={inputCls} value={f.client_type} onChange={set("client_type")}>
            <option value="new">New client</option>
            <option value="returning">Returning / old client</option>
          </select>
        </Field>
        <Field label="Next follow-up date"><input type="date" className={inputCls} value={f.follow_up} onChange={set("follow_up")} /></Field>
        <Field label="Follow-up about" className="sm:col-span-2"><input className={inputCls} placeholder="Ask about next month's list" value={f.follow_up_note} onChange={set("follow_up_note")} /></Field>
        <Field label="Notes" className="sm:col-span-2"><textarea rows={3} className={inputCls} placeholder="Time zone, CRM they use, list criteria…" value={f.notes} onChange={set("notes")} /></Field>
        {err && <p className="text-sm text-rose-600 sm:col-span-2">{err}</p>}
        <div className="flex flex-wrap justify-between gap-2 sm:col-span-2">
          {client ? (
            <Button type="button" variant="danger" onClick={remove} disabled={busy}>
              {confirmDel ? (n ? `Delete client + ${n} order${n > 1 ? "s" : ""}?` : "Click again to delete") : "Delete"}
            </Button>
          ) : <span />}
          <div className="flex gap-2">
            <Button type="button" onClick={onClose}>Cancel</Button>
            <Button variant="primary" disabled={busy}>{busy ? "Saving…" : "Save client"}</Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
