import { supabase } from "./supabase";

export function trackEvent(shopId, eventType, productId = null, metadata = {}) {
  if (!shopId || !eventType) return;

  void supabase.rpc("record_store_event", {
    p_shop_id: shopId,
    p_event_type: eventType,
    p_product_id: productId ? String(productId) : null,
    p_order_id: metadata.orderId || null,
    p_metadata: metadata,
  });
}
