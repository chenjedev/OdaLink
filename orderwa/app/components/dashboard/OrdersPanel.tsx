"use client";

import { useState } from "react";
import {
  ChevronDown,
  MessageCircle,
  Phone,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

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
  created_at: string;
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
  onStatusChanged,
  initialStatus = "all",
  initialDate = "",
  initialQuery = "",
}: {
  orders: Order[];
  lang: Lang;
  onStatusChanged: (id: number | string, status: string) => void;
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
  const [error, setError] = useState("");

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
      return;
    }

    onStatusChanged(orderId, newStatus);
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
        {["all", ...STATUSES].map((s) => (
          <button
            key={s}
            type="button"
            className={`op-tab${statusFilter === s ? " is-active" : ""}`}
            onClick={() => setStatusFilter(s)}
          >
            {s === "all" ? t("All", "Zote") : statusLabel(s)}
          </button>
        ))}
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

      {/* Count + clear */}
      <div className="op-bar">
        <span>
          {filtered.length} {t("orders", "oda")}
        </span>
        {hasFilters && (
          <button type="button" className="op-clear" onClick={clearFilters}>
            {t("Clear filters", "Futa vichujio")}
          </button>
        )}
      </div>

      {error && <p className="op-error">{error}</p>}

      {/* Orders */}
      {filtered.map((o) => {
        const open =
          openId === o.id || (!openId && deepLinkedOrder?.id === o.id);
        const customer = niceName(o.customer_name);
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
                  {Number(o.total).toLocaleString()} TZS ·{" "}
                  {formatDate(o.created_at)}
                </div>

                <ChevronDown
                  size={18}
                  className={`op-chevron${open ? " is-open" : ""}`}
                />
              </button>

              <div className="op-row-actions">
                <span
                  className={`op-badge op-badge-${o.status.toLowerCase()}`}
                >
                  {statusLabel(o.status)}
                </span>

                <div className="op-contact">
                  <a className="op-btn" href={`tel:${toIntl(o.customer_phone)}`}>
                    <Phone size={16} />
                    <span>{o.customer_phone}</span>
                  </a>

                  <a
                    className="op-btn op-btn-wa"
                    href={toWhatsApp(o.customer_phone, greeting)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MessageCircle size={16} />
                    <span>WhatsApp</span>
                  </a>
                </div>

                <select
                  className="op-select"
                  value={o.status}
                  disabled={o.status === "cancelled"}
                  onChange={(e) =>
                    void handleStatusChange(o.id, e.target.value)
                  }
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

            {open && (
              <div className="op-detail" id={`op-items-${String(o.id)}`}>
                <p className="op-items">{itemsSummary(o.items) || "—"}</p>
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
  );
}
