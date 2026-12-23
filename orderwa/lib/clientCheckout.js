import { supabase } from "./supabase";
import { isShopOpen } from "./shopAvailability";

export async function checkShopAcceptsOrders(shopId) {
  const { data, error } = await supabase
    .from("shops")
    .select("is_active, expires_at")
    .eq("id", shopId)
    .maybeSingle();

  if (error || !data) return false;
  return isShopOpen(data);
}

export async function createServerOrder(checkout, payment = {}) {
  const response = await fetch("/api/checkout/order", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({
      shopId: checkout.shopId,
      name: checkout.name,
      phone: checkout.phone,
      items: checkout.cart.map((item) => ({
        id: item.id,
        quantity: Number(item.quantity),
      })),
      idempotencyKey: checkout.idempotencyKey,
      paymentMethod: payment.method || "",
      paymentReference: payment.reference || "",
      paymentNote: payment.note || "",
      fulfillmentType: checkout.fulfillmentType || "pickup",
      deliveryLocation: checkout.deliveryLocation || "",
      customerNote: checkout.customerNote || "",
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Order could not be submitted.");
  return data;
}

export function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const value = String(reader.result || "");
      const comma = value.indexOf(",");
      resolve(comma >= 0 ? value.slice(comma + 1) : value);
    };
    reader.onerror = () => reject(new Error("Could not read the proof file."));
    reader.readAsDataURL(file);
  });
}

export async function submitOrderPayment({
  orderId,
  phone,
  method,
  reference,
  smsText,
  file,
}) {
  const payload = {
    orderId,
    phone,
    paymentMethod: method,
    paymentReference: reference || "",
    smsText: smsText || "",
  };

  if (file) {
    payload.fileName = file.name;
    payload.mimeType = file.type;
    payload.contentBase64 = await fileToBase64(file);
  }

  const response = await fetch("/api/checkout/status", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Payment proof could not be saved.");
  return data;
}

export function rememberOrder(order, checkout) {
  try {
    sessionStorage.setItem(
      "odLinkLastOrder",
      JSON.stringify({
        id: order.order_id,
        phone: checkout.phone,
        shopSlug: checkout.shopSlug,
        shopName: checkout.shopName,
        total: order.total,
      })
    );
  } catch {}
}

export function orderStatusHref(order, checkout) {
  const params = new URLSearchParams({ phone: checkout.phone });
  return `/orders/${order.order_id}?${params.toString()}`;
}

export function ensureIdempotencyKey(checkout) {
  if (checkout?.idempotencyKey) return checkout;
  const key =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `od-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return {...checkout, idempotencyKey: key};
}
