-- Fix missing table privileges blocking shop settings save and admin shop delete.
-- RLS still applies for anon/authenticated; these grants only allow the operations
-- to reach RLS / service_role paths.

grant usage on schema public to anon, authenticated, service_role;

-- Shop owners update their own shop (RLS restricts rows); admin/service_role needs full access.
grant select on table public.shops to anon, authenticated, service_role;
grant insert, update, delete on table public.shops to authenticated, service_role;
grant insert, update, delete on table public.shops to service_role;

-- Admin-managed tables used by service_role APIs.
grant select, insert, update, delete on table public.shop_notes to service_role;
grant select, insert, update, delete on table public.payments to service_role;
grant select, insert, update, delete on table public.admin_audit to service_role;

-- Ensure sequences are usable.
grant usage, select on all sequences in schema public to anon, authenticated, service_role;
