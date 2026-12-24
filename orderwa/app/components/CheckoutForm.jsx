"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { trackEvent } from "../../lib/trackEvent";
import SkeletonLoader from "./SkeletonLoader";

function CheckoutForm({
  cart,
  cartTotal,
  shopId,
  shopName,
  shopPhone,
  shopSlug,
  lang = "en",
  acceptsOrders = true,
}) {
  const router = useRouter();

  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [fulfillmentType, setFulfillmentType] = useState("pickup");
  const [deliveryLocation, setDeliveryLocation] = useState("");
  const [customerNote, setCustomerNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const t = (en, sw) => (lang === "sw" ? sw : en);

  async function continueToPayment(event) {
    event.preventDefault();
    setError("");

    if (!acceptsOrders) {
      setError(
        t(
          "This store is not taking orders right now.",
          "Duka hili halipokei oda kwa sasa."
        )
      );
      return;
    }

    if (!shopId || !shopSlug) {
      setError(
        t(
          "This shop is not available right now.",
          "Duka hili halipatikani kwa sasa."
        )
      );
      return;
    }

    if (!name.trim() || phone.trim().length < 10) {
      setError(
        t(
          "Please enter your name and a valid phone number.",
          "Tafadhali weka jina lako na namba sahihi ya simu."
        )
      );
      return;
    }

    if (fulfillmentType === "delivery" && deliveryLocation.trim().length < 2) {
      setError("Please enter your delivery location.");
      return;
    }

    if (!cart || cart.length === 0) {
      setError(t("Your cart is empty.", "Kikapu chako hakina bidhaa."));
      return;
    }

    setLoading(true);

    try {
      const saved = sessionStorage.getItem("odLinkCheckout");
      const previous = saved ? JSON.parse(saved) : null;
      const sameCart =
        previous?.shopId === shopId &&
        previous?.phone === phone.trim() &&
        JSON.stringify(previous?.cart) === JSON.stringify(cart);
      const idempotencyKey =
        sameCart && previous?.idempotencyKey
          ? previous.idempotencyKey
          : typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `od-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

      const checkoutData = {
        shopId,
        shopName: shopName || "",
        shopPhone: shopPhone || "",
        shopSlug,
        name: name.trim(),
        phone: phone.trim(),
        fulfillmentType,
        deliveryLocation: fulfillmentType === "delivery" ? deliveryLocation.trim().slice(0, 200) : "",
        customerNote: customerNote.trim().slice(0, 500),
        cart,
        cartTotal,
        lang,
        idempotencyKey,
      };

      sessionStorage.setItem("odLinkCheckout", JSON.stringify(checkoutData));
      trackEvent(shopId, "checkout_start", null, { items: cart.length });
      router.push(`/checkout/${encodeURIComponent(shopSlug)}/payment`);
    } catch (err) {
      console.error("Checkout navigation error:", err);
      setError(
        t(
          "Could not continue to checkout. Please try again.",
          "Imeshindikana kuendelea. Tafadhali jaribu tena."
        )
      );
      setLoading(false);
    }
  }

  return (
    <div className="checkout-box">
      <form onSubmit={continueToPayment}>
        <input
          type="text"
          placeholder={t("Your name, eg. John Doe", "Jina lako, mfano John Doe")}
          value={name}
          onChange={(event) => setName(event.target.value)}
          autoComplete="name"
          maxLength={120}
          required
        />

        <input
          type="tel"
          placeholder={t("Phone, eg. 0712345678", "Namba ya simu, mfano 0712345678")}
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          autoComplete="tel"
          required
        />

        <div style={{ marginTop: 10 }}>
          <p style={{ margin: "0 0 8px", fontSize: 14, fontWeight: 600, color: "#334155" }}>
            Delivery option
          </p>
          <div style={{ display: "grid", gap: 8 }}>
            <label style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 14, color: "#0f172a" }}>
              <input
                type="radio"
                name="fulfillmentType"
                value="pickup"
                checked={fulfillmentType === "pickup"}
                onChange={() => setFulfillmentType("pickup")}
              />
              <span>I&apos;ll pick it up</span>
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 14, color: "#0f172a" }}>
              <input
                type="radio"
                name="fulfillmentType"
                value="delivery"
                checked={fulfillmentType === "delivery"}
                onChange={() => setFulfillmentType("delivery")}
              />
              <span>Deliver to me</span>
            </label>
          </div>
        </div>

        {fulfillmentType === "delivery" && (
          <div style={{ marginTop: 10 }}>
            <label
              htmlFor="delivery-location"
              style={{ display: "block", marginBottom: 6, fontSize: 14, fontWeight: 600, color: "#334155" }}
            >
              Where are you located?
            </label>
            <input
              id="delivery-location"
              type="text"
              placeholder="e.g. Sinza, near Sam Nujoma Rd"
              value={deliveryLocation}
              onChange={(event) => setDeliveryLocation(event.target.value)}
              maxLength={200}
              required
            />
            <p style={{ margin: "6px 0 0", fontSize: 12, color: "#64748b", lineHeight: 1.4 }}>
              Delivery cost is agreed with the seller.
            </p>
          </div>
        )}

        <div style={{ marginTop: 10 }}>
          <label
            htmlFor="customer-note"
            style={{ display: "block", marginBottom: 6, fontSize: 14, fontWeight: 600, color: "#334155" }}
          >
            Additional notes (optional)
          </label>
          <textarea
            id="customer-note"
            placeholder="Anything else the seller should know?"
            value={customerNote}
            onChange={(event) => setCustomerNote(event.target.value)}
            maxLength={500}
            rows={3}
            style={{
              width: "100%",
              boxSizing: "border-box",
              padding: "10px 12px",
              border: "1px solid #cbd5e1",
              borderRadius: 10,
              fontSize: 14,
              color: "#0f172a",
              background: "#fff",
              resize: "vertical",
              fontFamily: "inherit",
            }}
          />
        </div>

        {error && (
          <p role="alert" style={{ color: "#dc2626", marginTop: 10 }}>
            {error}
          </p>
        )}

        {!acceptsOrders && (
          <p role="status" style={{ color: "#b45309", marginTop: 10 }}>
            {t(
              "This store is not taking orders right now.",
              "Duka hili halipokei oda kwa sasa."
            )}
          </p>
        )}

        <button
          type="submit"
          disabled={
            !acceptsOrders ||
            loading ||
            !name.trim() ||
            phone.trim().length < 10 ||
            (fulfillmentType === "delivery" && deliveryLocation.trim().length < 2) ||
            !cart?.length
          }
          style={{ marginTop: 12 }}
        >
          {loading
            ? <SkeletonLoader label={t("Opening checkout...", "Inafungua checkout...")} size={20} inline />
            : t(
                `Proceed to checkout - ${Number(cartTotal).toLocaleString()} TZS`,
                `Endelea na malipo - ${Number(cartTotal).toLocaleString()} TZS`
              )}
        </button>
      </form>
    </div>
  );
}

export default CheckoutForm;
