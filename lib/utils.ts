import type { Order, Payment, PaymentState } from "./types";

export function money(n: number | null | undefined) {
  const v = Number(n) || 0;
  return "$" + v.toLocaleString("en-US", { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });
}

export function todayISO() {
  const d = new Date();
  return toISO(d);
}

export function toISO(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function fmtDate(s: string | null | undefined) {
  if (!s) return "";
  const [y, m, d] = s.slice(0, 10).split("-");
  const yr = y === String(new Date().getFullYear()) ? "" : ` ${y}`;
  return `${Number(d)} ${MONTHS[Number(m) - 1]}${yr}`;
}

export function monthLabel(ym: string) {
  return MONTHS[Number(ym.slice(5, 7)) - 1];
}

export interface Money {
  price: number;
  received: number;
  pending: number;
  balance: number;
  state: PaymentState;
}

/** Works out how much of an order is paid, from its payment records. */
export function orderMoney(order: Order, payments: Payment[]): Money {
  const mine = payments.filter((p) => p.order_id === order.id);
  const price = Number(order.price) || 0;
  const received = mine.filter((p) => p.status === "received").reduce((a, p) => a + Number(p.amount), 0);
  const pending = mine.filter((p) => p.status === "pending").reduce((a, p) => a + Number(p.amount), 0);
  const balance = Math.max(0, price - received);
  let state: PaymentState;
  if (price <= 0) state = "none";
  else if (received >= price) state = "paid";
  else if (pending > 0) state = "verifying";
  else if (received > 0) state = "partial";
  else state = "unpaid";
  return { price, received, pending, balance, state };
}

export function isOverdue(o: Order) {
  return !!o.due_date && o.due_date < todayISO() && (o.status === "pending" || o.status === "in_progress");
}

export function orderCode(o: Order) {
  return `#${o.order_no}`;
}

/* ---------- CSV ---------- */
export function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let f = "";
  let q = false;
  const t = text.replace(/^﻿/, "");
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) {
      if (ch === '"') {
        if (t[i + 1] === '"') { f += '"'; i++; } else q = false;
      } else f += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") { row.push(f); f = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && t[i + 1] === "\n") i++;
      row.push(f); rows.push(row); row = []; f = "";
    } else f += ch;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows.filter((r) => r.some((v) => v.trim()));
}

export function toCSV(rows: (string | number | null | undefined)[][]) {
  return rows
    .map((r) => r.map((v) => {
      const s = String(v ?? "");
      return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    }).join(","))
    .join("\r\n");
}

export function downloadFile(name: string, text: string) {
  const blob = new Blob(["﻿" + text], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function normDate(s: string): string | null {
  s = (s || "").trim();
  if (!s) return null;
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/);
  if (m) {
    const y = m[3].length === 2 ? "20" + m[3] : m[3];
    let mo = Number(m[1]);
    let da = Number(m[2]);
    if (mo > 12) [mo, da] = [da, mo];
    return `${y}-${String(mo).padStart(2, "0")}-${String(da).padStart(2, "0")}`;
  }
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : toISO(d);
}

export function parseAmount(s: string) {
  return Number(String(s || "").replace(/[^0-9.-]/g, "")) || 0;
}

/* ---------- services ----------
   One order can have several services. They are saved in the same
   "service" column, joined with " + ", e.g. "Lead Generation + Cold Calling". */
export const SERVICE_SEP = " + ";

export function splitServices(s: string | null | undefined): string[] {
  return (s || "").split("+").map((x) => x.trim()).filter(Boolean);
}

export function joinServices(list: string[]): string {
  return list.join(SERVICE_SEP);
}
