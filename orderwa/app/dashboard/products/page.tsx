
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Ellipsis, LayoutGrid, List, Package, Plus, Search, SlidersHorizontal } from "lucide-react";
import AddProduct from "../../components/dashboard/AddProduct";
import SkeletonLoader from "../../components/SkeletonLoader";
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
  const [stockFilter, setStockFilter] = useState<"all" | "low" | "available" | "out">("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [priceFilter, setPriceFilter] = useState<"all" | "under20" | "20to50" | "over50">("all");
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
        setStockFilter(sessionStorage.getItem("odProductsFilter") === "low" ? "low" : "all");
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
    const stock = Number(p.stock ?? 0);
    const price = Number(p.price ?? 0);
    const matchesStock = stockFilter === "all" || (stockFilter === "low" ? stock > 0 && stock <= 4 : stockFilter === "available" ? stock > 0 : stock <= 0);
    const matchesCategory = categoryFilter === "all" || (p.category ?? "").trim() === categoryFilter;
    const matchesPrice = priceFilter === "all" || (priceFilter === "under20" ? price < 20000 : priceFilter === "20to50" ? price >= 20000 && price <= 50000 : price > 50000);
    return matchesSearch && matchesStock && matchesCategory && matchesPrice;
  });
  const categories = [...new Set(products.map((p) => (p.category ?? "").trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const hasFilters = stockFilter !== "all" || categoryFilter !== "all" || priceFilter !== "all";

  if (loading) {
    return <SkeletonLoader label={t("Loading products...", "Inapakia bidhaa...")} size={44} />;
  }

  return (
    <div className="products-page">
      <div className="products-toolbar">
        <div className="products-heading">
          <span className="products-heading-icon"><Package size={19} /></span>
          <h2>{t("Products", "Bidhaa")}</h2>
          <span className="products-count">{filtered.length} {t("items", "bidhaa")}</span>
        </div>
        <div className="products-toolbar-actions">
          <div className="products-filter-wrap">
            <button className={`products-filter-btn${filterOpen || hasFilters ? " is-active" : ""}`} type="button" onClick={() => setFilterOpen((open) => !open)} aria-expanded={filterOpen}>
              <SlidersHorizontal size={15} />{t("Filter", "Chuja")}<ChevronDown size={14} className={filterOpen ? "is-open" : ""} />
            </button>
            {filterOpen && (
              <div className="products-filter-menu">
                <label>{t("Stock", "Stoo")}
                  <select value={stockFilter} onChange={(event) => { const value = event.target.value as typeof stockFilter; setStockFilter(value); try { sessionStorage.setItem("odProductsFilter", value === "low" ? "low" : "all"); } catch {} }}>
                    <option value="all">{t("Any stock", "Stoo yoyote")}</option>
                    <option value="low">{t("Low stock", "Stoo ndogo")}</option>
                    <option value="available">{t("In stock", "Zilizopo")}</option>
                    <option value="out">{t("Out of stock", "Zilizoisha")}</option>
                  </select>
                </label>
                <label>{t("Category", "Kundi")}
                  <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
                    <option value="all">{t("All categories", "Makundi yote")}</option>
                    {categories.map((category) => <option key={category} value={category}>{category}</option>)}
                  </select>
                </label>
                <label>{t("Price", "Bei")}
                  <select value={priceFilter} onChange={(event) => setPriceFilter(event.target.value as typeof priceFilter)}>
                    <option value="all">{t("Any price", "Bei yoyote")}</option>
                    <option value="under20">{t("Under 20,000 TZS", "Chini ya 20,000 TZS")}</option>
                    <option value="20to50">20,000 - 50,000 TZS</option>
                    <option value="over50">{t("Over 50,000 TZS", "Zaidi ya 50,000 TZS")}</option>
                  </select>
                </label>
                {hasFilters && <button className="products-clear-filters" type="button" onClick={() => { setStockFilter("all"); setCategoryFilter("all"); setPriceFilter("all"); try { sessionStorage.setItem("odProductsFilter", "all"); } catch {} }}>{t("Clear filters", "Futa vichujio")}</button>}
              </div>
            )}
          </div>
          <div className="products-view-toggle" aria-label={t("Product display", "Muonekano wa bidhaa")}>
            <button type="button" className={viewMode === "grid" ? "is-active" : ""} onClick={() => setViewMode("grid")} aria-label={t("Grid view", "Muonekano wa gridi")}><LayoutGrid size={15} /></button>
            <button type="button" className={viewMode === "list" ? "is-active" : ""} onClick={() => setViewMode("list")} aria-label={t("List view", "Muonekano wa orodha")}><List size={16} /></button>
          </div>
          <button className="products-add-btn" type="button" onClick={() => setShowForm(true)} disabled={!shop}><Plus size={16} />{t("Add Product", "Ongeza bidhaa")}</button>
        </div>
        <label className="products-search">
          <Search size={16} aria-hidden="true" />
          <input type="search" placeholder={t("Search products...", "Tafuta bidhaa...")} value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
      </div>

      {stockFilter === "low" && (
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
