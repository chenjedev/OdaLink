alter table public.orders
  add column if not exists payment_status text not null default 'unpaid',
  add column if not exists payment_method text,
  add column if not exists payment_reference text,
  add column if not exists payment_proof_note text,
  add column if not exists payment_reviewed_at timestamptz,
  add column if not exists payment_reviewed_by text,
  add column if not exists status_history jsonb not null default '[]'::jsonb,
  add column if not exists idempotency_key text,
  add column if not exists restocked boolean not null default false,
  add column if not exists updated_at timestamptz not null default now();

create unique index if not exists orders_shop_idempotency_key_idx
  on public.orders (shop_id, idempotency_key)
  where idempotency_key is not null;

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
  shop_id uuid not null,
  event_type text not null,
  product_id text,
  order_id bigint,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists store_events_shop_type_created_idx
  on public.store_events (shop_id, event_type, created_at desc);

create index if not exists store_events_created_idx
  on public.store_events (created_at desc);

alter table public.order_payment_proofs enable row level security;
alter table public.store_events enable row level security;

create or replace function public.od_phone_tail(value text)
returns text
language sql
immutable
set search_path = public
as $$
  select right(regexp_replace(coalesce(value, ''), '\D', '', 'g'), 9)
$$;

create or replace function public.place_order(
  p_shop_id uuid,
  p_customer_name text,
  p_customer_phone text,
  p_items jsonb,
  p_idempotency_key text,
  p_payment_method text default null,
  p_payment_reference text default null,
  p_payment_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_shop public.shops%rowtype;
  v_item jsonb;
  v_product record;
  v_product_id text;
  v_quantity integer;
  v_available numeric;
  v_items jsonb := '[]'::jsonb;
  v_total numeric := 0;
  v_order_id bigint;
  v_order_total numeric;
  v_order_status text;
  v_order_created timestamptz;
  v_existing_id bigint;
  v_existing_total numeric;
  v_existing_status text;
  v_existing_created timestamptz;
  v_payment_status text;
begin
  if char_length(btrim(coalesce(p_customer_name, ''))) < 2
     or char_length(btrim(coalesce(p_customer_name, ''))) > 120 then
    raise exception 'Please enter a valid name';
  end if;

  if length(public.od_phone_tail(p_customer_phone)) < 9 then
    raise exception 'Please enter a valid phone number';
  end if;

  if char_length(coalesce(p_idempotency_key, '')) < 8
     or char_length(p_idempotency_key) > 160 then
    raise exception 'Invalid order reference';
  end if;

  if jsonb_typeof(p_items) is distinct from 'array'
     or jsonb_array_length(p_items) < 1
     or jsonb_array_length(p_items) > 50 then
    raise exception 'Your cart is empty or too large';
  end if;

  select * into v_shop from public.shops where id = p_shop_id;
  if not found then
    raise exception 'Shop not found';
  end if;

  if coalesce(v_shop.is_active, true) = false
     or (v_shop.expires_at is not null and v_shop.expires_at <= now()) then
    raise exception 'This shop is not available right now';
  end if;

  select id, total, status, created_at
    into v_existing_id, v_existing_total, v_existing_status, v_existing_created
    from public.orders
    where shop_id = p_shop_id and idempotency_key = p_idempotency_key;

  if found then
    return jsonb_build_object(
      'order_id', v_existing_id::text,
      'total', v_existing_total,
      'status', v_existing_status,
      'created_at', v_existing_created,
      'payment_status', coalesce((select payment_status from public.orders where id = v_existing_id), 'unpaid'),
      'duplicate', true
    );
  end if;

  begin
    for v_item in select value from jsonb_array_elements(p_items) loop
      v_product_id := btrim(coalesce(v_item->>'product_id', v_item->>'id', ''));

      if v_product_id = '' or char_length(v_product_id) > 80 then
        raise exception 'Invalid product in your cart';
      end if;

      if jsonb_typeof(v_item->'quantity') is distinct from 'number'
         or (v_item->>'quantity') !~ '^[0-9]+$' then
        raise exception 'Invalid quantity in your cart';
      end if;

      v_quantity := (v_item->>'quantity')::integer;
      if v_quantity < 1 or v_quantity > 1000 then
        raise exception 'Invalid quantity in your cart';
      end if;

      select p.id, p.name, p.price, coalesce(p.stock, 0) as stock, p.is_active
        into v_product
        from public.products p
        where p.shop_id = p_shop_id and p.id::text = v_product_id
        for update;

      if not found or coalesce(v_product.is_active, true) = false then
        raise exception 'One of these products is no longer available';
      end if;

      v_available := v_product.stock;
      if v_available < v_quantity then
        raise exception '% has only % left', v_product.name, v_available::text;
      end if;

      v_items := v_items || jsonb_build_array(
        jsonb_build_object(
          'product_id', v_product.id::text,
          'name', v_product.name,
          'price', v_product.price,
          'quantity', v_quantity
        )
      );
      v_total := v_total + coalesce(v_product.price, 0) * v_quantity;

      update public.products
        set stock = stock - v_quantity
        where id = v_product.id;
    end loop;

    v_payment_status := case
      when nullif(btrim(coalesce(p_payment_method, '')), '') is not null
        then 'submitted'
      else 'unpaid'
    end;

    insert into public.orders (
      shop_id,
      customer_name,
      customer_phone,
      items,
      total,
      status,
      payment_status,
      payment_method,
      payment_reference,
      payment_proof_note,
      idempotency_key,
      status_history,
      updated_at
    )
    values (
      p_shop_id,
      btrim(p_customer_name),
      btrim(p_customer_phone),
      v_items,
      v_total,
      'pending',
      v_payment_status,
      nullif(btrim(coalesce(p_payment_method, '')), ''),
      nullif(btrim(coalesce(p_payment_reference, '')), ''),
      nullif(btrim(coalesce(p_payment_note, '')), ''),
      p_idempotency_key,
      jsonb_build_array(jsonb_build_object('status', 'pending', 'at', now())),
      now()
    )
    returning id, total, status, created_at
      into v_order_id, v_order_total, v_order_status, v_order_created;

    insert into public.store_events (shop_id, event_type, order_id, metadata)
    values (
      p_shop_id,
      'order_created',
      v_order_id,
      jsonb_build_object('total', v_order_total, 'items', jsonb_array_length(v_items))
    );

    return jsonb_build_object(
      'order_id', v_order_id::text,
      'total', v_order_total,
      'status', v_order_status,
      'created_at', v_order_created,
      'payment_status', v_payment_status,
      'duplicate', false
    );
  exception
    when unique_violation then
      select id, total, status, created_at, payment_status
        into v_existing_id, v_existing_total, v_existing_status, v_existing_created, v_payment_status
        from public.orders
        where shop_id = p_shop_id and idempotency_key = p_idempotency_key;

      return jsonb_build_object(
        'order_id', v_existing_id::text,
        'total', v_existing_total,
        'status', v_existing_status,
        'created_at', v_existing_created,
        'payment_status', coalesce(v_payment_status, 'unpaid'),
        'duplicate', true
      );
  end;
end $$;

create or replace function public.submit_order_payment(
  p_order_id bigint,
  p_customer_phone text,
  p_payment_method text,
  p_payment_reference text default null,
  p_sms_text text default null,
  p_file_name text default null,
  p_mime_type text default null,
  p_content_base64 text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_proof_id uuid;
  v_has_proof boolean;
  v_note text;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Order not found';
  end if;

  if public.od_phone_tail(v_order.customer_phone) <> public.od_phone_tail(p_customer_phone) then
    raise exception 'Phone number does not match this order';
  end if;

  if v_order.status <> 'pending' then
    raise exception 'This order can no longer receive payment proof';
  end if;

  if coalesce(v_order.payment_status, 'unpaid') = 'verified' then
    return jsonb_build_object(
      'order_id', v_order.id::text,
      'payment_status', v_order.payment_status,
      'duplicate', true
    );
  end if;

  if coalesce(v_order.payment_status, 'unpaid') = 'submitted' then
    select exists (
      select 1 from public.order_payment_proofs where order_id = p_order_id
    ) into v_has_proof;

    if v_has_proof then
      return jsonb_build_object(
        'order_id', v_order.id::text,
        'payment_status', v_order.payment_status,
        'duplicate', true
      );
    end if;
  end if;

  v_has_proof := nullif(btrim(coalesce(p_content_base64, '')), '') is not null;
  v_note := nullif(btrim(coalesce(p_sms_text, '')), '');

  if not v_has_proof and coalesce(char_length(coalesce(v_note, '')), 0) < 5 then
    raise exception 'Add a payment SMS or upload proof';
  end if;

  if v_has_proof then
    if coalesce(char_length(p_content_base64), 0) > 2800000 then
      raise exception 'Proof file is too large';
    end if;

    if coalesce(p_mime_type, '') not in ('image/jpeg', 'image/png', 'image/webp', 'application/pdf') then
      raise exception 'Proof file type is not supported';
    end if;

    insert into public.order_payment_proofs (
      order_id,
      shop_id,
      file_name,
      mime_type,
      content_base64,
      sms_text
    )
    values (
      p_order_id,
      v_order.shop_id,
      left(nullif(btrim(coalesce(p_file_name, '')), ''), 180),
      p_mime_type,
      p_content_base64,
      v_note
    )
    returning id into v_proof_id;
  end if;

  update public.orders
    set payment_status = 'submitted',
        payment_method = nullif(btrim(coalesce(p_payment_method, '')), ''),
        payment_reference = nullif(btrim(coalesce(p_payment_reference, '')), ''),
        payment_proof_note = v_note,
        updated_at = now(),
        status_history = coalesce(status_history, '[]'::jsonb)
          || jsonb_build_array(jsonb_build_object(
            'status', 'payment_submitted',
            'at', now(),
            'proof_id', v_proof_id
          ))
    where id = p_order_id;

  insert into public.store_events (shop_id, event_type, order_id, metadata)
  values (
    v_order.shop_id,
    'payment_submitted',
    p_order_id,
    jsonb_build_object('has_proof', v_has_proof)
  );

  return jsonb_build_object(
    'order_id', p_order_id::text,
    'proof_id', v_proof_id,
    'payment_status', 'submitted',
    'duplicate', false
  );
end $$;

create or replace function public.review_order_payment(
  p_order_id bigint,
  p_decision text,
  p_reviewer text default null,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_proof public.order_payment_proofs%rowtype;
  v_caller uuid;
  v_role text;
  v_is_owner boolean := false;
  v_payment_status text;
  v_order_status text;
begin
  v_caller := auth.uid();
  v_role := coalesce(current_setting('request.jwt.claim.role', true), '');

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Order not found';
  end if;

  if v_caller is not null then
    select exists (
      select 1 from public.shops s
      where s.id = v_order.shop_id and s.owner_id = v_caller
    ) into v_is_owner;

    if not v_is_owner then
      raise exception 'Not allowed to review this payment';
    end if;
  elsif v_role <> 'service_role' then
    raise exception 'Not allowed to review this payment';
  end if;

  if p_decision not in ('approve', 'reject') then
    raise exception 'Invalid payment decision';
  end if;

  select * into v_proof
    from public.order_payment_proofs
    where order_id = p_order_id
    order by created_at desc
    limit 1
    for update;

  if not found then
    raise exception 'No payment proof found';
  end if;

  if v_proof.status in ('approved', 'rejected') then
    raise exception 'This payment proof was already reviewed';
  end if;

  update public.order_payment_proofs
    set status = case when p_decision = 'approve' then 'approved' else 'rejected' end,
        reviewer = nullif(btrim(coalesce(p_reviewer, '')), ''),
        review_note = nullif(btrim(coalesce(p_note, '')), ''),
        reviewed_at = now()
    where id = v_proof.id;

  v_payment_status := case when p_decision = 'approve' then 'verified' else 'rejected' end;
  v_order_status := case
    when p_decision = 'approve' and v_order.status = 'pending' then 'confirmed'
    else v_order.status
  end;

  update public.orders
    set payment_status = v_payment_status,
        status = v_order_status,
        payment_reviewed_at = now(),
        payment_reviewed_by = nullif(btrim(coalesce(p_reviewer, '')), ''),
        updated_at = now(),
        status_history = coalesce(status_history, '[]'::jsonb)
          || jsonb_build_array(jsonb_build_object(
            'status', case when p_decision = 'approve' then 'payment_verified' else 'payment_rejected' end,
            'at', now(),
            'actor', nullif(btrim(coalesce(p_reviewer, '')), '')
          ))
    where id = p_order_id;

  insert into public.store_events (shop_id, event_type, order_id, metadata)
  values (
    v_order.shop_id,
    case when p_decision = 'approve' then 'payment_verified' else 'payment_rejected' end,
    p_order_id,
    jsonb_build_object('proof_id', v_proof.id)
  );

  return jsonb_build_object(
    'order_id', p_order_id::text,
    'payment_status', v_payment_status,
    'status', v_order_status,
    'proof_status', case when p_decision = 'approve' then 'approved' else 'rejected' end
  );
end $$;

create or replace function public.set_order_status(
  p_order_id bigint,
  p_status text,
  p_actor text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_caller uuid;
  v_role text;
  v_is_owner boolean := false;
  v_line jsonb;
  v_product_id text;
  v_quantity integer;
begin
  v_caller := auth.uid();
  v_role := coalesce(current_setting('request.jwt.claim.role', true), '');

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Order not found';
  end if;

  if v_caller is not null then
    select exists (
      select 1 from public.shops s
      where s.id = v_order.shop_id and s.owner_id = v_caller
    ) into v_is_owner;

    if not v_is_owner then
      raise exception 'Not allowed to update this order';
    end if;
  elsif v_role <> 'service_role' then
    raise exception 'Not allowed to update this order';
  end if;

  if p_status not in ('pending', 'confirmed', 'delivered', 'cancelled') then
    raise exception 'Invalid order status';
  end if;

  if v_order.status = 'cancelled' then
    raise exception 'A cancelled order cannot be reopened';
  end if;

  if p_status = 'cancelled' and coalesce(v_order.restocked, false) = false then
    for v_line in select value from jsonb_array_elements(coalesce(v_order.items, '[]'::jsonb)) loop
      v_product_id := btrim(coalesce(v_line->>'product_id', v_line->>'id', ''));
      if jsonb_typeof(v_line->'quantity') = 'number' then
        v_quantity := (v_line->>'quantity')::integer;
        if v_quantity > 0 then
          update public.products
            set stock = coalesce(stock, 0) + v_quantity
            where shop_id = v_order.shop_id and id::text = v_product_id;
        end if;
      end if;
    end loop;
  end if;

  update public.orders
    set status = p_status,
        restocked = case when p_status = 'cancelled' then true else restocked end,
        updated_at = now(),
        status_history = coalesce(status_history, '[]'::jsonb)
          || jsonb_build_array(jsonb_build_object(
            'status', p_status,
            'at', now(),
            'actor', nullif(btrim(coalesce(p_actor, '')), '')
          ))
    where id = p_order_id;

  insert into public.store_events (shop_id, event_type, order_id, metadata)
  values (v_order.shop_id, 'order_status_changed', p_order_id, jsonb_build_object('status', p_status));

  return jsonb_build_object('order_id', p_order_id::text, 'status', p_status);
end $$;

create or replace function public.get_order_status(
  p_order_id bigint,
  p_customer_phone text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_proofs jsonb;
begin
  select * into v_order from public.orders where id = p_order_id;
  if not found then
    return null;
  end if;

  if public.od_phone_tail(v_order.customer_phone) <> public.od_phone_tail(p_customer_phone) then
    return null;
  end if;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', p.id::text,
      'file_name', p.file_name,
      'mime_type', p.mime_type,
      'status', p.status,
      'review_note', p.review_note,
      'created_at', p.created_at,
      'reviewed_at', p.reviewed_at
    ) order by p.created_at desc
  ), '[]'::jsonb)
  into v_proofs
  from public.order_payment_proofs p
  where p.order_id = p_order_id;

  return jsonb_build_object(
    'id', v_order.id::text,
    'shop_id', v_order.shop_id::text,
    'status', v_order.status,
    'payment_status', v_order.payment_status,
    'payment_method', v_order.payment_method,
    'payment_reference', v_order.payment_reference,
    'payment_proof_note', v_order.payment_proof_note,
    'total', v_order.total,
    'items', v_order.items,
    'created_at', v_order.created_at,
    'updated_at', v_order.updated_at,
    'status_history', v_order.status_history,
    'proofs', v_proofs
  );
end $$;

create or replace function public.record_store_event(
  p_shop_id uuid,
  p_event_type text,
  p_product_id text default null,
  p_order_id bigint default null,
  p_metadata jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_event_type not in (
    'product_view', 'add_to_cart', 'checkout_start',
    'order_created', 'payment_submitted', 'payment_verified'
  ) then
    return;
  end if;

  insert into public.store_events (shop_id, event_type, product_id, order_id, metadata)
  values (p_shop_id, p_event_type, left(coalesce(p_product_id, ''), 100), p_order_id, coalesce(p_metadata, '{}'::jsonb));
end $$;

revoke all on function public.place_order(uuid, text, text, jsonb, text, text, text, text) from public;
revoke all on function public.submit_order_payment(bigint, text, text, text, text, text, text, text) from public;
revoke all on function public.review_order_payment(bigint, text, text, text) from public;
revoke all on function public.set_order_status(bigint, text, text) from public;
revoke all on function public.get_order_status(bigint, text) from public;
revoke all on function public.record_store_event(uuid, text, text, bigint, jsonb) from public;

grant execute on function public.place_order(uuid, text, text, jsonb, text, text, text, text) to anon, authenticated, service_role;
grant execute on function public.submit_order_payment(bigint, text, text, text, text, text, text, text) to anon, authenticated, service_role;
grant execute on function public.review_order_payment(bigint, text, text, text) to authenticated, service_role;
grant execute on function public.set_order_status(bigint, text, text) to authenticated, service_role;
grant execute on function public.get_order_status(bigint, text) to anon, authenticated, service_role;
grant execute on function public.record_store_event(uuid, text, text, bigint, jsonb) to anon, authenticated, service_role;
grant execute on function public.od_phone_tail(text) to anon, authenticated, service_role;
