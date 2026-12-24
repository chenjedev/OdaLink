"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import SkeletonLoader from "../../../components/SkeletonLoader";

type Settings = {
  lipa_number: string;
  account_name: string;
  price: number;
};

export default function AdminPaymentSettingsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [lipaNumber, setLipaNumber] = useState("");
  const [accountName, setAccountName] = useState("");
  const [price, setPrice] = useState("");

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
      const res = await fetch("/api/admin/payment-settings", {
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
        setError(json.error || "Could not load payment settings.");
        setLoading(false);
        return;
      }
      const s = (json.settings ?? null) as Settings | null;
      setLipaNumber(s?.lipa_number ?? "");
      setAccountName(s?.account_name ?? "");
      setPrice(s?.price != null ? String(s.price) : "");
      setLoading(false);
    }
    void load();
    return () => { cancelled = true; };
  }, [router]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    const token = await getToken();
    if (!token) {
      router.push("/login");
      return;
    }
    const priceNum = Number(price);
    if (!lipaNumber.trim() || !accountName.trim() || !Number.isFinite(priceNum) || priceNum < 0) {
      setError("Please fill in all fields with valid values.");
      return;
    }
    setSaving(true);
    const res = await fetch("/api/admin/payment-settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ lipa_number: lipaNumber.trim(), account_name: accountName.trim(), price: priceNum }),
    });
    const json = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(json.error || "Could not save settings.");
      return;
    }
    const s = (json.settings ?? null) as Settings | null;
    if (s) {
      setLipaNumber(s.lipa_number);
      setAccountName(s.account_name);
      setPrice(String(s.price));
    }
    setNotice("Payment settings saved.");
  }

  if (loading) return <main style={styles.page}><div style={styles.card}><SkeletonLoader label="Loading payment settings..." size={42} /></div></main>;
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
        <div style={styles.header}>
          <div>
            <Link href="/admin" style={styles.backLink}>← Back</Link>
            <p style={styles.kicker}>ADMIN</p>
            <h1 style={styles.title}>Payment settings</h1>
            <p style={styles.muted}>These details are shown to sellers on the Subscription page.</p>
          </div>
          <Link href="/dashboard/admin/subscription-payments" style={styles.link}>
            Submissions
          </Link>
        </div>

        {error && <p style={styles.error} role="alert">{error}</p>}
        {notice && <p style={styles.notice} role="status">{notice}</p>}

        <form onSubmit={handleSave} style={styles.form}>
          <label style={styles.label}>
            <span>Selcom Lipa Number</span>
            <input style={styles.input} value={lipaNumber} onChange={(e) => setLipaNumber(e.target.value)} placeholder="e.g. 123456" />
          </label>
          <label style={styles.label}>
            <span>Account name</span>
            <input style={styles.input} value={accountName} onChange={(e) => setAccountName(e.target.value)} placeholder="Account name" />
          </label>
          <label style={styles.label}>
            <span>Price (TZS)</span>
            <input style={styles.input} type="number" min="0" step="1" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="e.g. 30000" />
          </label>

          <button type="submit" style={{ ...styles.button, opacity: saving ? 0.7 : 1 }} disabled={saving}>
            {saving ? <SkeletonLoader label="Saving..." size={20} inline /> : "Save settings"}
          </button>
        </form>
      </div>
    </main>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", background: "#050505", padding: "24px 16px", fontFamily: "Arial, Helvetica, sans-serif", color: "#ededed" },
  card: { maxWidth: 560, margin: "0 auto", background: "#101010", border: "1px solid #292929", borderRadius: 14, padding: 20 },
  header: { display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, flexWrap: "wrap" },
  link: { color: "#2dd4bf", fontWeight: 700, fontSize: 14, textDecoration: "none", padding: "8px 10px", border: "1px solid #1f4a45", borderRadius: 8, background: "#0d1f1d" },
  backLink: { color: "#a3a3a3", fontSize: 13, textDecoration: "none", display: "inline-block", marginBottom: 4 },
  kicker: { margin: "10px 0 0", fontSize: 12, fontWeight: 700, letterSpacing: "0.08em", color: "#8a8a8a" },
  title: { margin: "6px 0 6px", fontSize: 24, fontWeight: 800, color: "#f5f5f5" },
  muted: { margin: "0 0 16px", color: "#a3a3a3", fontSize: 14, lineHeight: 1.6 },
  error: { margin: "0 0 12px", color: "#f87171", fontSize: 14 },
  notice: { margin: "0 0 12px", color: "#4ade80", fontSize: 14, fontWeight: 600 },
  form: { display: "grid", gap: 14 },
  label: { display: "grid", gap: 6, fontSize: 14, fontWeight: 600, color: "#d4d4d4" },
  input: { width: "100%", boxSizing: "border-box", padding: "12px", border: "1px solid #3a3a3a", borderRadius: 8, fontSize: 15, background: "#151515", color: "#f5f5f5" },
  button: { marginTop: 6, width: "fit-content", padding: "12px 18px", background: "#0f766e", color: "#fff", border: 0, borderRadius: 10, fontSize: 15, fontWeight: 700, cursor: "pointer" },
};
