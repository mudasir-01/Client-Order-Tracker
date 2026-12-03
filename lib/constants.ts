import type { OrderStatus, PaymentState } from "./types";

export const SERVICES = [
  "Lead Generation",
  "Skip Tracing",
  "Cold Calling",
  "Appointment Setting",
  "Data Entry / CRM",
  "Other",
];

export const SERVICE_COLORS: Record<string, string> = {
  "Lead Generation": "#10b06b",
  "Skip Tracing": "#2f6fed",
  "Cold Calling": "#f59e0b",
  "Appointment Setting": "#9b4dca",
  "Data Entry / CRM": "#0ea5b7",
  Other: "#94a3b8",
};

export const PAYMENT_METHODS = [
  "Bank transfer",
  "PayPal",
  "Payoneer",
  "Wise",
  "Upwork",
  "Fiverr",
  "Zelle",
  "Cash",
  "Other",
];

export const ORDER_STATUS: Record<OrderStatus, { label: string; cls: string }> = {
  pending: { label: "Pending", cls: "bg-amber-50 text-amber-700 ring-amber-200" },
  in_progress: { label: "In progress", cls: "bg-blue-50 text-blue-700 ring-blue-200" },
  completed: { label: "Completed", cls: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  cancelled: { label: "Cancelled", cls: "bg-slate-100 text-slate-500 ring-slate-200" },
};

export const PAYMENT_STATE: Record<PaymentState, { label: string; cls: string }> = {
  paid: { label: "Paid", cls: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  partial: { label: "Partially paid", cls: "bg-amber-50 text-amber-700 ring-amber-200" },
  verifying: { label: "Sent, verify", cls: "bg-violet-50 text-violet-700 ring-violet-200" },
  unpaid: { label: "Unpaid", cls: "bg-rose-50 text-rose-700 ring-rose-200" },
  none: { label: "No charge", cls: "bg-slate-100 text-slate-500 ring-slate-200" },
};

