-- Adapt checkout RPC/proof tables to the existing bigint orders.id schema.

create table if not exists public.order_payment_proofs (
  id uuid primary key default gen_random_uuid(),
  order_id bigint not null references public.orders(id) on delete cascade,
  shop_id uuid not null,
  file_name text,
  mime_type text,
  content_base64 text not null,
  sms_text text,
  status text not null default 'submitted',
  reviewer text,
  review_note text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create index if not exists order_payment_proofs_order_id_idx
  on public.order_payment_proofs (order_id, created_at desc);

create table if not exists public.store_events (
  id bigint generated always as identity primary key,
  shop_id uuid,
  event_type text,
  product_id text,
  order_id bigint,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.store_events
  alter column shop_id set not null;

alter table public.store_events
  alter column event_type set not null;

create index if not exists store_events_shop_type_created_idx
  on public.store_events (shop_id, event_type, created_at desc);

create index if not exists store_events_created_idx
  on public.store_events (created_at desc);

-- Checkout and dashboard service-role access.
grant usage on schema public to anon, authenticated, service_role;
grant select on table public.products to anon, authenticated, service_role;
grant select on table public.shops to anon, authenticated, service_role;
grant select, insert, update on table public.orders to anon, authenticated, service_role;
grant select, insert, update, delete on table public.order_payment_proofs to anon, authenticated, service_role;
grant select, insert on table public.store_events to anon, authenticated, service_role;
