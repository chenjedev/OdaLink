create table if not exists public.admin_audit (
  id uuid primary key default gen_random_uuid(),
  admin_email text,
  action text not null,
  shop_id uuid,
  shop_name text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists admin_audit_created_at_idx
  on public.admin_audit (created_at desc);

create index if not exists admin_audit_shop_id_idx
  on public.admin_audit (shop_id, created_at desc);

alter table public.admin_audit enable row level security;

grant usage on schema public to service_role;
grant select, insert, update, delete on table public.admin_audit to service_role;

drop policy if exists "service_role_admin_audit" on public.admin_audit;
create policy "service_role_admin_audit"
  on public.admin_audit
  for all
  to service_role
  using (true)
  with check (true);
