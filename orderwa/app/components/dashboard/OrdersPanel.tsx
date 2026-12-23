"use client";

import { useState } from "react";
import {
  ChevronDown,
  Eye,
  MessageCircle,
  Phone,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import NewOrderForm from "./NewOrderForm";

export type OrderItem = {
  product_id: number | string;
  name: string;
  price: number;
  quantity: number;
};

export type Order = {
  id: number | string;
  customer_name: string;
  customer_phone: string;
  items: OrderItem[];
  total: number;
  status: string;
  payment_status?: string;
  payment_method?: string;
  payment_reference?: string;
  payment_proof_note?: string;
  status_history?: Array<{ status?: string; at?: string; actor?: string }>;
  created_at: string;
  fulfillment_type?: string;
  delivery_location?: string | null;
  customer_note?: string | null;
};

type PaymentProof = {
  id: string;
  file_name?: string;
  mime_type?: string;
  content_base64?: string;
  sms_text?: string;
  status?: string;
  created_at?: string;
};

type Lang = "en" | "sw";

const STATUSES = ["pending", "confirmed", "delivered", "cancelled"];

export function itemsSummary(items: OrderItem[]) {
  if (!Array.isArray(items)) return "";
  return items.map((i) => `${i.name} x${i.quantity}`).join(", ");
}

// "AGNES MICHAEL" / "halima" -> "Agnes Michael" / "Halima"
export function niceName(name: string) {
  return (name ?? "")
    .trim()
    .toLowerCase()
    .replace(/(^|[\s'-])(\p{L})/gu, (_m, sep: string, ch: string) => {
      return sep + ch.toUpperCase();
    });
}

// Assumes Tanzanian numbers: 0712... becomes 255712...
function toWhatsApp(phone: string, text?: string) {
  const digits = (phone ?? "").replace(/\D/g, "");
  const intl = digits.startsWith("0") ? "255" + digits.slice(1) : digits;
  const query = text ? `?text=${encodeURIComponent(text)}` : "";
  return `https://wa.me/${intl}${query}`;
}

// International format for the dialer: 0712... becomes +255712...
function toIntl(phone: string) {
  const digits = (phone ?? "").replace(/\D/g, "");
  return digits.startsWith("0") ? "+255" + digits.slice(1) : "+" + digits;
}

export default function OrdersPanel({
  orders,
  lang,
  shopId,
  acceptsOrders = true,
  onStatusChanged,
  onOrderCreated,
  initialStatus = "all",
  initialDate = "",
  initialQuery = "",
}: {
  orders: Order[];
  lang: Lang;
  shopId: string;
  acceptsOrders?: boolean;
  onStatusChanged: (id: number | string, status: string) => void;
  onOrderCreated?: () => void;
  initialStatus?: string;
  initialDate?: string;
  initialQuery?: string;
}) {
  const [search, setSearch] = useState(initialQuery);
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [from, setFrom] = useState(initialDate);
  const [to, setTo] = useState(initialDate);
  const [showDates, setShowDates] = useState(Boolean(initialDate));
  const [openId, setOpenId] = useState<number | string | null>(null);
  const [closedQuery, setClosedQuery] = useState("");
  const [showNewOrder, setShowNewOrder] = useState(false);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState<number | string | null>(null);
  const [proofOrder, setProofOrder] = useState<Order | null>(null);
  const [proofs, setProofs] = useState<PaymentProof[]>([]);
  const [proofLoading, setProofLoading] = useState(false);

  const t = (en: string, sw: string) => (lang === "en" ? en : sw);

  function statusLabel(status: string) {
    if (lang === "en") return status;
    const labels: Record<string, string> = {
      pending: "Inasubiri",
      confirmed: "Imethibitishwa",
      delivered: "Imefikishwa",
      cancelled: "Imeghairiwa",
    };
    return labels[status.toLowerCase()] ?? status;
  }

  function paymentLabel(status?: string) {
    const normalized = (status || "unpaid").toLowerCase();
    if (lang === "en") return normalized;
    const labels: Record<string, string> = {
      submitted: "Imewasilishwa",
      verified: "Imethibitishwa",
      rejected: "Imekataliwa",
    };
    return labels[normalized] ?? normalized;
  }

  async function openPaymentProof(order: Order) {
    setProofOrder(order);
    setProofs([]);
    setProofLoading(true);

    try {
      const params = new URLSearchParams({
        id: String(order.id),
        phone: order.customer_phone,
      });
      const response = await fetch(`/api/orders/${encodeURIComponent(order.id)}?${params}`, {
        cache: "no-store",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Could not load payment proof.");
      setProofs(Array.isArray(data.proofs) ? data.proofs : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load payment proof.");
    } finally {
      setProofLoading(false);
    }
  }

  function closePaymentProof() {
    setProofOrder(null);
    setProofs([]);
  }

  function formatDate(value: string) {
    const d = new Date(value);
    const loc = lang === "sw" ? "sw-TZ" : "en-GB";
    const day = d.toLocaleDateString(loc, { day: "numeric", month: "short" });
    const time = d.toLocaleTimeString(loc, {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    return `${day} ${time}`;
  }

  // Picking "From" starts "To" on the same day, and "To" can never be before "From".
  function handleFromChange(value: string) {
    setFrom(value);
    if (value && (!to || to < value)) setTo(value);
  }

  function handleToChange(value: string) {
    setTo(from && value && value < from ? from : value);
  }

  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
    setFrom("");
    setTo("");
  }

  async function handleStatusChange(
    orderId: number | string,
    newStatus: string
  ) {
    if (updatingId !== null) return;
    setError("");

    // Cancelling is permanent (stock goes back), so ask first.
    if (newStatus === "cancelled") {
      const ok = window.confirm(
        t(
          "Cancel this order? The stock will be returned and the order cannot be reopened.",
          "Umeghairi oda hii? Bidhaa zitarudishwa kwenye stoo na oda hii haitaweza kufunguliwa tena."
        )
      );
      if (!ok) return;
    }

      setUpdatingId(orderId);

    const { data, error: updateErr } = await supabase.rpc("set_order_status", {
      p_order_id: orderId,
      p_status: newStatus,
      p_actor: "seller",
    });

    if (updateErr || !data) {
      console.error("Update status failed:", updateErr?.message);
      setError(
        updateErr?.message ||
          t("Could not update the status", "Imeshindwa kubadilisha hali ya oda")
      );
      setUpdatingId(null);
      return;
    }

    onStatusChanged(orderId, newStatus);
    setUpdatingId(null);
  }

  const q = search.trim().toLowerCase();
  const deepLinkedOrder =
    initialQuery && closedQuery !== initialQuery
      ? orders.find((o) => String(o.id) === initialQuery)
      : undefined;
  const fromDate = from ? new Date(`${from}T00:00:00`) : null;
  const toDate = to ? new Date(`${to}T23:59:59.999`) : null;

  const filtered = orders.filter((o) => {
    const statusMatch =
      statusFilter === "all" || o.status.toLowerCase() === statusFilter;

    const searchMatch =
      !q ||
      (o.customer_name ?? "").toLowerCase().includes(q) ||
      (o.customer_phone ?? "").includes(q) ||
      itemsSummary(o.items).toLowerCase().includes(q) ||
      o.id.toString().includes(q);

    const created = new Date(o.created_at);
    const dateMatch =
      (!fromDate || created >= fromDate) && (!toDate || created <= toDate);

    return statusMatch && searchMatch && dateMatch;
  });

  const datesActive = Boolean(from || to);
  const hasFilters = Boolean(search || statusFilter !== "all" || datesActive);

  return (
    <div className="op-root">
      {/* Status tabs */}
      <div className="op-tabs">
        {["all", ...STATUSES].map((s) => {
          const count =
            s === "all"
              ? orders.length
              : orders.filter((o) => o.status.toLowerCase() === s).length;
          return (
            <button
              key={s}
              type="button"
              className={`op-tab${statusFilter === s ? " is-active" : ""}`}
              onClick={() => setStatusFilter(s)}
            >
              {s === "all" ? t("All", "Zote") : statusLabel(s)}
              <span className="op-tab-count">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Search + filter icon */}
      <div className="op-searchbar">
        <Search size={20} />
        <input
          type="search"
          placeholder={t("Search orders", "Tafuta oda")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button
          type="button"
          className={`op-filter-btn${showDates ? " is-open" : ""}`}
          onClick={() => setShowDates((v) => !v)}
          aria-label={t("Filter by date", "Chuja kwa tarehe")}
        >
          <SlidersHorizontal size={20} />
          {datesActive && <span className="op-dot" />}
        </button>
      </div>

      {/* Dates: only visible after tapping the filter icon */}
      {showDates && (
        <div className="op-datepanel">
          <label className="op-date">
            <span>{t("From", "Kuanzia")}</span>
            <input
              type="date"
              value={from}
              onChange={(e) => handleFromChange(e.target.value)}
            />
          </label>

          <label className="op-date">
            <span>{t("To", "Hadi")}</span>
            <input
              type="date"
              value={to}
              min={from || undefined}
              onChange={(e) => handleToChange(e.target.value)}
            />
          </label>
        </div>
      )}

      {/* Count + clear + new order */}
      <div className="op-bar">
        <span>
          {filtered.length} {t("orders", "oda")}
        </span>
        <div className="op-bar-actions">
          {hasFilters && (
            <button type="button" className="op-clear" onClick={clearFilters}>
              {t("Clear filters", "Futa vichujio")}
            </button>
          )}
          <button
            type="button"
            className="op-new-btn"
            disabled={!acceptsOrders}
            title={
              acceptsOrders
                ? undefined
                : "New orders are disabled while your shop is disabled."
            }
            onClick={() => setShowNewOrder(true)}
          >
            + {t("New order", "Oda mpya")}
          </button>
        </div>
      </div>

      {!acceptsOrders && (
        <p className="op-disabled-note" role="status">
          New orders are disabled while your shop is disabled.
        </p>
      )}

      {error && <p className="op-error">{error}</p>}

      {showNewOrder && (
        <NewOrderForm
          shopId={shopId}
          onClose={() => setShowNewOrder(false)}
          onCreated={() => onOrderCreated?.()}
        />
      )}

      {/* Orders */}
      {filtered.map((o) => {
        const open =
          openId === o.id || (!openId && deepLinkedOrder?.id === o.id);
        const customer = niceName(o.customer_name);
        const paymentStatus = (o.payment_status || "unpaid").toLowerCase();
        const fulfillment = (o.fulfillment_type || "pickup").toLowerCase();
        const deliveryLocation = (o.delivery_location || "").trim();
        const customerNote = (o.customer_note || "").trim();
        const greeting = t(
          `Hello ${customer}, this is about your order #${o.id}.`,
          `Habari ${customer}, kuhusu oda yako #${o.id}.`
        );

        function toggleOpen() {
          if (open) {
            setOpenId(null);
            if (deepLinkedOrder?.id === o.id) setClosedQuery(initialQuery);
            return;
          }

          setOpenId(o.id);
          setClosedQuery("");
        }

        return (
          <div key={o.id} className={`op-row${open ? " is-open" : ""}`}>
            <div className="op-row-main">
              <button
                type="button"
                className="op-row-toggle"
                onClick={toggleOpen}
                aria-expanded={open}
                aria-controls={`op-items-${String(o.id)}`}
              >
                <div className="op-row-title">
                  <span className="op-id">#{o.id}</span>
                  {customer}
                </div>
                <div className="op-row-sub">
                  {itemsSummary(o.items) || "—"}
                </div>
                <div className="op-row-fulfill">
                  {fulfillment === "delivery" ? t("Delivery", "Delivery") : t("Pickup", "Pickup")}
                  {fulfillment === "delivery" && deliveryLocation ? ` · ${deliveryLocation}` : ""}
                </div>
                <div className="op-row-meta">
                  <strong>{Number(o.total).toLocaleString()} TZS</strong>
                  <span>{formatDate(o.created_at)}</span>
                </div>
              </button>

              <div className="op-row-actions">
                <span
                  className={`op-badge op-badge-${o.status.toLowerCase()}`}
                >
                  {statusLabel(o.status)}
                </span>
                {paymentStatus !== "unpaid" && (
                  <span className={`op-payment-badge op-payment-${paymentStatus}`}>
                    {t("Payment", "Malipo")}: {paymentLabel(paymentStatus)}
                  </span>
                )}
                <div className="op-contact">
                  <a
                    className="op-icon-btn"
                    href={`tel:${toIntl(o.customer_phone)}`}
                    title={t("Call customer", "Piga mteja")}
                    aria-label={t("Call customer", "Piga mteja")}
                  >
                    <Phone size={16} />
                  </a>
                  <a
                    className="op-icon-btn op-icon-btn-wa"
                    href={toWhatsApp(o.customer_phone, greeting)}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="WhatsApp"
                    aria-label="WhatsApp"
                  >
                    <MessageCircle size={16} />
                  </a>
                  {["submitted", "verified", "rejected"].includes(paymentStatus) && (
                    <button
                      type="button"
                      className="op-icon-btn"
                      onClick={() => void openPaymentProof(o)}
                      title={t("View payment proof", "Ona uthibitisho wa malipo")}
                      aria-label={t("View payment proof", "Ona uthibitisho wa malipo")}
                    >
                      <Eye size={16} />
                    </button>
                  )}
                </div>
                <ChevronDown
                  size={18}
                  className={`op-chevron${open ? " is-open" : ""}`}
                />
              </div>
            </div>

            {open && (
              <div className="op-detail" id={`op-items-${String(o.id)}`}>
                <div className="op-detail-grid">
                  <div>
                    <span>{t("Items", "Bidhaa")}</span>
                    <p className="op-items">{itemsSummary(o.items) || "—"}</p>
                  </div>
                  <div>
                    <span>{t("Payment", "Malipo")}</span>
                    <strong>{paymentLabel(paymentStatus)}</strong>
                  </div>
                  <div>
                    <span>{t("Total", "Jumla")}</span>
                    <strong>{Number(o.total).toLocaleString()} TZS</strong>
                  </div>
                  <div>
                    <span>{t("Phone", "Simu")}</span>
                    <strong>{o.customer_phone || "—"}</strong>
                  </div>
                  <div>
                    <span>{t("Fulfillment", "Fulfillment")}</span>
                    <strong>{fulfillment === "delivery" ? t("Deliver to customer", "Deliver to customer") : t("Customer pickup", "Customer pickup")}</strong>
                  </div>
                  <div>
                    <span>{t("Delivery location", "Delivery location")}</span>
                    <strong>{fulfillment === "delivery" ? (deliveryLocation || "—") : "—"}</strong>
                  </div>
                  <div className="op-detail-note">
                    <span>{t("Customer note", "Customer note")}</span>
                    <strong>{customerNote || "—"}</strong>
                  </div>
                </div>
                <div className="op-status-row">
                  <span>{t("Change status", "Badilisha hali")}</span>
                  <select
                    className="op-select"
                    value={o.status}
                    disabled={o.status === "cancelled" || updatingId === o.id}
                    onChange={(e) => void handleStatusChange(o.id, e.target.value)}
                    aria-label={t("Change order status", "Badilisha hali ya oda")}
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {statusLabel(s)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>
        );
      })}

      {filtered.length === 0 && (
        <p className="op-empty">
          {orders.length === 0
            ? t("No orders yet.", "Bado hakuna oda.")
            : hasFilters
              ? t("No order matches these filters.", "Hakuna oda inayolingana na vichujio hivi.")
              : t("No orders yet.", "Bado hakuna oda.")}
        </p>
      )}

      {proofOrder && (
        <div className="op-modal-backdrop" role="presentation" onMouseDown={closePaymentProof}>
          <div
            className="op-modal"
            role="dialog"
            aria-modal="true"
            aria-label={t("Payment proof", "Uthibitisho wa malipo")}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="op-modal-head">
              <div>
                <span>{t("Payment proof", "Uthibitisho wa malipo")}</span>
                <strong>#{proofOrder.id} · {niceName(proofOrder.customer_name)}</strong>
              </div>
              <button
                type="button"
                className="op-modal-close"
                onClick={closePaymentProof}
                aria-label={t("Close", "Funga")}
              >
                <X size={18} />
              </button>
            </div>

            <div className="op-modal-body">
              {proofLoading && (
                <p className="op-modal-loading">{t("Loading proof...", "Inapakia uthibitisho...")}</p>
              )}
              {!proofLoading && proofs.length === 0 && (
                <p className="op-modal-loading">
                  {t("No payment proof uploaded.", "Hakuna uthibitisho wa malipo uliowekwa.")}
                </p>
              )}
              {proofs.map((proof) => (
                <div className="op-proof" key={proof.id}>
                  {proof.mime_type?.startsWith("image/") && proof.content_base64 ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`data:${proof.mime_type};base64,${proof.content_base64}`}
                      alt={proof.file_name || t("Payment proof", "Uthibitisho wa malipo")}
                    />
                  ) : (
                    <div className="op-proof-file">
                      {proof.file_name || t("Payment proof", "Uthibitisho wa malipo")}
                    </div>
                  )}
                  {proof.sms_text && (
                    <p className="op-proof-sms">
                      <span>{t("Payment SMS", "SMS ya malipo")}</span>
                      {proof.sms_text}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
