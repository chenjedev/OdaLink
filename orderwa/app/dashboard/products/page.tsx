
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Ellipsis, LayoutGrid, List, Package, Plus, Search, SlidersHorizontal } from "lucide-react";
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
  const [filterOpen, setFilterOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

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
      <div className="products-toolbar">
        <div className="products-heading">
          <span className="products-heading-icon"><Package size={19} /></span>
          <h2>{t("Products", "Bidhaa")}</h2>
          <span className="products-count">{filtered.length} {t("items", "bidhaa")}</span>
        </div>
        <label className="products-search">
          <Search size={16} aria-hidden="true" />
          <input type="search" placeholder={t("Search products...", "Tafuta bidhaa...")} value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
        <div className="products-filter-wrap">
          <button className={`products-filter-btn${filterOpen || lowOnly ? " is-active" : ""}`} type="button" onClick={() => setFilterOpen((open) => !open)} aria-expanded={filterOpen}>
            <SlidersHorizontal size={15} />{t("Filter", "Chuja")}<ChevronDown size={14} className={filterOpen ? "is-open" : ""} />
          </button>
          {filterOpen && (
            <div className="products-filter-menu">
              <button type="button" className={!lowOnly ? "is-selected" : ""} onClick={() => { setLowOnly(false); setFilterOpen(false); try { sessionStorage.setItem("odProductsFilter", "all"); } catch {} }}>{t("All products", "Bidhaa zote")}</button>
              <button type="button" className={lowOnly ? "is-selected" : ""} onClick={() => { setLowOnly(true); setFilterOpen(false); try { sessionStorage.setItem("odProductsFilter", "low"); } catch {} }}>{t("Low stock", "Stoo ndogo")}</button>
            </div>
          )}
        </div>
        <div className="products-view-toggle" aria-label={t("Product display", "Muonekano wa bidhaa")}>
          <button type="button" className={viewMode === "grid" ? "is-active" : ""} onClick={() => setViewMode("grid")} aria-label={t("Grid view", "Muonekano wa gridi")}><LayoutGrid size={15} /></button>
          <button type="button" className={viewMode === "list" ? "is-active" : ""} onClick={() => setViewMode("list")} aria-label={t("List view", "Muonekano wa orodha")}><List size={16} /></button>
        </div>
        <button className="products-add-btn" type="button" onClick={() => setShowForm(true)} disabled={!shop}><Plus size={16} />{t("Add Product", "Ongeza bidhaa")}</button>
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

      <div className={`products-cards${viewMode === "list" ? " is-list" : ""}`}>
        {filtered.map((p) => (
          <button key={p.id} type="button" className="product-inventory-card" onClick={() => setEditing(p)} aria-label={`${t("Edit", "Hariri")} ${p.name}`}>
            <span className="product-inventory-image">
              {p.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.image_url} alt={p.name} />
              ) : <Package size={28} aria-hidden="true" />}
            </span>
            <span className="product-inventory-info">
              <strong>{p.name}</strong>
              <span className="product-category product-category-chip">{p.category || t("Uncategorized", "Bila kundi")}</span>
              <span className={`product-stock-pill${p.stock && p.stock > 4 ? " is-in" : p.stock && p.stock > 0 ? " is-low" : " is-out"}`}>
                {p.stock ?? 0} {t("left", "zimebaki")}
              </span>
              <b>{Number(p.price).toLocaleString()} TZS</b>
            </span>
            <span className="product-card-menu" aria-hidden="true"><Ellipsis size={17} /></span>
          </button>
        ))}
        {filtered.length === 0 && (
          <p className="products-empty">
            {products.length === 0 ? t("No products yet.", "Bado hakuna bidhaa.") : t("No product found", "Hakuna bidhaa iliyopatikana")}
          </p>
        )}
      </div>
      <div className="products-total">{t("Total", "Jumla")} {filtered.length}</div>
    </div>
  );
}
