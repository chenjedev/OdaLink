"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import SkeletonLoader from "../../../components/SkeletonLoader";

type Payment = {
  id: string;
  shop_id: string;
  amount: number;
  transaction_id: string;
  status: string;
  created_at: string;
  shop_name: string;
  owner_email: string | null;
  paid_until: string | null;
};

function formatTzs(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "TZS",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function formatDate(value: string | null) {
  if (!value) return "Not active";
  const ts = new Date(value).getTime();
  if (!Number.isFinite(ts)) return "Not active";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(ts);
}

export default function SubscriptionPaymentsAdminPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState("");
  const [payments, setPayments] = useState<Payment[]>([]);

  async function getToken() {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  }

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");
      const token = await getToken();
      if (!token) {
        router.push("/login");
        return;
      }

      const res = await fetch("/api/admin/subscription-payments", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (cancelled) return;
      if (res.status === 403) {
        setForbidden(true);
        setLoading(false);
        return;
      }

      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not load subscription payments.");
        setLoading(false);
        return;
      }

      setPayments((json.payments ?? []) as Payment[]);
      setLoading(false);
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [router]);

  const counts = useMemo(() => {
    const pending = payments.filter((p) => p.status === "pending").length;
    const approved = payments.filter((p) => p.status === "approved").length;
    const rejected = payments.filter((p) => p.status === "rejected").length;
    return { pending, approved, rejected };
  }, [payments]);

  const sortedPayments = useMemo(() => {
    const weight = (p: Payment) => (p.status === "pending" ? 0 : p.status === "approved" ? 1 : 2);
    return [...payments].sort((a, b) => {
      const diff = weight(a) - weight(b);
      if (diff !== 0) return diff;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [payments]);

  async function review(id: string, decision: "approve" | "reject") {
    setError("");
    setNotice("");
    const token = await getToken();
    if (!token) {
      router.push("/login");
      return;
    }

    setBusyId(id);
    const res = await fetch("/api/admin/subscription-payments", {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ id, decision }),
    });
    const json = await res.json();
    setBusyId("");

    if (!res.ok) {
      setError(json.error || "Could not update this payment.");
      return;
    }

    const updated = json.payment as Payment;
    const paidUntil = typeof json.paid_until === "string" ? json.paid_until : null;
    setPayments((current) =>
      current.map((p) => (p.id === id ? { ...p, ...updated, paid_until: paidUntil } : p))
    );
    setNotice(decision === "approve" ? "Payment approved. Subscription extended by 30 days." : "Payment rejected.");
  }

  if (loading) {
    return (
      <main style={styles.page}>
        <div style={styles.card}><SkeletonLoader label="Loading subscription payments..." size={42} /></div>
      </main>
    );
  }

  if (forbidden) {
    return (
      <main style={styles.page}>
        <div style={styles.card}>
          <h1 style={styles.title}>Access denied</h1>
          <p style={styles.muted}>You do not have permission to view this page.</p>
          <Link href="/admin" style={styles.backLink}>Back to admin</Link>
        </div>
      </main>
    );
  }

  return (
    <main style={styles.page}>
      <div style={styles.card}>
        <div className="sp-header">
          <div>
            <Link href="/admin" style={styles.backLink}>← Back</Link>
            <p style={styles.kicker}>ADMIN</p>
            <h1 style={styles.title}>Subscription payments</h1>
            <p style={styles.muted}>Review transaction IDs submitted by shop owners.</p>
          </div>
          <Link href="/dashboard/admin/payment-settings" className="sp-link">
            Payment settings
          </Link>
        </div>

        <div className="sp-stats">
          <div style={styles.stat}><strong style={styles.statValue}>{counts.pending}</strong><span style={styles.statLabel}>Pending</span></div>
          <div style={styles.stat}><strong style={styles.statValue}>{counts.approved}</strong><span style={styles.statLabel}>Approved</span></div>
          <div style={styles.stat}><strong style={styles.statValue}>{counts.rejected}</strong><span style={styles.statLabel}>Rejected</span></div>
        </div>

        {error && <p style={styles.error} role="alert">{error}</p>}
        {notice && <p style={styles.notice} role="status">{notice}</p>}

        {sortedPayments.length === 0 ? (
          <p style={styles.empty}>No subscription payments submitted yet.</p>
        ) : (
          <div style={styles.list}>
            {sortedPayments.map((p) => (
              <article key={p.id} style={styles.item}>
                <div className="sp-item-top">
                  <div style={{ minWidth: 0 }}>
                    <strong style={styles.shop}>{p.shop_name}</strong>
                    <p style={styles.email}>{p.owner_email || "No owner email"}</p>
                  </div>
                  <span style={{ ...styles.badge, ...badgeStyle(p.status) }}>{p.status}</span>
                </div>

                <div className="sp-details">
                  <div className="sp-detail"><span>Transaction ID</span><strong>{p.transaction_id}</strong></div>
                  <div className="sp-detail"><span>Amount</span><strong>{formatTzs(p.amount)}</strong></div>
                  <div className="sp-detail"><span>Submitted</span><strong>{formatDate(p.created_at)}</strong></div>
                  <div className="sp-detail"><span>Paid until</span><strong>{formatDate(p.paid_until)}</strong></div>
                </div>

                {p.status === "pending" && (
                  <div style={styles.actions}>
                    <button
                      type="button"
                      className="sp-btn sp-btn-approve"
                      style={{ opacity: busyId === p.id ? 0.7 : 1 }}
                      disabled={busyId === p.id}
                      onClick={() => void review(p.id, "approve")}
                    >
                      {busyId === p.id ? "Updating..." : "Approve"}
                    </button>
                    <button
                      type="button"
                      className="sp-btn sp-btn-reject"
                      style={{ opacity: busyId === p.id ? 0.7 : 1 }}
                      disabled={busyId === p.id}
                      onClick={() => void review(p.id, "reject")}
                    >
                      Reject
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
      <style>{`
        .sp-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
        .sp-link { color: #2dd4bf; font-weight: 700; font-size: 14px; text-decoration: none; padding: 8px 12px; border: 1px solid #1f4a45; border-radius: 8px; white-space: nowrap; background: #0d1f1d; }
        .sp-link:hover { background: #132b28; }
        .sp-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin: 18px 0; }
        .sp-item-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
        .sp-details { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; }
        .sp-detail { display: grid; gap: 4px; min-width: 0; }
        .sp-detail span { font-size: 12px; color: #8a8a8a; }
        .sp-detail strong { font-size: 14px; color: #f5f5f5; overflow-wrap: anywhere; }
        .sp-btn { padding: 10px 14px; border: 0; border-radius: 8px; color: #fff; font-size: 14px; font-weight: 700; cursor: pointer; }
        .sp-btn-approve { background: #0f766e; }
        .sp-btn-approve:hover { background: #0d6b63; }
        .sp-btn-reject { background: #b91c1c; }
        .sp-btn-reject:hover { background: #a31818; }
        @media (max-width: 640px) {
          .sp-stats { grid-template-columns: 1fr; }
          .sp-item-top { flex-direction: column; align-items: flex-start; }
          .sp-details { grid-template-columns: 1fr 1fr; }
          .sp-btn { width: 100%; }
        }
        @media (max-width: 420px) {
          .sp-details { grid-template-columns: 1fr; }
        }
      `}</style>
    </main>
  );
}

function badgeStyle(status: string): React.CSSProperties {
  if (status === "approved") return { background: "#052e1a", color: "#4ade80", border: "1px solid #14532d" };
  if (status === "rejected") return { background: "#3b0d0d", color: "#f87171", border: "1px solid #7f1d1d" };
  return { background: "#3a2f06", color: "#facc15", border: "1px solid #713f12" };
}

const styles: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", background: "#050505", padding: "24px 16px", fontFamily: "Arial, Helvetica, sans-serif", color: "#ededed" },
  card: { maxWidth: 900, margin: "0 auto", background: "#101010", border: "1px solid #292929", borderRadius: 14, padding: 20 },
  kicker: { margin: "10px 0 0", fontSize: 12, fontWeight: 700, letterSpacing: "0.08em", color: "#8a8a8a" },
  title: { margin: "6px 0 6px", fontSize: 24, fontWeight: 800, lineHeight: 1.2, color: "#f5f5f5" },
  muted: { margin: 0, color: "#a3a3a3", fontSize: 14, lineHeight: 1.6 },
  stat: { display: "grid", gap: 4, padding: "12px", borderRadius: 10, background: "#151515", border: "1px solid #292929", textAlign: "center" },
  statValue: { fontSize: 22, color: "#f5f5f5" },
  statLabel: { fontSize: 12, color: "#a3a3a3" },
  error: { margin: "0 0 12px", color: "#f87171", fontSize: 14 },
  notice: { margin: "0 0 12px", color: "#4ade80", fontSize: 14, fontWeight: 600 },
  empty: { margin: "24px 0 0", textAlign: "center", color: "#a3a3a3", fontSize: 14 },
  list: { display: "grid", gap: 12 },
  item: { border: "1px solid #292929", borderRadius: 12, padding: 14, display: "grid", gap: 12, background: "#0c0c0c" },
  shop: { fontSize: 16, overflowWrap: "anywhere", color: "#f5f5f5" },
  email: { margin: "4px 0 0", fontSize: 13, color: "#a3a3a3", overflowWrap: "anywhere" },
  badge: { fontSize: 12, fontWeight: 700, textTransform: "capitalize", padding: "4px 10px", borderRadius: 999, whiteSpace: "nowrap" },
  actions: { display: "flex", gap: 8, flexWrap: "wrap" },
  backLink: { color: "#a3a3a3", fontSize: 13, textDecoration: "none", display: "inline-block", marginBottom: 4 },
};
