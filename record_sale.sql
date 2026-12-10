create or replace function public.record_sale(
  p_items jsonb, p_payment_method text, p_date date
) returns numeric
language plpgsql
set search_path to ''
as $$
declare
  v_user uuid := auth.uid();
  v_sale uuid;
  v_total numeric := 0;
  v_item record;
  v_name text;
  v_price numeric;
begin
  if v_user is null then
    raise exception 'Silakan login terlebih dahulu.';
  end if;
  if coalesce(jsonb_array_length(p_items), 0) = 0 then
    raise exception 'Pilih minimal satu produk.';
  end if;

  insert into public.sales (user_id, payment_method)
  values (v_user, p_payment_method) returning id into v_sale;

  for v_item in
    select * from jsonb_to_recordset(p_items) as x(product_id uuid, quantity int)
  loop
    if v_item.quantity is null or v_item.quantity <= 0 then
      raise exception 'Jumlah harus lebih dari 0.';
    end if;

    update public.products
    set stock = stock - v_item.quantity, updated_at = now()
    where id = v_item.product_id and user_id = v_user
      and stock >= v_item.quantity
    returning name, price into v_name, v_price;

    if not found then
      raise exception 'Stok produk tidak mencukupi.';
    end if;

    insert into public.sale_items
      (sale_id, product_id, product_name, quantity, unit_price, subtotal)
    values (v_sale, v_item.product_id, v_name, v_item.quantity, v_price,
      v_price * v_item.quantity);

    v_total := v_total + v_price * v_item.quantity;
  end loop;

  update public.sales set total_amount = v_total where id = v_sale;

  insert into public.transactions
    (user_id, type, category, description, amount, transaction_date)
  values (v_user, 'income', 'Penjualan Pentol', 'Penjualan produk', v_total, p_date);

  return v_total;
end;
$$;
