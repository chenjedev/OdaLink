-- Fix "permission denied" for subscription payment admin flow.
-- service_role is used by server admin APIs (bypasses RLS but still needs table grants).
grant usage on schema public to anon, authenticated, service_role;

grant all on table public.subscription_payments to anon, authenticated, service_role;
grant all on table public.payment_settings to anon, authenticated, service_role;
grant all on table public.subscriptions to anon, authenticated, service_role;

-- Ensure sequences (if any id sequences exist) are usable.
grant usage, select on all sequences in schema public to anon, authenticated, service_role;
