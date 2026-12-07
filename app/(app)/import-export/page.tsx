"use client";

import { useState } from "react";
import { useData } from "@/components/DataProvider";
import { Button, Card, PageHeader } from "@/components/ui";
import { SERVICES } from "@/lib/constants";
import { supabase } from "@/lib/supabase";
import type { OrderStatus } from "@/lib/types";
import { downloadFile, joinServices, money, normDate, orderMoney, parseAmount, parseCSV, toCSV, todayISO } from "@/lib/utils";

const COLS: Record<string, string[]> = {
  name: ["name", "client", "client name", "customer"],
  email: ["email", "e-mail", "mail"],
  phone: ["phone", "number", "phone number", "mobile", "whatsapp", "contact"],
  company: ["company", "brokerage", "business"],
  service: ["service", "services", "work", "task"],
  price: ["price", "amount", "rate", "total", "fee"],
  paid: ["paid", "amount paid", "received"],
  payment: ["payment", "payment status"],
  orderDate: ["order date", "date", "ordered", "start date"],
  dueDate: ["due date", "due", "deadline", "delivery date"],
  status: ["status", "order status"],
  notes: ["notes", "note", "comments", "remarks"],
};

interface Row { name: string; email: string; phone: string; company: string; service: string; price: number; paid: number; orderDate: string | null; dueDate: string | null; status: string; notes: string }

function matchSvc(s: string) {
  const l = s.toLowerCase();
  if (!l) return "Other";
  if (l.includes("lead")) return "Lead Generation";
  if (l.includes("skip")) return "Skip Tracing";
  if (l.includes("cold") || l.includes("call")) return "Cold Calling";
  if (l.includes("appoint") || l.includes("setting")) return "Appointment Setting";
  return SERVICES.find((x) => x.toLowerCase() === l) ?? s.replace(/\b\w/g, (c) => c.toUpperCase());
}
// "Lead gen + cold calling", "Lead Gen / Cold Calling", "lead gen & calling" → both services
function matchServices(s: string) {
  const parts = s.split(/\s*(?:\+|\/|&|,|\band\b)\s*/i).map((x) => x.trim()).filter(Boolean);
  return joinServices([...new Set((parts.length ? parts : [""]).map(matchSvc))]);
}
function matchStatus(s: string): OrderStatus {
  const l = s.toLowerCase();
  if (/complet|done|deliver/.test(l)) return "completed";
  if (/progress|working|running/.test(l)) return "in_progress";
  if (/cancel/.test(l)) return "cancelled";
  return "pending";
}

export default function ImportExport() {
  const { clients, orders, payments, refresh } = useData();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [matched, setMatched] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState("");

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setMsg("");
    const data = parseCSV(await file.text());
    if (data.length < 2) return setMsg("That file looks empty.");
    const head = data[0].map((h) => h.trim().toLowerCase());
    const map: Record<string, number> = {};
    for (const k in COLS) {
      const i = head.findIndex((h) => COLS[k].includes(h));
      if (i >= 0) map[k] = i;
    }
    if (map.name === undefined) return setMsg("No “Name” column found. Rename the client name column to Name and try again.");
    const g = (r: string[], k: string) => (map[k] !== undefined ? (r[map[k]] ?? "").trim() : "");
    const out = data.slice(1).map((r) => {
      const price = parseAmount(g(r, "price"));
      let paid = parseAmount(g(r, "paid"));
      const pm = g(r, "payment").toLowerCase();
      if (pm.startsWith("paid") || pm === "yes") paid = price;
      return { name: g(r, "name"), email: g(r, "email"), phone: g(r, "phone"), company: g(r, "company"), service: g(r, "service"), price, paid: Math.min(paid, price), orderDate: normDate(g(r, "orderDate")), dueDate: normDate(g(r, "dueDate")), status: g(r, "status"), notes: g(r, "notes") };
    }).filter((x) => x.name);
    setMatched(Object.keys(map).join(", "));
    setRows(out);
  }

  async function runImport() {
    if (!rows) return;
    setBusy("import");
    const key = (n: string, e: string) => (e ? e.toLowerCase() : n.toLowerCase());
    const idx = new Map<string, string>();
    clients.forEach((c) => { idx.set(key(c.name, c.email ?? ""), c.id); idx.set(c.name.toLowerCase(), c.id); });
    let nc = 0, no = 0;
    for (let i = 0; i < rows.length; i++) {
      const x = rows[i];
      setMsg(`Importing ${i + 1} of ${rows.length}…`);
      let cid = idx.get(key(x.name, x.email)) ?? idx.get(x.name.toLowerCase());
      if (!cid) {
        const r = await supabase.from("clients").insert({ name: x.name, email: x.email || null, phone: x.phone || null, company: x.company || null, client_type: "returning" }).select("id").single();
        if (r.error) { setMsg("Stopped: " + r.error.message); break; }
        cid = r.data.id as string;
        idx.set(key(x.name, x.email), cid); idx.set(x.name.toLowerCase(), cid);
        nc++;
      }
      if (x.service || x.price) {
        const st = matchStatus(x.status);
        const r = await supabase.from("orders").insert({ client_id: cid, service: matchServices(x.service), price: x.price, status: st, order_date: x.orderDate ?? todayISO(), due_date: x.dueDate, completed_at: st === "completed" ? x.dueDate ?? x.orderDate ?? todayISO() : null, notes: x.notes || null }).select("id").single();
        if (r.error) { setMsg("Stopped: " + r.error.message); break; }
        if (x.paid > 0) await supabase.from("payments").insert({ order_id: r.data.id, amount: x.paid, status: "received", paid_on: x.orderDate ?? todayISO(), method: "Other", notes: "Imported" });
        no++;
      }
    }
    await refresh();
    setBusy("");
    setRows(null);
    setMsg(`Done. Imported ${nc} new client${nc === 1 ? "" : "s"} and ${no} order${no === 1 ? "" : "s"}.`);
  }

  const cname = (id: string) => clients.find((c) => c.id === id);

  function exportOrders() {
    downloadFile(`orders-${todayISO()}.csv`, toCSV([
      ["Order #", "Name", "Email", "Phone", "Company", "Service", "Details", "Price", "Received", "Balance", "Payment", "Order date", "Due date", "Status", "Notes"],
      ...orders.map((o) => { const c = cname(o.client_id); const m = orderMoney(o, payments); return [o.order_no, c?.name, c?.email, c?.phone, c?.company, o.service, o.details, o.price, m.received, m.balance, m.state, o.order_date, o.due_date, o.status, o.notes]; }),
    ]));
  }
  function exportClients() {
    downloadFile(`clients-${todayISO()}.csv`, toCSV([
      ["Name", "Email", "Phone", "Company", "Found via", "Type", "Orders", "Total", "Next follow-up", "Notes"],
      ...clients.map((c) => { const os = orders.filter((o) => o.client_id === c.id); return [c.name, c.email, c.phone, c.company, c.source, c.client_type, os.length, os.reduce((a, o) => a + o.price, 0), c.follow_up, c.notes]; }),
    ]));
  }
  function exportPayments() {
    downloadFile(`payments-${todayISO()}.csv`, toCSV([
      ["Date", "Client", "Order #", "Amount", "Method", "Reference", "Status"],
      ...payments.map((p) => { const o = orders.find((x) => x.id === p.order_id); return [p.paid_on, o ? cname(o.client_id)?.name : "", o?.order_no, p.amount, p.method, p.reference, p.status]; }),
    ]));
  }
  function template() {
    downloadFile("import-template.csv", toCSV([
      ["Name", "Email", "Phone", "Company", "Service", "Price", "Paid", "Order date", "Due date", "Status", "Notes"],
      ["John Carter", "john@example.com", "+1 555 0142", "Carter Realty", "Skip Tracing", 150, 150, "2026-11-03", "2026-11-06", "Completed", "1,000 records"],
    ]));
  }

  return (
    <>
      <PageHeader title="Import / Export" sub="Bring in your old spreadsheet, or download a backup" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="font-display text-lg font-semibold">Import from spreadsheet</h2>
          <p className="mt-1 text-sm text-slate-600">In Google Sheets: File › Download › CSV. In Excel: Save As › CSV. One row per order. Columns it understands: Name, Email, Phone, Company, Service, Price, Paid, Order date, Due date, Status, Notes. Rows with the same email or name go to the same client.</p>
          <input type="file" accept=".csv,text/csv" onChange={onFile} className="mt-4 block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-brand-600 file:px-4 file:py-2 file:font-medium file:text-white" />
          {rows && (
            <div className="mt-4">
              <p className="text-sm">Found <b>{rows.length}</b> rows. Matched columns: {matched}.</p>
              <div className="mt-2 overflow-x-auto rounded-lg ring-1 ring-slate-200">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-left text-xs text-slate-500"><tr><th className="px-3 py-2">Name</th><th className="px-3 py-2">Service</th><th className="px-3 py-2 text-right">Price</th><th className="px-3 py-2 text-right">Paid</th></tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {rows.slice(0, 5).map((r, i) => <tr key={i}><td className="px-3 py-2">{r.name}</td><td className="px-3 py-2">{r.service && matchServices(r.service)}</td><td className="px-3 py-2 text-right">{r.price ? money(r.price) : ""}</td><td className="px-3 py-2 text-right">{r.paid ? money(r.paid) : ""}</td></tr>)}
                  </tbody>
                </table>
              </div>
              <Button variant="primary" className="mt-3" onClick={runImport} disabled={!!busy}>{busy ? "Importing…" : `Import ${rows.length} rows`}</Button>
            </div>
          )}
          {msg && <p className="mt-3 text-sm font-medium text-brand-700">{msg}</p>}
        </Card>
        <Card className="p-5">
          <h2 className="font-display text-lg font-semibold">Export a backup</h2>
          <p className="mt-1 text-sm text-slate-600">CSV files open in Excel or Google Sheets. Good to download once a month.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={exportOrders}>Orders CSV</Button>
            <Button onClick={exportClients}>Clients CSV</Button>
            <Button onClick={exportPayments}>Payments CSV</Button>
            <Button onClick={template}>Blank import template</Button>
          </div>
        </Card>
      </div>
    </>
  );
}
