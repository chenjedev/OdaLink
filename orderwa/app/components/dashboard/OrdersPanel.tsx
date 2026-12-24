"use client";

import { useEffect, useRef, useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  CreditCard,
  Download,
  Eye,
  FileText,
  LayoutGrid,
  MapPin,
  MessageCircle,
  Package,
  Plus,
  Phone,
  Search,
  Truck,
  X,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { orderCode } from "@/lib/orderCode";
import SkeletonLoader from "../SkeletonLoader";
import NewOrderForm from "./NewOrderForm";

export type OrderItem = {
  product_id: number | string;
  name: string;
  price: number;
  quantity: number;
  image_url?: string | null;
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

function toIntl(phone: string) {
  const digits = (phone ?? "").replace(/\D/g, "");
  return digits.startsWith("0") ? "+255" + digits.slice(1) : "+" + digits;
}

function toWhatsApp(phone: string, text?: string) {
  const digits = (phone ?? "").replace(/\D/g, "");
  const intl = digits.startsWith("0") ? "255" + digits.slice(1) : digits;
  const query = text ? `?text=${encodeURIComponent(text)}` : "";
  return `https://wa.me/${intl}${query}`;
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
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  const statusMenuRef = useRef<HTMLDivElement>(null);
  const [openId, setOpenId] = useState<number | string | null>(null);
  const [closedQuery, setClosedQuery] = useState("");
  const [showNewOrder, setShowNewOrder] = useState(false);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState<number | string | null>(null);
  const [proofOrder, setProofOrder] = useState<Order | null>(null);
  const [proofs, setProofs] = useState<PaymentProof[]>([]);
  const [proofLoading, setProofLoading] = useState(false);
  const [productImages, setProductImages] = useState<Record<string, string>>({});

  useEffect(() => {
    const productIds = [...new Set(orders.flatMap((order) => order.items || []).map((item) => String(item.product_id)).filter(Boolean))];
    if (!productIds.length) {
      setProductImages({});
      return;
    }

    let active = true;
    void supabase
      .from("products")
      .select("id, image_url")
      .eq("shop_id", shopId)
      .in("id", productIds)
      .then(({ data }) => {
        if (!active) return;
        const next: Record<string, string> = {};
        for (const product of data || []) {
          if (product.image_url) next[String(product.id)] = product.image_url;
        }
        setProductImages(next);
      });

    return () => { active = false; };
  }, [orders, shopId]);

  useEffect(() => {
    if (!statusMenuOpen) return;
    const closeOnOutside = (event: PointerEvent) => {
      if (!statusMenuRef.current?.contains(event.target as Node)) setStatusMenuOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setStatusMenuOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [statusMenuOpen]);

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

  function dateInputLabel(value: string) {
    if (!value) return "DD/MM/YYYY";
    const [year, month, day] = value.split("-");
    return `${day}/${month}/${year}`;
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
  const codeQuery = q.startsWith("#") ? q.slice(1) : q;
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
      o.id.toString().includes(q) ||
      (codeQuery.length > 0 && orderCode(o.id).toLowerCase().includes(codeQuery));

    const created = new Date(o.created_at);
    const dateMatch =
      (!fromDate || created >= fromDate) && (!toDate || created <= toDate);

    return statusMatch && searchMatch && dateMatch;
  });

  function exportFilteredOrders() {
    const headers = ["Order", "Customer", "Phone", "Status", "Payment", "Fulfillment", "Delivery location", "Customer note", "Total (TZS)", "Created at", "Items"];
    const csvCell = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const rows = filtered.map((order) => [
      `#${orderCode(order.id)}`,
      niceName(order.customer_name),
      order.customer_phone,
      order.status,
      order.payment_status || "unpaid",
      order.fulfillment_type || "pickup",
      order.delivery_location || "",
      order.customer_note || "",
      order.total,
      order.created_at,
      itemsSummary(order.items),
    ]);
    const csv = [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  const datesActive = Boolean(from || to);
  const hasFilters = Boolean(search || statusFilter !== "all" || datesActive);

  return (
    <div className="op-root">
      {/* Status tabs */}
      <div className="op-tabs">
        <div className="op-status-tabs">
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
        <div className="op-status-mobile-wrap" ref={statusMenuRef}>
          <button
            type="button"
            className="op-status-mobile"
            onClick={() => setStatusMenuOpen((open) => !open)}
            aria-haspopup="listbox"
            aria-expanded={statusMenuOpen}
            aria-label={t("Filter orders by status", "Chuja oda kwa hali")}
          >
            <LayoutGrid size={18} aria-hidden="true" />
            <span>{statusFilter === "all" ? t("All orders", "Oda zote") : statusLabel(statusFilter)} ({statusFilter === "all" ? orders.length : orders.filter((o) => o.status.toLowerCase() === statusFilter).length})</span>
            <ChevronDown className={statusMenuOpen ? "is-open" : ""} size={17} aria-hidden="true" />
          </button>
          {statusMenuOpen && (
            <div className="op-status-menu" role="listbox" aria-label={t("Order status", "Hali ya oda")}>
              {["all", ...STATUSES].map((s) => {
                const count = s === "all" ? orders.length : orders.filter((o) => o.status.toLowerCase() === s).length;
                const label = s === "all" ? t("All orders", "Oda zote") : statusLabel(s);
                return (
                  <button key={s} type="button" role="option" aria-selected={statusFilter === s} className={`op-status-option op-status-option-${s}${statusFilter === s ? " is-selected" : ""}`} onClick={() => { setStatusFilter(s); setStatusMenuOpen(false); }}>
                    <span className="op-status-dot" />
                    <span>{label}</span>
                    <small>{count}</small>
                  </button>
                );
              })}
            </div>
          )}
        </div>
        <div className="op-toolbar-actions">
          <button type="button" className={`op-tool-btn${datesActive ? " has-active-filter" : ""}`} onClick={() => setShowDates((v) => !v)} aria-label={t("Filter by date", "Chuja kwa tarehe")} title={t("Filter by date", "Chuja kwa tarehe")}><CalendarDays size={18} />{datesActive && <span className="op-dot" />}</button>
          <button type="button" className="op-tool-btn op-export-btn" onClick={exportFilteredOrders} disabled={filtered.length === 0} aria-label={t("Export orders", "Pakua oda")} title={t("Export filtered orders", "Pakua oda zilizochujwa")}><Download size={17} /><span>{t("Export", "Pakua")}</span></button>
        </div>
      </div>

      {/* Search and create order */}
      <div className="op-searchbar">
        <label className="op-search-field">
          <Search size={20} aria-hidden="true" />
          <input
            type="search"
            placeholder={t("Search orders", "Tafuta oda")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label={t("Search orders", "Tafuta oda")}
          />
          {hasFilters && <button type="button" className="op-clear" onClick={clearFilters}>{t("Clear", "Futa")}</button>}
        </label>
        <button type="button" className="op-new-btn" disabled={!acceptsOrders} title={acceptsOrders ? undefined : "New orders are disabled while your shop is disabled."} onClick={() => setShowNewOrder(true)}><Plus size={17} />{t("New order", "Oda mpya")}</button>
      </div>

      {/* Dates: only visible after tapping the filter icon */}
      {showDates && (
        <div className="op-datepanel">
          <label className="op-date">
            <span>{t("From", "Kuanzia")}</span>
            <div className="op-date-control">
              <span className={`op-date-value${from ? "" : " is-placeholder"}`}>{dateInputLabel(from)}</span>
              <CalendarDays size={17} aria-hidden="true" />
              <input type="date" lang={lang === "sw" ? "sw-TZ" : "en-GB"} value={from} onChange={(event) => handleFromChange(event.target.value)} aria-label={t("From date, day month year", "Tarehe ya kuanzia, siku mwezi mwaka")} />
            </div>
          </label>
          <label className="op-date">
            <span>{t("To", "Hadi")}</span>
            <div className="op-date-control">
              <span className={`op-date-value${to ? "" : " is-placeholder"}`}>{dateInputLabel(to)}</span>
              <CalendarDays size={17} aria-hidden="true" />
              <input type="date" lang={lang === "sw" ? "sw-TZ" : "en-GB"} value={to} min={from || undefined} onChange={(event) => handleToChange(event.target.value)} aria-label={t("To date, day month year", "Tarehe ya mwisho, siku mwezi mwaka")} />
            </div>
          </label>
        </div>
      )}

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
      <div className="op-order-list">
      {filtered.map((o) => {
        const open =
          openId === o.id || (!openId && deepLinkedOrder?.id === o.id);
        const customer = niceName(o.customer_name);
        const paymentStatus = (o.payment_status || "unpaid").toLowerCase();
        const orderStatus = (o.status || "").toLowerCase();
        const canShowSubmittedPayment = ["confirmed", "delivered"].includes(orderStatus);
        const visiblePaymentStatus =
          paymentStatus === "submitted" && !canShowSubmittedPayment
            ? "—"
            : paymentStatus;
        const fulfillment = (o.fulfillment_type || "pickup").toLowerCase();
        const deliveryLocation = (o.delivery_location || "").trim();
        const customerNote = (o.customer_note || "").trim();
        const greeting = t(
          `Hello ${customer}, this is about your order #${orderCode(o.id)}.`,
          `Habari ${customer}, kuhusu oda yako #${orderCode(o.id)}.`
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
                style={{ display: "flex", alignItems: "center", gap: 10 }}
                onClick={toggleOpen}
                aria-expanded={open}
                aria-controls={`op-items-${String(o.id)}`}
              >
                <span className="op-row-customer" style={{ flex: "1 1 auto", minWidth: 0 }}>
                  <small style={{ color: "#0f766e", fontSize: 10, fontWeight: 800, lineHeight: 1.1 }}>
                    #{orderCode(o.id)}
                  </small>
                  <strong>{customer}</strong>
                  <small className="op-row-fulfill">
                    {fulfillment === "delivery" ? t("Delivery", "Delivery") : t("Pickup", "Pickup")}
                  </small>
                </span>
                <div className="op-row-sub">
                  {itemsSummary(o.items) || "—"}
                </div>
                <div className="op-row-fulfill">
                  {fulfillment === "delivery" ? t("Delivery", "Delivery") : t("Pickup", "Pickup")}
                  {fulfillment === "delivery" && deliveryLocation ? ` · ${deliveryLocation}` : ""}
                </div>
                <div className="op-row-meta" style={{ flex: "none", marginLeft: "auto" }}>
                  <strong>{Number(o.total).toLocaleString()} TZS</strong>
                  <span>{formatDate(o.created_at)}</span>
                </div>
              </button>

              <div className="op-row-actions">
                <select
                  className={`op-status-quick op-status-quick-${o.status.toLowerCase()}`}
                  value={o.status}
                  disabled={o.status === "cancelled" || updatingId === o.id}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => void handleStatusChange(o.id, e.target.value)}
                  aria-label={t("Change order status", "Badilisha hali ya oda")}
                >
                  {STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
                </select>
                <div className="op-contact">
                  <a className="op-icon-btn" href={`tel:${toIntl(o.customer_phone)}`} title={t("Call customer", "Piga mteja")} aria-label={t("Call customer", "Piga mteja")}>
                    <Phone size={16} />
                  </a>
                  <a className="op-icon-btn op-icon-btn-wa" href={toWhatsApp(o.customer_phone, greeting)} target="_blank" rel="noopener noreferrer" title="WhatsApp" aria-label="WhatsApp">
                    <MessageCircle size={16} />
                  </a>
                </div>
              </div>
            </div>

            {open && (
              <div className="op-detail" id={`op-items-${String(o.id)}`}>
                <section className="op-products-panel">
                  <h3><Package size={20} />{t("Products", "Bidhaa")} ({o.items?.length || 0} {t("items", "bidhaa")})</h3>
                  <div className="op-product-list">
                    {(o.items || []).map((item, index) => (
                      <div className="op-product" key={`${item.product_id}-${index}`}>
                        {(item.image_url || productImages[String(item.product_id)]) ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img className="op-product-image" src={item.image_url || productImages[String(item.product_id)]} alt={item.name} />
                        ) : <span className="op-product-placeholder"><Package size={20} /></span>}
                        <strong>{item.name}</strong>
                        <span className="op-product-qty">x{item.quantity}</span>
                        <b>{(Number(item.price) * Number(item.quantity)).toLocaleString()} TZS</b>
                      </div>
                    ))}
                    {(!o.items || o.items.length === 0) && <p className="op-items">—</p>}
                  </div>
                </section>
                <section className="op-order-details">
                  <h3><Package size={20} />{t("Order details", "Maelezo ya oda")}</h3>
                  <div className="op-detail-list">
                    <div className="op-detail-item"><CreditCard size={19} /><span><small>{t("Payment", "Malipo")}</small><strong>{visiblePaymentStatus === "—" ? "—" : paymentLabel(visiblePaymentStatus)}</strong></span></div>
                    <div className="op-detail-item">{fulfillment === "delivery" ? <Truck size={19} /> : <Package size={19} />}<span><small>{t("Fulfillment", "Namna ya kupokea")}</small><strong>{fulfillment === "delivery" ? t("Delivery", "Delivery") : t("Customer pickup", "Mteja anachukua")}</strong></span></div>
                    {fulfillment === "delivery" && deliveryLocation && <div className="op-detail-item"><MapPin size={19} /><span><small>{t("Delivery location", "Mahali pa delivery")}</small><strong>{deliveryLocation}</strong></span></div>}
                    {customerNote && <div className="op-detail-item"><FileText size={19} /><span><small>{t("Customer note", "Maelezo ya mteja")}</small><strong>{customerNote}</strong></span></div>}
                    <div className="op-detail-item"><Phone size={19} /><span><small>{t("Phone", "Simu")}</small><strong>{o.customer_phone || "—"}</strong></span></div>
                    {["submitted", "verified", "rejected"].includes(paymentStatus) && <button type="button" className="op-proof-link" onClick={() => void openPaymentProof(o)}><Eye size={16} />{t("View payment proof", "Ona uthibitisho wa malipo")}</button>}
                  </div>
                </section>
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
      </div>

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
                <strong>#{orderCode(proofOrder.id)} · {niceName(proofOrder.customer_name)}</strong>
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
                <SkeletonLoader label={t("Loading proof...", "Inapakia uthibitisho...")} size={28} />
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
