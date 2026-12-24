"use client";

import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";
import SkeletonLoader from "../SkeletonLoader";

type Product = {
  id: number | string;
  name: string;
  price: number;
  stock: number | null;
};

type Row = {
  key: number;
  productId: string;
  quantity: string;
};

let nextKey = 1;

function friendlyOrderError(message?: string) {
  const text = (message || "").toLowerCase();
  if (
    text.includes("not available right now") ||
    text.includes("row-level security") ||
    text.includes("permission denied")
  ) {
    return "This shop is not taking orders right now.";
  }
  if (text.includes("only") && text.includes("left")) {
    return message || "There is not enough stock for one of these products.";
  }
  if (text.includes("no longer available")) {
    return "One of these products is no longer available.";
  }
  if (text.includes("valid name")) {
    return "Enter a valid customer name.";
  }
  if (text.includes("quantity")) {
    return "Check the product quantities and try again.";
  }
  return "Could not create the order. Please try again.";
}

export default function NewOrderForm({
  shopId,
  onClose,
  onCreated,
}: {
  shopId: string;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [customer, setCustomer] = useState("");
  const [phone, setPhone] = useState("");
  const [fulfillmentType, setFulfillmentType] = useState<"pickup" | "delivery">("pickup");
  const [deliveryLocation, setDeliveryLocation] = useState("");
  const [customerNote, setCustomerNote] = useState("");
  const [rows, setRows] = useState<Row[]>(() => [
    { key: nextKey++, productId: "", quantity: "1" },
  ]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      const { data, error: loadError } = await supabase
        .from("products")
        .select("id, name, price, stock")
        .eq("shop_id", shopId)
        .eq("is_active", true)
        .order("name", { ascending: true });

      if (!active) return;
      if (loadError) {
        setError("Could not load products. Please try again.");
      } else {
        setProducts((data as Product[]) ?? []);
      }
      setLoadingProducts(false);
    }, 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [shopId]);

  function updateRow(key: number, patch: Partial<Row>) {
    setRows((prev) =>
      prev.map((row) => (row.key === key ? { ...row, ...patch } : row))
    );
  }

  function addRow() {
    setRows((prev) => [
      ...prev,
      { key: nextKey++, productId: "", quantity: "1" },
    ]);
  }

  function removeRow(key: number) {
    setRows((prev) =>
      prev.length === 1
        ? [{ key: nextKey++, productId: "", quantity: "1" }]
        : prev.filter((row) => row.key !== key)
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const name = customer.trim();
    if (name.length < 2) {
      setError("Enter the customer's name.");
      return;
    }

    const digits = phone.replace(/\D/g, "");
    if (!/^0[67]\d{8}$/.test(digits)) {
      setError(
        "Enter a valid Tanzanian mobile number starting with 06 or 07 (10 digits)."
      );
      return;
    }

    const location = deliveryLocation.trim();
    if (fulfillmentType === "delivery" && location.length < 2) {
      setError("Enter the delivery location.");
      return;
    }
    if (customerNote.trim().length > 500) {
      setError("Additional notes are too long.");
      return;
    }

    const byId = new Map(
      products.map((product) => [String(product.id), product])
    );
    const seen = new Set<string>();
    const items: { id: string; quantity: number }[] = [];

    for (const row of rows) {
      if (!row.productId) {
        setError("Choose a product for every row, or remove empty rows.");
        return;
      }

      const product = byId.get(row.productId);
      if (!product) {
        setError("One of these products is no longer available.");
        return;
      }

      const quantity = Number(row.quantity);
      if (!Number.isInteger(quantity) || quantity < 1) {
        setError("Quantity must be a whole number of at least 1.");
        return;
      }

      const stock = Number(product.stock) || 0;
      if (quantity > stock) {
        setError(`Only ${stock} of ${product.name} left in stock.`);
        return;
      }

      if (seen.has(row.productId)) {
        setError("Each product can only appear once. Combine quantities in one row.");
        return;
      }

      seen.add(row.productId);
      items.push({ id: row.productId, quantity });
    }

    if (items.length === 0) {
      setError("Add at least one product.");
      return;
    }

    const idempotencyKey =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `manual-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

    setSaving(true);

    const { error: rpcError } = await supabase.rpc("place_order", {
      p_shop_id: shopId,
      p_customer_name: name,
      p_customer_phone: digits,
      p_items: items,
      p_idempotency_key: idempotencyKey,
      p_fulfillment_type: fulfillmentType,
      p_delivery_location: fulfillmentType === "delivery" ? location : null,
      p_customer_note: customerNote.trim() || null,
    });

    setSaving(false);

    if (rpcError) {
      setError(friendlyOrderError(rpcError.message));
      return;
    }

    onCreated();
    onClose();
  }

  return (
    <div className="no-overlay" onClick={onClose}>
      <style>{styles}</style>
      <div
        className="no-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="no-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="no-header">
          <h2 id="no-title">New order</h2>
          <button
            type="button"
            className="no-close"
            onClick={onClose}
            aria-label="Close"
          >
            x
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="no-field">
            <label htmlFor="no-customer">Customer name</label>
            <input
              id="no-customer"
              type="text"
              value={customer}
              onChange={(event) => setCustomer(event.target.value)}
              placeholder="e.g. John Doe"
              autoComplete="name"
              required
            />
          </div>

          <div className="no-field">
            <label htmlFor="no-phone">Phone number</label>
            <input
              id="no-phone"
              type="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="0712345678"
              autoComplete="tel"
              inputMode="tel"
              required
            />
          </div>

          <div className="no-field">
            <span className="no-label">Delivery option</span>
            <div className="no-radios">
              <label className="no-radio"><input type="radio" name="fulfillmentType" value="pickup" checked={fulfillmentType === "pickup"} onChange={() => setFulfillmentType("pickup")} /> <span>I&apos;ll pick it up</span></label>
              <label className="no-radio"><input type="radio" name="fulfillmentType" value="delivery" checked={fulfillmentType === "delivery"} onChange={() => setFulfillmentType("delivery")} /> <span>Deliver to me</span></label>
            </div>
          </div>

          {fulfillmentType === "delivery" && (
            <div className="no-field">
              <label htmlFor="no-location">Where are you located?</label>
              <input id="no-location" type="text" value={deliveryLocation} onChange={(event) => setDeliveryLocation(event.target.value)} placeholder="e.g. Sinza, near Sam Nujoma Rd" maxLength={200} required />
              <p className="no-help">Delivery cost is agreed with the seller.</p>
            </div>
          )}

          <div className="no-field">
            <label htmlFor="no-note">Additional notes (optional)</label>
            <textarea id="no-note" className="no-textarea" value={customerNote} onChange={(event) => setCustomerNote(event.target.value)} placeholder="Anything else the seller should know?" maxLength={500} rows={3} />
          </div>

          <div className="no-items-head">
            <strong>Products</strong>
            <button type="button" className="no-add" onClick={addRow}>
              + Add product
            </button>
          </div>

          {loadingProducts ? (
            <SkeletonLoader label="Loading products..." size={22} inline />
          ) : products.length === 0 ? (
            <p className="no-hint">Add active products before creating an order.</p>
          ) : (
            <div className="no-rows">
              {rows.map((row) => (
                <div key={row.key} className="no-row">
                  <select
                    className="no-select"
                    value={row.productId}
                    onChange={(event) =>
                      updateRow(row.key, { productId: event.target.value })
                    }
                    aria-label="Product"
                    required
                  >
                    <option value="">Choose a product</option>
                    {products.map((product) => (
                      <option key={product.id} value={String(product.id)}>
                        {product.name} - TZS {Number(product.price || 0).toLocaleString()} ({Number(product.stock) || 0} left)
                      </option>
                    ))}
                  </select>

                  <input
                    className="no-qty"
                    type="number"
                    min="1"
                    step="1"
                    value={row.quantity}
                    onChange={(event) =>
                      updateRow(row.key, { quantity: event.target.value })
                    }
                    aria-label="Quantity"
                    required
                  />

                  <button
                    type="button"
                    className="no-remove"
                    onClick={() => removeRow(row.key)}
                    aria-label="Remove product"
                  >
                    x
                  </button>
                </div>
              ))}
            </div>
          )}

          {error && (
            <p role="alert" className="no-error">
              {error}
            </p>
          )}

          <div className="no-actions">
            <button
              type="button"
              className="no-cancel"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="no-submit"
              disabled={saving || loadingProducts || products.length === 0}
            >
              {saving ? <SkeletonLoader label="Creating order..." size={20} inline /> : "Create order"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const styles = `
.no-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background: rgba(15, 23, 42, 0.55);
}
.no-dialog {
  width: 100%;
  max-width: 480px;
  max-height: 92vh;
  max-height: 92dvh;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  box-sizing: border-box;
  background: #fff;
  border-radius: 20px 20px 0 0;
  padding: 20px 18px calc(24px + env(safe-area-inset-bottom, 0px));
  color: #0f172a;
}
@media (min-width: 640px) {
  .no-overlay { align-items: center; padding: 16px; }
  .no-dialog { border-radius: 18px; padding: 24px; }
}
.no-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 18px;
}
.no-header h2 { margin: 0; font-size: 20px; font-weight: 700; }
.no-close {
  flex: none;
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: 10px;
  background: #f1f5f9;
  color: #334155;
  font-size: 16px;
  cursor: pointer;
}
.no-field { margin-bottom: 16px; }
.no-field label, .no-label {
  display: block;
  margin-bottom: 6px;
  font-size: 14px;
  font-weight: 600;
  color: #334155;
}
.no-field input {
  width: 100%;
  box-sizing: border-box;
  padding: 12px 14px;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  background: #fff;
  font-size: 16px;
  color: #0f172a;
  outline: none;
}
.no-field input:focus, .no-textarea:focus { border-color: #0d9488; box-shadow: 0 0 0 3px rgba(13, 148, 136, 0.15); outline: none; }
.no-radios { display: grid; gap: 8px; }
.no-radio { display: flex; align-items: center; gap: 10px; font-size: 14px; color: #0f172a; cursor: pointer; }
.no-radio input { width: 16px; height: 16px; }
.no-help { margin: 6px 0 0; font-size: 12px; color: #64748b; line-height: 1.4; }
.no-textarea { width: 100%; box-sizing: border-box; padding: 12px 14px; border: 1px solid #cbd5e1; border-radius: 10px; background: #fff; font-size: 15px; color: #0f172a; resize: vertical; font-family: inherit; }
.no-items-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 8px;
  font-size: 14px;
}
.no-add {
  border: 0;
  background: transparent;
  color: #0f766e;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}
.no-rows { display: grid; gap: 10px; }
.no-row { display: grid; grid-template-columns: minmax(0, 1fr) 74px 36px; gap: 8px; align-items: center; }
.no-select, .no-qty {
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  height: 44px;
  padding: 0 10px;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  background: #fff;
  font-size: 15px;
  color: #0f172a;
}
.no-remove {
  height: 44px;
  border: 0;
  border-radius: 10px;
  background: #f1f5f9;
  color: #475569;
  font-size: 16px;
  cursor: pointer;
}
.no-hint { margin: 8px 0 0; font-size: 14px; color: #64748b; }
.no-error {
  margin: 14px 0 0;
  padding: 10px 12px;
  border-radius: 10px;
  background: #fef2f2;
  color: #b91c1c;
  font-size: 14px;
  line-height: 1.5;
}
.no-actions { display: flex; gap: 10px; margin-top: 20px; }
.no-cancel, .no-submit {
  flex: 1;
  min-height: 46px;
  border-radius: 10px;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
}
.no-cancel { border: 1px solid #cbd5e1; background: #fff; color: #334155; }
.no-submit { border: 0; background: #0f766e; color: #fff; }
.no-submit:disabled, .no-cancel:disabled { opacity: 0.6; cursor: not-allowed; }
@media (max-width: 380px) {
  .no-row { grid-template-columns: minmax(0, 1fr) 66px 34px; gap: 6px; }
}
`;
