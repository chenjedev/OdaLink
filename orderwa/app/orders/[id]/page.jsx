"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { submitOrderPayment } from "../../../lib/clientCheckout";
import SkeletonLoader from "../../components/SkeletonLoader";

const STEPS = [
  {key: "order_placed", label: "Order placed", labelSw: "Oda imewekwa"},
  {key: "payment_submitted", label: "Payment proof sent", labelSw: "Uthibitisho wa malipo umetumwa"},
  {key: "payment_verified", label: "Payment verified", labelSw: "Malipo yamethibitishwa"},
  {key: "delivered", label: "Delivered", labelSw: "Imefikishwa"},
];

function statusInfo(status, paymentStatus) {
  if (status === "cancelled" || paymentStatus === "rejected") {
    return {title: "Needs attention", titleSw: "Inahitaji hatua", tone: "error"};
  }
  if (paymentStatus === "verified" || status === "delivered") {
    return {title: "All good", titleSw: "Kila kitu sawa", tone: "success"};
  }
  if (paymentStatus === "submitted") {
    return {title: "Waiting for seller review", titleSw: "Inasubiri ukaguzi wa muuzaji", tone: "pending"};
  }
  return {title: "Waiting for payment proof", titleSw: "Inasubiri uthibitisho wa malipo", tone: "pending"};
}

export default function OrderStatusPage() {
  const params = useParams();
  const orderId = String(params.id || "");

  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [lang, setLang] = useState("en");
  const [proofFile, setProofFile] = useState(null);
  const [smsText, setSmsText] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let savedLang = "en";
    try {
      savedLang = localStorage.getItem("lang:store") === "sw" ? "sw" : "en";
    } catch {}
    setLang(savedLang);

    const value = new URLSearchParams(window.location.search).get("phone") || "";
    if (value) {
      setPhone(value);
      void loadOrder(value);
    }
  }, []);

  const loadOrder = useCallback(async (value) => {
    if (!value || value.replace(/\D/g, "").length < 9) {
      setError(lang === "sw" ? "Weka namba sahihi ya simu." : "Enter a valid phone number.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const query = new URLSearchParams({id: orderId, phone: value});
      const response = await fetch(`/api/orders/${encodeURIComponent(orderId)}?${query}`, {
        cache: "no-store",
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) throw new Error(data.error || "Order not found.");
      setOrder(data);
    } catch (err) {
      setOrder(null);
      setError(err?.message || "Order not found.");
    } finally {
      setLoading(false);
    }
  }, [lang, orderId]);

  async function handleSubmit(event) {
    event.preventDefault();
    await loadOrder(phone);
  }

  async function handleProof(event) {
    event.preventDefault();
    if (!order || sending) return;
    setSending(true);
    setError("");

    try {
      await submitOrderPayment({
        orderId: order.id,
        phone,
        method: order.payment_method || "manual",
        reference: order.payment_reference || "",
        smsText,
        file: proofFile,
      });
      await loadOrder(phone);
      setProofFile(null);
      setSmsText("");
    } catch (err) {
      setError(err?.message || "Could not save payment proof.");
    } finally {
      setSending(false);
    }
  }

  const t = (en, sw) => (lang === "sw" ? sw : en);
  const info = order ? statusInfo(order.status, order.payment_status) : null;
  const history = Array.isArray(order?.status_history) ? order.status_history : [];

  return (
    <main className="order-status-page">
      <style>{styles}</style>

      <div className="os-card">
        <div className="os-brand">
          <span className="os-dot" />
          OdaLink
        </div>

        <h1>{t("Track your order", "Fuatilia oda yako")}</h1>
        <p className="os-subtitle">
          {t(
            "Use the phone number you entered at checkout.",
            "Tumia namba ya simu uliyoweka wakati wa kuagiza."
          )}
        </p>

        <form onSubmit={handleSubmit} className="os-form">
          <label>
            {t("Phone number", "Namba ya simu")}
            <input
              type="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="0712345678"
              autoComplete="tel"
              required
            />
          </label>
          <button type="submit" disabled={loading}>
            {loading ? <SkeletonLoader label={t("Loading...", "Inapakia...")} size={19} inline /> : t("Check status", "Angalia hali")}
          </button>
        </form>

        {error && <p className="os-error" role="alert">{error}</p>}

        {order && (
          <>
            <div className={`os-summary os-${info.tone}`}>
              <strong>{t(info.title, info.titleSw)}</strong>
              <p>#{order.id.slice(0, 8)} · {t("Status", "Hali")}: {order.status}</p>
              <p>{t("Payment", "Malipo")}: {order.payment_status}</p>
              <p>{t("Total", "Jumla")}: {Number(order.total || 0).toLocaleString()} TZS</p>
            </div>

            <ol className="os-timeline">
              {STEPS.map((step, index) => {
                const done =
                  index === 0 ||
                  history.some((entry) =>
                    String(entry?.status || "").includes(step.key)
                  ) ||
                  (step.key === "delivered" && order.status === "delivered") ||
                  (step.key === "payment_verified" && order.payment_status === "verified") ||
                  (step.key === "payment_submitted" && order.payment_status === "submitted");

                return (
                  <li key={step.key} className={done ? "is-done" : ""}>
                    <span className="os-step-dot">{done ? "✓" : index + 1}</span>
                    <span>{t(step.label, step.labelSw)}</span>
                  </li>
                );
              })}
            </ol>

            {(order.payment_status === "unpaid" || order.payment_status === "rejected") &&
              order.status === "pending" && (
                <form onSubmit={handleProof} className="os-proof">
                  <h2>{t("Send payment proof", "Tuma uthibitisho wa malipo")}</h2>
                  <label>
                    {t("Payment SMS (optional)", "SMS ya malipo (si lazima)")}
                    <textarea
                      rows={3}
                      value={smsText}
                      onChange={(event) => setSmsText(event.target.value)}
                      placeholder={t("Paste confirmation message", "Bandika ujumbe wa uthibitisho")}
                    />
                  </label>
                  <label>
                    {t("Proof file", "Faili la uthibitisho")}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      onChange={(event) => setProofFile(event.target.files?.[0] || null)}
                    />
                  </label>
                  <button type="submit" disabled={sending || (!smsText.trim() && !proofFile)}>
                    {sending
                      ? t("Sending...", "Inatuma...")
                      : t("Send proof", "Tuma uthibitisho")}
                  </button>
                </form>
              )}

            {Array.isArray(order.proofs) && order.proofs.length > 0 && (
              <div className="os-proofs">
                <h2>{t("Submitted proof", "Uthibitisho uliotumwa")}</h2>
                {order.proofs.map((proof) => (
                  <p key={proof.id}>
                    {proof.file_name || proof.mime_type || t("Proof", "Uthibitisho")} · {proof.status}
                    {proof.review_note ? ` · ${proof.review_note}` : ""}
                  </p>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}

const styles = `
.order-status-page{min-height:100vh;background:#f8fafc;padding:20px 12px;box-sizing:border-box;color:#0f172a;font-family:Arial,Helvetica,sans-serif}
.os-card{width:100%;max-width:480px;margin:0 auto;background:#fff;border:1px solid #e2e8f0;border-radius:22px;padding:22px;box-sizing:border-box}
.os-brand{display:flex;align-items:center;gap:7px;color:#0f766e;font-weight:800;font-size:14px;margin-bottom:18px}
.os-dot{width:10px;height:10px;border-radius:50%;background:#0d9488}
.os-card h1{margin:0;font-size:23px;line-height:1.25}
.os-subtitle{margin:7px 0 18px;color:#64748b;font-size:14px;line-height:1.5}
.os-form,.os-proof{display:flex;flex-direction:column;gap:10px}
.os-form label,.os-proof label{display:flex;flex-direction:column;gap:5px;color:#475569;font-size:13px;font-weight:600}
.os-form input,.os-proof input,.os-proof textarea{width:100%;box-sizing:border-box;padding:11px 12px;border:1px solid #cbd5e1;border-radius:10px;font:inherit;font-size:15px;color:#0f172a;background:#fff}
.os-form button,.os-proof button{padding:12px;border:0;border-radius:10px;background:#0f766e;color:#fff;font-size:15px;font-weight:700;cursor:pointer}
.os-form button:disabled,.os-proof button:disabled{opacity:.55;cursor:not-allowed}
.os-error{margin:14px 0 0;padding:10px;border-radius:9px;background:#fef2f2;color:#b91c1c;font-size:13px;line-height:1.5}
.os-summary{margin-top:18px;padding:14px;border-radius:12px;background:#f1f5f9}
.os-summary p{margin:4px 0 0;color:#475569;font-size:13px}
.os-success{background:#ecfdf5}.os-pending{background:#fffbeb}.os-error{background:#fef2f2}
.os-timeline{list-style:none;margin:18px 0 0;padding:0;display:flex;flex-direction:column;gap:12px}
.os-timeline li{display:flex;align-items:center;gap:10px;color:#94a3b8;font-size:14px}
.os-timeline li.is-done{color:#0f172a;font-weight:600}
.os-step-dot{flex:none;display:grid;place-items:center;width:24px;height:24px;border-radius:50%;background:#e2e8f0;color:#64748b;font-size:12px}
.os-timeline li.is-done .os-step-dot{background:#0f766e;color:#fff}
.os-proof{margin-top:20px;padding-top:18px;border-top:1px solid #e2e8f0}
.os-proof h2,.os-proofs h2{margin:0 0 4px;font-size:16px}
.os-proofs{margin-top:20px;padding-top:18px;border-top:1px solid #e2e8f0}
.os-proofs p{margin:6px 0;color:#475569;font-size:13px;line-height:1.5;overflow-wrap:anywhere}
`;
