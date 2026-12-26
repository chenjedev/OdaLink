-- Allow changing a shop slug only from the initial placeholder slug.
-- Run this in Supabase SQL Editor.
create or replace function public.prevent_shop_slug_change()
returns trigger
language plpgsql
as $$
begin
  if old.slug is distinct from new.slug then
    if old.slug is null or old.slug = '' or old.slug like 'shop-%' then
      return new;
    end if;
    raise exception 'The shop link name cannot be changed';
  end if;
  return new;
end;
$$;

drop trigger if exists prevent_shop_slug_change on public.shops;
create trigger prevent_shop_slug_change
before update on public.shops
for each row
execute function public.prevent_shop_slug_change();
