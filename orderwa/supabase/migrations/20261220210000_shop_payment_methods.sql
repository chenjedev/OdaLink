create table if not exists public.shop_payment_methods (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  method text not null check (method in ('mpesa', 'airtel_money', 'tigopesa', 'halopesa', 'selcom', 'bank')),
  account_name text not null,
  account_number text not null,
  bank_name text,
  is_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists shop_payment_methods_shop_created_idx
  on public.shop_payment_methods (shop_id, created_at asc);

alter table public.shop_payment_methods enable row level security;

drop policy if exists "read enabled or owned shop payment methods" on public.shop_payment_methods;
create policy "read enabled or owned shop payment methods"
  on public.shop_payment_methods
  for select
  to anon, authenticated
  using (
    is_enabled = true
    or exists (
      select 1
      from public.shops s
      where s.id = shop_payment_methods.shop_id
        and s.owner_id = auth.uid()
    )
  );

drop policy if exists "owners insert shop payment methods" on public.shop_payment_methods;
create policy "owners insert shop payment methods"
  on public.shop_payment_methods
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.shops s
      where s.id = shop_payment_methods.shop_id
        and s.owner_id = auth.uid()
    )
  );

drop policy if exists "owners update shop payment methods" on public.shop_payment_methods;
create policy "owners update shop payment methods"
  on public.shop_payment_methods
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.shops s
      where s.id = shop_payment_methods.shop_id
        and s.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.shops s
      where s.id = shop_payment_methods.shop_id
        and s.owner_id = auth.uid()
    )
  );

drop policy if exists "owners delete shop payment methods" on public.shop_payment_methods;
create policy "owners delete shop payment methods"
  on public.shop_payment_methods
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.shops s
      where s.id = shop_payment_methods.shop_id
        and s.owner_id = auth.uid()
    )
  );

grant select on table public.shop_payment_methods to anon, authenticated, service_role;
grant insert, update, delete on table public.shop_payment_methods to authenticated, service_role;

notify pgrst, 'reload schema';

