"use client";

import { useEffect } from "react";
import { ORDER_STATUS, PAYMENT_STATE } from "@/lib/constants";
import type { OrderStatus, PaymentState } from "@/lib/types";

export function Badge({ cls, children }: { cls: string; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${cls}`}>
      {children}
    </span>
  );
}

export function OrderBadge({ status }: { status: OrderStatus }) {
  const s = ORDER_STATUS[status] ?? ORDER_STATUS.pending;
  return <Badge cls={s.cls}>{s.label}</Badge>;
}

export function PayBadge({ state }: { state: PaymentState }) {
  const s = PAYMENT_STATE[state];
  return <Badge cls={s.cls}>{s.label}</Badge>;
}

export function Card({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return <div className={`rounded-2xl border border-slate-200 bg-white shadow-sm ${className}`}>{children}</div>;
}

export function PageHeader({ title, sub, actions }: { title: string; sub?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">{title}</h1>
        {sub && <p className="mt-1 text-sm text-slate-500">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "danger" };
export function Button({ variant = "ghost", className = "", ...p }: BtnProps) {
  const v =
    variant === "primary"
      ? "bg-brand-600 text-white hover:bg-brand-700 border-transparent"
      : variant === "danger"
      ? "bg-white text-rose-600 border-rose-200 hover:bg-rose-50"
      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50";
  return (
    <button
      {...p}
      className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border px-4 text-sm font-medium transition disabled:opacity-50 ${v} ${className}`}
    />
  );
}

export function Field({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-xs font-medium text-slate-500">{label}</span>
      {children}
    </label>
  );
}

export const inputCls =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-base text-ink outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100 sm:text-sm min-h-[40px]";

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", k);
      document.body.style.overflow = "";
    };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-3 backdrop-blur-sm sm:p-8" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`w-full ${wide ? "max-w-3xl" : "max-w-xl"} rounded-2xl bg-white shadow-2xl`}>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="font-display text-lg font-semibold">{title}</h2>
          <button onClick={onClose} className="rounded-lg p-1 text-2xl leading-none text-slate-400 hover:bg-slate-100" aria-label="Close">×</button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function Stat({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: "green" | "red" | "amber" | "violet" }) {
  const c = tone === "green" ? "text-brand-600" : tone === "red" ? "text-rose-600" : tone === "amber" ? "text-amber-600" : tone === "violet" ? "text-violet-600" : "text-ink";
  return (
    <Card className="p-4 sm:p-5">
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <div className={`mt-1 font-display text-2xl font-semibold tracking-tight sm:text-3xl ${c}`}>{value}</div>
      {sub && <div className="mt-1 text-xs text-slate-500">{sub}</div>}
    </Card>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="px-4 py-12 text-center text-sm text-slate-500">{children}</div>;
}
