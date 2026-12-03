-- VA Client & Order Tracker: database schema
-- Supabase dashboard > SQL Editor > New query > yeh poora paste karein > Run

-- 1. CLIENTS
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  email text,
  phone text,
  company text,
  source text,
  client_type text not null default 'new' check (client_type in ('new', 'returning')),
  follow_up date,
  follow_up_note text,
  notes text,
  created_at timestamptz not null default now()
);

-- 2. ORDERS
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_no bigint generated always as identity (start with 1001),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  service text not null,
  details text,
  price numeric(12, 2) not null default 0 check (price >= 0),
  status text not null default 'pending'
    check (status in ('pending', 'in_progress', 'completed', 'cancelled')),
  order_date date not null default current_date,
  due_date date,
  completed_at date,
  notes text,
  created_at timestamptz not null default now()
);

-- 3. PAYMENTS (one order can have many payments: advance, balance, etc.)
--    status 'pending'  = client says he sent it, you have not confirmed yet
--    status 'received' = money is in your account
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0),
  method text,
  reference text,
  status text not null default 'received' check (status in ('pending', 'received')),
  paid_on date not null default current_date,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists orders_client_idx on public.orders(client_id);
create index if not exists payments_order_idx on public.payments(order_id);

-- 4. SECURITY: each logged-in user sees and changes only their own rows
alter table public.clients enable row level security;
alter table public.orders enable row level security;
alter table public.payments enable row level security;

drop policy if exists "own clients" on public.clients;
create policy "own clients" on public.clients
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "own orders" on public.orders;
create policy "own orders" on public.orders
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "own payments" on public.payments;
create policy "own payments" on public.payments
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
