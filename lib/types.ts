export type ClientType = "new" | "returning";
export type OrderStatus = "pending" | "in_progress" | "completed" | "cancelled";
export type PaymentRecordStatus = "pending" | "received";
export type PaymentState = "paid" | "partial" | "verifying" | "unpaid" | "none";

export interface Client {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  company: string | null;
  source: string | null;
  client_type: ClientType;
  follow_up: string | null;
  follow_up_note: string | null;
  notes: string | null;
  created_at: string;
}

export interface Order {
  id: string;
  order_no: number;
  client_id: string;
  service: string;
  details: string | null;
  price: number;
  status: OrderStatus;
  order_date: string;
  due_date: string | null;
  completed_at: string | null;
  notes: string | null;
  created_at: string;
}

export interface Payment {
  id: string;
  order_id: string;
  amount: number;
  method: string | null;
  reference: string | null;
  status: PaymentRecordStatus;
  paid_on: string;
  notes: string | null;
  created_at: string;
}
