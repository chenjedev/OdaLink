"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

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
        <div style={styles.card}>Loading subscription payments...</div>
      </main>
    );
  }

  if (forbidden) {
    return (
      <main style={styles.page}>
        <div style={styles.card}>
          <h1 style={styles.title}>Access denied</h1>
          <p style={styles.muted}>You do not have permission to view this page.</p>
        </div>
      </main>
    );
  }

  return (
    <main style={styles.page}>
      <div style={styles.card}>
        <div style={styles.header}>
          <div>
            <p style={styles.kicker}>ADMIN</p>
            <h1 style={styles.title}>Subscription payments</h1>
            <p style={styles.muted}>Review transaction IDs submitted by shop owners.</p>
          </div>
          <Link href="/dashboard/admin/payment-settings" style={styles.link}>
            Payment settings
          </Link>
        </div>

        <div style={styles.stats}>
          <div style={styles.stat}><strong>{counts.pending}</strong><span>Pending</span></div>
          <div style={styles.stat}><strong>{counts.approved}</strong><span>Approved</span></div>
          <div style={styles.stat}><strong>{counts.rejected}</strong><span>Rejected</span></div>
        </div>

        {error && <p style={styles.error} role="alert">{error}</p>}
        {notice && <p style={styles.notice} role="status">{notice}</p>}

        {sortedPayments.length === 0 ? (
          <p style={styles.empty}>No subscription payments submitted yet.</p>
        ) : (
          <div style={styles.list}>
            {sortedPayments.map((p) => (
              <article key={p.id} style={styles.item}>
                <div style={styles.itemTop}>
                  <div style={{ minWidth: 0 }}>
                    <strong style={styles.shop}>{p.shop_name}</strong>
                    <p style={styles.email}>{p.owner_email || "No owner email"}</p>
                  </div>
                  <span style={{ ...styles.badge, ...badgeStyle(p.status) }}>{p.status}</span>
                </div>

                <div style={styles.details}>
                  <div><span>Transaction ID</span><strong>{p.transaction_id}</strong></div>
                  <div><span>Amount</span><strong>{formatTzs(p.amount)}</strong></div>
                  <div><span>Submitted</span><strong>{formatDate(p.created_at)}</strong></div>
                  <div><span>Paid until</span><strong>{formatDate(p.paid_until)}</strong></div>
                </div>

                {p.status === "pending" && (
                  <div style={styles.actions}>
                    <button
                      type="button"
                      style={{ ...styles.button, ...styles.approve, opacity: busyId === p.id ? 0.7 : 1 }}
                      disabled={busyId === p.id}
                      onClick={() => void review(p.id, "approve")}
                    >
                      {busyId === p.id ? "Updating..." : "Approve"}
                    </button>
                    <button
                      type="button"
                      style={{ ...styles.button, ...styles.reject, opacity: busyId === p.id ? 0.7 : 1 }}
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
    </main>
  );
}

function badgeStyle(status: string): React.CSSProperties {
  if (status === "approved") return { background: "#dcfce7", color: "#166534" };
  if (status === "rejected") return { background: "#fee2e2", color: "#991b1b" };
  return { background: "#fef9c3", color: "#854d0e" };
}

const styles: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", background: "#f8fafc", padding: "24px 16px", fontFamily: "Arial, Helvetica, sans-serif", color: "#0f172a" },
  card: { maxWidth: 900, margin: "0 auto", background: "#fff", border: "1px solid #e5e7eb", borderRadius: 14, padding: 20 },
  header: { display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, flexWrap: "wrap" },
  kicker: { margin: 0, fontSize: 12, fontWeight: 700, letterSpacing: "0.08em", color: "#64748b" },
  title: { margin: "6px 0 6px", fontSize: 24, fontWeight: 800 },
  muted: { margin: 0, color: "#64748b", fontSize: 14, lineHeight: 1.6 },
  link: { color: "#0f766e", fontWeight: 700, fontSize: 14, textDecoration: "none", padding: "8px 10px", border: "1px solid #d1e7e5", borderRadius: 8 },
  stats: { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, margin: "18px 0" },
  stat: { display: "grid", gap: 4, padding: "12px", borderRadius: 10, background: "#f8fafc", border: "1px solid #e5e7eb", textAlign: "center" },
  error: { margin: "0 0 12px", color: "#dc2626", fontSize: 14 },
  notice: { margin: "0 0 12px", color: "#16a34a", fontSize: 14, fontWeight: 600 },
  empty: { margin: "24px 0 0", textAlign: "center", color: "#64748b", fontSize: 14 },
  list: { display: "grid", gap: 12 },
  item: { border: "1px solid #e5e7eb", borderRadius: 12, padding: 14, display: "grid", gap: 12 },
  itemTop: { display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 },
  shop: { fontSize: 16, overflowWrap: "anywhere" },
  email: { margin: "4px 0 0", fontSize: 13, color: "#64748b", overflowWrap: "anywhere" },
  badge: { fontSize: 12, fontWeight: 700, textTransform: "capitalize", padding: "4px 10px", borderRadius: 999, whiteSpace: "nowrap" },
  details: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10 },
  actions: { display: "flex", gap: 8, flexWrap: "wrap" },
  button: { padding: "10px 14px", border: 0, borderRadius: 8, color: "#fff", fontSize: 14, fontWeight: 700, cursor: "pointer" },
  approve: { background: "#0f766e" },
  reject: { background: "#b91c1c" },
};
