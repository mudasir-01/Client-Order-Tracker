"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Client, Order, Payment } from "@/lib/types";

interface DataCtx {
  clients: Client[];
  orders: Order[];
  payments: Payment[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

const Ctx = createContext<DataCtx | null>(null);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [clients, setClients] = useState<Client[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const [c, o, p] = await Promise.all([
      supabase.from("clients").select("*").order("name"),
      supabase.from("orders").select("*").order("order_date", { ascending: false }),
      supabase.from("payments").select("*").order("paid_on", { ascending: false }),
    ]);
    const err = c.error || o.error || p.error;
    if (err) setError(err.message);
    else {
      setError(null);
      setClients((c.data ?? []) as Client[]);
      setOrders(((o.data ?? []) as Order[]).map((x) => ({ ...x, price: Number(x.price) })));
      setPayments(((p.data ?? []) as Payment[]).map((x) => ({ ...x, amount: Number(x.amount) })));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <Ctx.Provider value={{ clients, orders, payments, loading, error, refresh }}>
      {children}
    </Ctx.Provider>
  );
}

export function useData() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useData must be used inside DataProvider");
  return v;
}
