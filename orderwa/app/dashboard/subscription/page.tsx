"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import SubscriptionPanel from "@/app/components/dashboard/SubscriptionPanel";
import SkeletonLoader from "../../components/SkeletonLoader";

export default function SubscriptionPage() {
  const router = useRouter();
  const [shopId, setShopId] = useState<string | null>(null);
  const [shopName, setShopName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/login");
        return;
      }

      const { data: shop, error: shopError } = await supabase
        .from("shops")
        .select("id, name")
        .eq("owner_id", user.id)
        .maybeSingle();

      if (cancelled) return;

      if (shopError || !shop) {
        setError("Could not load your shop. Please refresh.");
        setLoading(false);
        return;
      }

      const shopData = shop as { id: string; name: string | null };
      setShopId(shopData.id);
      setShopName(shopData.name || "");
      setLoading(false);
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [router]);

  if (loading) {
    return <SkeletonLoader label="Loading subscription..." size={42} />;
  }

  if (error || !shopId) {
    return <p style={{ color: "#dc2626" }}>{error || "Shop not found."}</p>;
  }

  return <SubscriptionPanel shopId={shopId} shopName={shopName} />;
}
