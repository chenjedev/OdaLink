import { supabase } from "./supabase";

const PRODUCT_COLUMNS = "id, name, price, image_url, stock, category, is_active";

export async function verifyCheckoutCart(shopId, cart) {
  const { data: products, error } = await supabase
    .from("products")
    .select(PRODUCT_COLUMNS)
    .eq("shop_id", shopId)
    .eq("is_active", true);

  if (error) throw new Error("Could not verify products. Please try again.");

  const byId = new Map(
    (products || []).map((product) => [String(product.id), product])
  );
  let total = 0;

  const items = cart.map((item) => {
    const product = byId.get(String(item.id));
    if (!product) throw new Error("One of these products is no longer available.");

    const price = Number(product.price) || 0;
    const stock = Number(product.stock) || 0;
    const requested = Number(item.quantity);

    if (!Number.isFinite(requested) || requested < 1 || requested % 1 !== 0) {
      throw new Error("Invalid quantity in your cart.");
    }
    if (stock <= 0) throw new Error(`${product.name} is out of stock.`);
    if (requested > stock) {
      throw new Error(`Only ${stock} of ${product.name} are left.`);
    }

    total += price * requested;

    return {
      product_id: product.id,
      name: product.name,
      price,
      quantity: requested,
    };
  });

  return { items, total };
}
