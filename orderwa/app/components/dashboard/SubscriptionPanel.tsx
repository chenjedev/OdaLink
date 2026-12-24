"use client";

import { useEffect, useState } from "react";
import { Copy, CheckCircle2, AlertCircle, Clock } from "lucide-react";
import { supabase } from "@/lib/supabase";
import SkeletonLoader from "../SkeletonLoader";

type PaymentSettings = {
  lipa_number: string;
  account_name: string;
  price: number;
};

type Subscription = {
  paid_until: string | null;
};

type PaymentRow = {
  id: string;
  amount: number;
  transaction_id: string;
  status: string;
  created_at: string;
};

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatTzs(amount: number) {
  return `TZS ${new Intl.NumberFormat("en-US").format(amount)}`;
}

export default function SubscriptionPanel({ shopId, shopName, disabled = false }: { shopId: string; shopName: string; disabled?: boolean }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [settings, setSettings] = useState<PaymentSettings | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [payments, setPayments] = useState<PaymentRow[]>([]);

  const [transactionId, setTransactionId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");
  const [copied, setCopied] = useState<string>("");

  async function loadAll() {
    setLoading(true);
    setError("");

    const [settingsRes, subRes, paymentsRes] = await Promise.all([
      supabase
        .from("payment_settings")
        .select("lipa_number, account_name, price")
        .eq("id", 1)
        .maybeSingle(),
      supabase
        .from("subscriptions")
        .select("paid_until")
        .eq("shop_id", shopId)
        .maybeSingle(),
      supabase
        .from("subscription_payments")
        .select("id, amount, transaction_id, status, created_at")
        .eq("shop_id", shopId)
        .order("created_at", { ascending: false }),
    ]);

    if (settingsRes.error) {
      setError("Could not load payment settings. Please refresh.");
      setLoading(false);
      return;
    }
    if (subRes.error) {
      setError("Could not load subscription status. Please refresh.");
      setLoading(false);
      return;
    }
    if (paymentsRes.error) {
      setError("Could not load payment history. Please refresh.");
      setLoading(false);
      return;
    }

    setSettings((settingsRes.data as PaymentSettings) ?? null);
    setSubscription((subRes.data as Subscription) ?? null);
    setPayments((paymentsRes.data as PaymentRow[]) ?? []);
    setLoading(false);
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadAll();
    }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shopId]);

  const paidUntil = subscription?.paid_until ? new Date(subscription.paid_until) : null;
  const isActive = !!paidUntil && paidUntil.getTime() >= new Date().getTime();

  async function handleCopy(value: string, key: string, label: string) {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      setNotice(`${label} copied.`);
      setTimeout(() => setCopied(""), 1500);
    } catch {
      setNotice("Could not copy. Please copy it manually.");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    setFormSuccess("");
    setNotice("");

    const cleanId = transactionId.trim().toUpperCase();
    if (!cleanId) {
      setFormError("Please enter the Transaction ID.");
      return;
    }
    if (!settings) {
      setFormError("Payment settings are not available. Please try again later.");
      return;
    }

    setSubmitting(true);
    const { error: insertError } = await supabase
      .from("subscription_payments")
      .insert({
        shop_id: shopId,
        amount: settings.price,
        transaction_id: cleanId,
      });

    setSubmitting(false);

    if (insertError) {
      if (insertError.code === "23505") {
        setFormError("This Transaction ID has already been submitted.");
      } else {
        setFormError(insertError.message || "Could not submit payment. Please try again.");
      }
      return;
    }

    const message = [
      "Payment submitted on OdaLink",
      `Shop ID: ${shopId}`,
      `Shop name: ${shopName.trim() || "Shop"}`,
      `Amount: ${formatTzs(settings.price)}`,
      `Transaction ID (reference): ${cleanId}`,
    ].join("\n");

    setTransactionId("");
    setFormSuccess("Payment submitted. Opening WhatsApp...");
    window.location.href = `https://wa.me/255680888967?text=${encodeURIComponent(message)}`;
  }

  if (loading) {
    return <SkeletonLoader label="Loading subscription..." size={42} />;
  }

  if (error) {
    return (
      <div className="dashboard-panel">
        <p style={{ color: "#dc2626", margin: 0 }}>{error}</p>
      </div>
    );
  }

  return (
    <div className="dashboard-panel-stack">
      {notice && <p className="dashboard-live-message" role="status">{notice}</p>}

      <section className="dashboard-panel">
        <p className="dashboard-section-kicker">SUBSCRIPTION STATUS</p>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 8 }}>
          {disabled || !isActive ? (
            <AlertCircle size={22} color="#dc2626" />
          ) : (
            <CheckCircle2 size={22} color="#0f766e" />
          )}
          <div>
            <p style={{ margin: 0, fontWeight: 700, fontSize: 18, color: disabled || !isActive ? "#dc2626" : "#0f766e" }}>
              {disabled ? "Disabled" : isActive ? "Active" : "Expired"}
            </p>
            <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 14 }}>
              {disabled
                ? "Your shop is disabled by an administrator. Customers cannot place orders until it is re-enabled."
                : isActive && paidUntil
                  ? `Your subscription is active until ${formatDate(paidUntil.toISOString())}.`
                  : paidUntil
                    ? `Your subscription expired on ${formatDate(paidUntil.toISOString())}.`
                    : "No active subscription. Please pay to activate your account."}
            </p>
          </div>
        </div>
      </section>

      <section className="dashboard-panel">
        <p className="dashboard-section-kicker">PAYMENT DETAILS</p>
        {!settings ? (
          <p className="dashboard-muted-copy" style={{ marginTop: 8 }}>
            Payment details are not available yet. Please contact support.
          </p>
        ) : (
          <div style={{ marginTop: 10 }}>
            <div className="sub-hero">
              <div>
                <p style={{ margin: 0, fontSize: 13, color: "#6b7280" }}>Amount to pay</p>
                <p style={{ margin: "6px 0 0", fontSize: 32, fontWeight: 800, color: "#0f172a" }}>
                  {formatTzs(settings.price)}
                </p>
                <p style={{ margin: "8px 0 0", fontSize: 14, color: "#64748b", lineHeight: 1.6 }}>
                  Pay with Selcom, then submit your Transaction ID below.
                </p>
              </div>
              <div className="sub-hero-badge">Selcom</div>
            </div>

            <div style={{ display: "grid", gap: 0 }}>
              <div className="sub-pay-row">
                <span className="sub-pay-label">Account name</span>
                <span className="sub-pay-value">{settings.account_name}</span>
                <button
                  type="button"
                  onClick={() => void handleCopy(settings.account_name, "name", "Account name")}
                  aria-label="Copy account name"
                  className="sub-copy-btn"
                >
                  <Copy size={16} />
                  <span>{copied === "name" ? "Copied" : "Copy"}</span>
                </button>
              </div>
              <div className="sub-pay-row">
                <span className="sub-pay-label">Lipa Number</span>
                <span className="sub-pay-value" style={{ fontFamily: "monospace", fontSize: 16 }}>{settings.lipa_number}</span>
                <button
                  type="button"
                  onClick={() => void handleCopy(settings.lipa_number, "lipa", "Lipa Number")}
                  aria-label="Copy Lipa Number"
                  className="sub-copy-btn"
                >
                  <Copy size={16} />
                  <span>{copied === "lipa" ? "Copied" : "Copy"}</span>
                </button>
              </div>
              <div className="sub-pay-row" style={{ borderBottom: "none" }}>
                <span className="sub-pay-label">Amount</span>
                <span className="sub-pay-value">{formatTzs(settings.price)}</span>
                <button
                  type="button"
                  onClick={() => void handleCopy(String(settings.price), "amount", "Amount")}
                  aria-label="Copy amount"
                  className="sub-copy-btn"
                >
                  <Copy size={16} />
                  <span>{copied === "amount" ? "Copied" : "Copy"}</span>
                </button>
              </div>
            </div>

            <div className="sub-steps">
              <p className="sub-steps-title">How to pay</p>
              <div className="sub-step"><span className="sub-step-num">1</span><span>Open Selcom or your mobile money app.</span></div>
              <div className="sub-step"><span className="sub-step-num">2</span><span>Choose “Pay / Lipa” and enter the Lipa Number above.</span></div>
              <div className="sub-step"><span className="sub-step-num">3</span><span>Enter the amount <strong>{formatTzs(settings.price)}</strong> and confirm.</span></div>
              <div className="sub-step"><span className="sub-step-num">4</span><span>Copy the Transaction ID from the SMS and paste it below.</span></div>
            </div>
          </div>
        )}
      </section>

      <section className="dashboard-panel">
        <p className="dashboard-section-kicker">SUBMIT PAYMENT</p>
        <p className="dashboard-muted-copy" style={{ marginTop: 8 }}>
          After paying via Selcom, enter the Transaction ID from your confirmation message.
        </p>

        <form onSubmit={handleSubmit} style={{ marginTop: 14, display: "grid", gap: 12, maxWidth: 420 }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="txn-id" style={{ display: "block", marginBottom: 6, fontSize: 14, fontWeight: 600, color: "#334155" }}>
              Transaction ID
            </label>
            <input
              id="txn-id"
              type="text"
              value={transactionId}
              onChange={(e) => setTransactionId(e.target.value)}
              placeholder="e.g. AB12CD34EF"
              autoComplete="off"
              style={{
                width: "100%",
                boxSizing: "border-box",
                padding: "12px",
                border: "1px solid #d1d5db",
                borderRadius: "8px",
                fontSize: "15px",
              }}
            />
          </div>

          {formError && <p style={{ color: "#dc2626", margin: 0, fontSize: 14 }} role="alert">{formError}</p>}
          {formSuccess && <p style={{ color: "#16a34a", margin: 0, fontSize: 14 }} role="status">{formSuccess}</p>}

          <button
            type="submit"
            className="dashboard-primary-button"
            disabled={submitting || !settings}
            style={{ width: "fit-content", opacity: submitting || !settings ? 0.7 : 1 }}
          >
            {submitting ? <SkeletonLoader label="Submitting..." size={20} inline /> : "Submit payment"}
          </button>
        </form>
      </section>

      <section className="dashboard-panel">
        <p className="dashboard-section-kicker">PAYMENT HISTORY</p>
        {payments.length === 0 ? (
          <p className="dashboard-muted-copy" style={{ marginTop: 10 }}>No payments yet.</p>
        ) : (
          <div style={{ marginTop: 12, overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
              <thead>
                <tr style={{ textAlign: "left", color: "#64748b" }}>
                  <th style={{ padding: "8px 6px", borderBottom: "1px solid #e5e7eb" }}>Date</th>
                  <th style={{ padding: "8px 6px", borderBottom: "1px solid #e5e7eb" }}>Transaction ID</th>
                  <th style={{ padding: "8px 6px", borderBottom: "1px solid #e5e7eb" }}>Amount</th>
                  <th style={{ padding: "8px 6px", borderBottom: "1px solid #e5e7eb" }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td style={{ padding: "10px 6px", borderBottom: "1px solid #f1f5f9", whiteSpace: "nowrap" }}>
                      {formatDateTime(p.created_at)}
                    </td>
                    <td style={{ padding: "10px 6px", borderBottom: "1px solid #f1f5f9", fontFamily: "monospace" }}>
                      {p.transaction_id}
                    </td>
                    <td style={{ padding: "10px 6px", borderBottom: "1px solid #f1f5f9", whiteSpace: "nowrap" }}>
                      {formatTzs(Number(p.amount))}
                    </td>
                    <td style={{ padding: "10px 6px", borderBottom: "1px solid #f1f5f9" }}>
                      <StatusBadge status={p.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <style>{`
        .sub-detail-row { display: flex; flex-direction: column; gap: 4px; }
        .sub-detail-label { font-size: 13px; color: #64748b; font-weight: 500; }
        .sub-detail-value { font-size: 15px; color: #0f172a; font-weight: 600; }
        .sub-hero { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 16px 0 18px; border-bottom: 1px solid #e5e7eb; margin-bottom: 14px; }
        .sub-hero-badge { background: #ecfdf5; color: #0f766e; font-weight: 700; font-size: 13px; padding: 8px 12px; border-radius: 999px; white-space: nowrap; }
        .sub-pay-row { display: flex; align-items: center; gap: 10px; padding: 12px 0; border-bottom: 1px solid #eef2f6; min-width: 0; }
        .sub-pay-label { flex: 0 0 120px; font-size: 14px; color: #64748b; }
        .sub-pay-value { flex: 1 1 auto; font-size: 15px; font-weight: 600; color: #0f172a; overflow-wrap: anywhere; }
        .sub-copy-btn { display: inline-flex; align-items: center; gap: 6px; border: 1px solid #d1e7e5; background: #f0fdfa; color: #0f766e; font-size: 13px; font-weight: 600; cursor: pointer; padding: 8px 10px; border-radius: 8px; white-space: nowrap; }
        .sub-copy-btn:active { transform: scale(0.98); }
        .sub-steps { margin-top: 16px; padding: 14px; background: #f8fafc; border: 1px solid #e5e7eb; border-radius: 12px; display: grid; gap: 10px; }
        .sub-steps-title { margin: 0 0 2px; font-size: 14px; font-weight: 700; color: #0f172a; }
        .sub-step { display: flex; gap: 10px; align-items: flex-start; font-size: 14px; color: #334155; line-height: 1.6; }
        .sub-step-num { flex: 0 0 22px; width: 22px; height: 22px; border-radius: 999px; background: #0f766e; color: #fff; display: inline-flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 700; margin-top: 1px; }
        .sub-badge { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; text-transform: capitalize; }
        .sub-badge-pending { background: #fef9c3; color: #854d0e; }
        .sub-badge-approved { background: #dcfce7; color: #166534; }
        .sub-badge-rejected { background: #fee2e2; color: #991b1b; }
        .sub-badge-default { background: #f1f5f9; color: #334155; }
        @media (max-width: 560px) {
          .sub-pay-row { flex-wrap: wrap; }
          .sub-pay-label { flex: 0 0 100%; }
          .sub-hero { flex-direction: column-reverse; align-items: flex-start; }
        }
      `}</style>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const s = (status || "").toLowerCase();
  const cls =
    s === "pending"
      ? "sub-badge sub-badge-pending"
      : s === "approved" || s === "verified" || s === "active"
        ? "sub-badge sub-badge-approved"
        : s === "rejected" || s === "failed"
          ? "sub-badge sub-badge-rejected"
          : "sub-badge sub-badge-default";
  const Icon = s === "pending" ? Clock : s === "rejected" || s === "failed" ? AlertCircle : CheckCircle2;
  return (
    <span className={cls}>
      <Icon size={13} />
      {status || "unknown"}
    </span>
  );
}
