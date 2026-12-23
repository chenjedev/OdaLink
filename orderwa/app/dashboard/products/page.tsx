
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AddProduct from "../../components/dashboard/AddProduct";
import { supabase } from "../../../lib/supabase";

type Product = {
  id: number | string;
  name: string;
  price: number;
  category?: string | null;
  stock: number | null;
  image_url?: string | null;
};

type Shop = {
  id: string;
  name: string;
  slug: string;
};

type Lang = "en" | "sw";

type Props = {
  initialProducts?: Product[];
  initialShop?: Shop | null;
  onProductsChanged?: (products: Product[]) => void;
};

async function fetchProducts(shopId: string): Promise<Product[]> {
  const { data, error } = await supabase
    .from("products")
    .select("id, name, price, category, stock, image_url")
    .eq("shop_id", shopId)
    .or("is_active.is.null,is_active.eq.true")
    .order("id");

  if (error) console.error("Load products failed:", error.message);
  return (data as Product[]) ?? [];
}

export default function ProductPage({
  initialProducts,
  initialShop,
  onProductsChanged,
}: Props) {
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [products, setProducts] = useState<Product[]>(initialProducts ?? []);
  const [shop, setShop] = useState<Shop | null>(initialShop ?? null);
  const [loading, setLoading] = useState(initialProducts === undefined);
  const [lang, setLang] = useState<Lang>("en");
  const [lowOnly, setLowOnly] = useState(false);

  const t = (en: string, sw: string) => (lang === "en" ? en : sw);

  // Read the language selected in the dashboard Sidebar.
  useEffect(() => {
    function syncLanguage(event?: Event) {
      const customEvent = event as CustomEvent<Lang> | undefined;
      const eventLang = customEvent?.detail;
      const saved = localStorage.getItem("odLinkLanguage");

      const nextLang =
        eventLang === "en" || eventLang === "sw"
          ? eventLang
          : saved === "en" || saved === "sw"
            ? saved
            : "en";

      setLang(nextLang);
    }

    syncLanguage();

    window.addEventListener("odLinkLanguageChange", syncLanguage);
    window.addEventListener("storage", syncLanguage);

    return () => {
      window.removeEventListener("odLinkLanguageChange", syncLanguage);
      window.removeEventListener("storage", syncLanguage);
    };
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        setLowOnly(sessionStorage.getItem("odProductsFilter") === "low");
      } catch {}
    });
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (initialShop !== undefined) return;

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data: shopData, error: shopErr } = await supabase
        .from("shops")
        .select("id, name, slug")
        .eq("owner_id", user.id)
        .maybeSingle();

      if (shopErr) console.error("Load shop failed:", shopErr.message);
      if (cancelled) return;

      setShop(shopData as Shop | null);

      if (shopData) {
        const next = await fetchProducts(shopData.id);
        if (!cancelled) setProducts(next);
      } else if (!cancelled) {
        setProducts([]);
      }

      if (!cancelled) setLoading(false);
    }

    queueMicrotask(() => {
      void load();
    });

    return () => {
      cancelled = true;
    };
  }, [router, initialShop]);

  function closeForm() {
    setShowForm(false);
    setEditing(null);
  }

  const filtered = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.category ?? "").toLowerCase().includes(search.toLowerCase()) ||
      p.id.toString().includes(search.toLowerCase());
    const matchesLow = !lowOnly || (Number(p.stock) > 0 && Number(p.stock) <= 4);
    return matchesSearch && matchesLow;
  });

  if (loading) {
    return <p>{t("Loading products...", "Inapakia bidhaa...")}</p>;
  }

  return (
    <div className="products-page">
      <div className="product-header">
        <h2>{t("Products", "Bidhaa")}</h2>

        <div className="header-actions">
          <button
            className="add-product-btn"
            type="button"
            onClick={() => {
              const next = !lowOnly;
              setLowOnly(next);
              try {
                sessionStorage.setItem("odProductsFilter", next ? "low" : "all");
              } catch {}
            }}
            aria-pressed={lowOnly}
          >
            {lowOnly
              ? t("Show all", "Onyesha zote")
              : t("Low stock", "Stoo ndogo")}
          </button>
          <button
            className="add-product-btn"
            type="button"
            onClick={() => setShowForm(true)}
            disabled={!shop}
          >
            {t("Add product", "Ongeza bidhaa")}
          </button>
        </div>
      </div>

      {lowOnly && (
        <p className="low-stock-note">
          {t("Showing products with 4 or fewer items left.", "Zinaonyeshwa bidhaa zilizobaki 4 au chache.")}
        </p>
      )}

      {!shop && (
        <p className="form-error">
          {t(
            "No store. Check console for error.",
            "Hakuna duka. Angalia console kwa maelezo ya hitilafu."
          )}
        </p>
      )}

      <div className="search-wrapper">
        <i className="fa-solid fa-magnifying-glass search-icon"></i>

        <input
          type="text"
          placeholder={t(
            "Search by product, variant names or SKU",
            "Tafuta bidhaa, majina ya aina au SKU"
          )}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="search-input"
        />
      </div>

      {/* One form for both: no product = add, a product = edit. */}
      {(showForm || editing) && shop && (
        <AddProduct
          key={editing ? String(editing.id) : "new"}
          shopId={shop.id}
          product={editing}
          onClose={closeForm}
          onAdded={async () => {
            closeForm();
            if (initialProducts !== undefined) {
              const next = await fetchProducts(shop.id);
              setProducts(next);
              onProductsChanged?.(next);
            } else if (shop) {
              const next = await fetchProducts(shop.id);
              setProducts(next);
            }
          }}
        />
      )}

      <div className="products-table-wrap">
        <table className="products-table">
          <thead></thead>

          <tbody>
            {filtered.map((p) => (
              <tr
                key={p.id}
                className="product-row"
                onClick={() => setEditing(p)}
              >
                <td className="product-image-cell">
                  {p.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      className="product-image"
                      src={p.image_url}
                      alt={p.name}
                      width={44}
                      height={44}
                    />
                  ) : (
                    <div className="product-image-placeholder">—</div>
                  )}
                </td>

                <td className="product-name-cell">
                  <span className="product-name">{p.name}</span>
                  <span className="product-category product-category-chip">{p.category ?? "—"}</span>
                </td>

                <td className="product-price-cell">
                  <span className="product-price">
                    {Number(p.price).toLocaleString()} TZS
                  </span>
                  <span
                    className={`product-stock ${
                      p.stock && p.stock > 0 ? "is-in" : "is-out"
                    } ${Number(p.stock) > 0 && Number(p.stock) <= 4 ? "is-low" : ""}`}
                  >
                    {p.stock ?? 0} {t("left", "zimebaki")}
                  </span>
                </td>
              </tr>
            ))}

            {filtered.length === 0 && (
              <tr>
                <td className="no-prod" colSpan={3}>
                  {products.length === 0
                    ? t("No products yet.", "Bado hakuna bidhaa.")
                    : t("No product found", "Hakuna bidhaa iliyopatikana")}
                </td>
              </tr>
            )}

            <tr>
              <td className="product-total" colSpan={3}>
                {t("Total", "Jumla")} {filtered.length}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
