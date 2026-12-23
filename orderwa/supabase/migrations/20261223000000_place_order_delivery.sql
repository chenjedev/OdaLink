-- Step 1: add delivery fields to place_order.
-- - Adds fulfillment/delivery/note params (defaults keep existing callers working).
-- - Drops old 8-arg overload so only one place_order() exists.
-- - Validates delivery choice on the server and limits text length.
-- - DOES NOT update product stock here: a DB trigger already decrements stock on order insert.

drop function if exists public.place_order(uuid, text, text, jsonb, text, text, text, text);

create or replace function public.place_order(
  p_shop_id uuid,
  p_customer_name text,
  p_customer_phone text,
  p_items jsonb,
  p_idempotency_key text,
  p_payment_method text default null,
  p_payment_reference text default null,
  p_payment_note text default null,
  p_fulfillment_type text default 'pickup',
  p_delivery_location text default null,
  p_customer_note text default null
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
  v_fulfillment_type text;
  v_delivery_location text;
  v_customer_note text;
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

  v_fulfillment_type := lower(btrim(coalesce(p_fulfillment_type, 'pickup')));
  if v_fulfillment_type not in ('pickup', 'delivery') then
    raise exception 'Please choose pickup or delivery';
  end if;

  v_delivery_location := left(nullif(btrim(coalesce(p_delivery_location, '')), ''), 200);
  if v_fulfillment_type = 'delivery' and char_length(coalesce(v_delivery_location, '')) < 2 then
    raise exception 'Please enter your delivery location';
  end if;
  if v_fulfillment_type <> 'delivery' then
    v_delivery_location := null;
  end if;

  v_customer_note := left(nullif(btrim(coalesce(p_customer_note, '')), ''), 500);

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
      -- Stock is NOT decremented here. A database trigger handles stock on order creation.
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
      fulfillment_type,
      delivery_location,
      customer_note,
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
      v_fulfillment_type,
      v_delivery_location,
      v_customer_note,
      now()
    )
    returning id, total, status, created_at
      into v_order_id, v_order_total, v_order_status, v_order_created;

    insert into public.store_events (shop_id, event_type, order_id, metadata)
    values (
      p_shop_id,
      'order_created',
      v_order_id,
      jsonb_build_object(
        'total', v_order_total,
        'items', jsonb_array_length(v_items),
        'fulfillment_type', v_fulfillment_type
      )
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

revoke all on function public.place_order(uuid, text, text, jsonb, text, text, text, text, text, text, text) from public;
grant execute on function public.place_order(uuid, text, text, jsonb, text, text, text, text, text, text, text) to anon, authenticated, service_role;
