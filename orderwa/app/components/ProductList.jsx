"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { MessageCircle } from "lucide-react";
import ProductCard from "./ProductCard";
import CheckoutForm from "./CheckoutForm";

const LOW_STOCK = 3;
const PAGE_SIZE = 8;

const ICONS = {
  search: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  ),
  cart: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="9" cy="20" r="1.5" />
      <circle cx="18" cy="20" r="1.5" />
      <path d="M2 3h3l2.6 12.4a2 2 0 0 0 2 1.6h8.3a2 2 0 0 0 2-1.5L21 8H6" />
    </svg>
  ),
  whatsapp: (
    <MessageCircle width="18" height="18" aria-hidden="true" />
  ),
  close: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  ),
  minus: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
      <path d="M5 12h14" />
    </svg>
  ),
  trash: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14" />
    </svg>
  ),
  alert: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
      <path d="M12 9v4M12 17h.01" />
    </svg>
  ),
  refresh: (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 2v6h-6M3 12a9 9 0 0 1 15-6.7L21 8M3 22v-6h6M21 12a9 9 0 0 1-15 6.7L3 16" />
    </svg>
  ),
};

function normalizeCart(value, products) {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => {
      const product = products.find((entry) => entry.id === item?.id);
      if (!product) return null;

      const stock = Number(product.stock) || 0;
      if (stock <= 0) return null;

      const requested = Number(item?.quantity);
      if (!Number.isFinite(requested) || requested < 1) return null;

      return {
        id: product.id,
        name: product.name,
        price: Number(product.price) || 0,
        image_url: product.image_url || null,
        category: product.category || null,
        stock,
        quantity: Math.min(Math.floor(requested), stock),
      };
    })
    .filter(Boolean);
}

function toWhatsAppNumber(phone) {
  let digits = String(phone || "").replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = "255" + digits.slice(1);
  if (digits.length === 9) digits = "255" + digits;
  return digits;
}

function ProductList({ products = [], productsError = null, shopSlug, shopId, shopName, shopPhone, acceptsOrders = true }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("featured");
  const [page, setPage] = useState(1);
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [lang, setLang] = useState("en");
  const cartButtonRef = useRef(null);
  const drawerRef = useRef(null);

  const t = (en, sw) => (lang === "en" ? en : sw);
  const cartKey = `cart:${shopSlug}`;
  const safeProducts = useMemo(
    () => (Array.isArray(products) ? products : []),
    [products]
  );
  const activeCart = useMemo(
    () => normalizeCart(cart, safeProducts),
    [cart, safeProducts]
  );

  const [cartLoaded, setCartLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      if (!active) return;
      let savedCart = [];
      let savedLang = "en";
      try {
        const rawCart = localStorage.getItem(cartKey);
        if (rawCart) savedCart = normalizeCart(JSON.parse(rawCart), safeProducts);
        const rawLang = localStorage.getItem(`lang:${shopSlug}`);
        if (rawLang === "sw" || rawLang === "en") savedLang = rawLang;
      } catch {}
      setCart(savedCart);
      setLang(savedLang);
      setCartLoaded(true);
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [cartKey, shopSlug, safeProducts]);

  useEffect(() => {
    if (!cartLoaded) return;
    try {
      localStorage.setItem(cartKey, JSON.stringify(activeCart));
    } catch {}
  }, [activeCart, cartLoaded, cartKey]);

  useEffect(() => {
    if (!cartLoaded) return;
    try {
      localStorage.setItem(`lang:${shopSlug}`, lang);
    } catch {}
  }, [lang, shopSlug, cartLoaded]);

  useEffect(() => {
    if (!cartOpen) return;

    const previousOverflow = document.body.style.overflow;
    const previouslyFocused = document.activeElement;
    const cartButton = cartButtonRef.current;
    document.body.style.overflow = "hidden";

    const focusableSelector =
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

    const focusTimer = window.setTimeout(() => {
      const first = drawerRef.current?.querySelector(focusableSelector);
      first?.focus();
    }, 0);

    function onKey(event) {
      if (event.key === "Escape") {
        setCartOpen(false);
        return;
      }

      if (event.key !== "Tab" || !drawerRef.current) return;

      const focusable = Array.from(
        drawerRef.current.querySelectorAll(focusableSelector)
      ).filter((element) => element.offsetParent !== null);

      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      } else if (!drawerRef.current.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      }
    }

    window.addEventListener("keydown", onKey);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
      if (cartButton) cartButton.focus();
      else if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus();
    };
  }, [cartOpen]);

  const categories = useMemo(() => {
    const values = safeProducts
      .map((product) => String(product.category || "").trim())
      .filter(Boolean);
    return Array.from(new Set(values)).sort((a, b) => a.localeCompare(b));
  }, [safeProducts]);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    const result = safeProducts.filter((product) => {
      const matchesQuery =
        !query ||
        String(product.name || "").toLowerCase().includes(query) ||
        String(product.category || "").toLowerCase().includes(query);
      const matchesCategory =
        category === "all" || String(product.category || "") === category;
      return matchesQuery && matchesCategory;
    });

    if (sort === "price_low") {
      result.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sort === "price_high") {
      result.sort((a, b) => Number(b.price) - Number(a.price));
    } else if (sort === "stock") {
      result.sort((a, b) => Number(a.stock) - Number(b.stock));
    }

    return result;
  }, [safeProducts, search, category, sort]);

  const pageCount = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const resetPage = () => setPage(1);
  const visibleProducts = filteredProducts.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const totalCartPrice = activeCart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const cartCount = activeCart.reduce((count, item) => count + item.quantity, 0);
  const sellerNumber = toWhatsAppNumber(shopPhone);

  const handleAddToCart = useCallback((product) => {
    const stock = Number(product.stock) || 0;
    if (stock <= 0) return;

    setCart((previous) => {
      const found = previous.find((item) => item.id === product.id);
      const price = Number(product.price) || 0;

      if (found) {
        if (found.quantity >= stock) return previous;
        return previous.map((item) =>
          item.id === product.id
            ? {
                ...item,
                price,
                name: product.name,
                image_url: product.image_url || null,
                stock,
                quantity: item.quantity + 1,
              }
            : item
        );
      }

      return [
        ...previous,
        {
          id: product.id,
          name: product.name,
          price,
          image_url: product.image_url || null,
          category: product.category || null,
          stock,
          quantity: 1,
        },
      ];
    });
  }, []);

  function changeQuantity(id, delta) {
    setCart((previous) =>
      previous
        .map((item) => {
          if (item.id !== id) return item;
          const max = Number.isFinite(item.stock) ? item.stock : 1;
          const next = Math.min(Math.max(item.quantity + delta, 1), max);
          return { ...item, quantity: next };
        })
        .filter((item) => item.quantity <= item.stock)
    );
  }

  function handleRemoveFromCart(id) {
    setCart((previous) => previous.filter((item) => item.id !== id));
  }

  function reloadPage() {
    window.location.reload();
  }

  return (
    <div className="store-page">
      <header className="store-header">
        <div className="store-header-inner">
          <div className="store-brand">
            <div className="store-brand-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path d="M12 2C6.48 2 2 6.48 2 12c0 1.54.36 3 .97 4.29L2 22l5.71-.97C9 21.64 10.46 22 12 22c5.52 0 10-4.48 10-10S17.52 2 12 2Z" fill="#0d9488" fillOpacity="0.15" />
                <path d="M12 2C6.48 2 2 6.48 2 12c0 1.54.36 3 .97 4.29L2 22l5.71-.97C9 21.64 10.46 22 12 22c5.52 0 10-4.48 10-10S17.52 2 12 2Z" stroke="#0d9488" strokeWidth="1.6" fill="none" />
                <circle cx="12" cy="12" r="1.6" fill="#0d9488" />
              </svg>
            </div>
            <div className="store-brand-copy">
              <h1 className="store-title">{shopName || shopSlug}</h1>
              <p className="store-subtitle">
                {t("Powered by OdaLink", "Inaendeshwa na OdaLink")}
              </p>
            </div>
          </div>

          <div className="store-header-actions">
            {sellerNumber && (
              <a
                className="store-contact-btn"
                href={`https://wa.me/${sellerNumber}`}
                target="_blank"
                rel="noreferrer"
                aria-label={t("Contact seller on WhatsApp", "Wasiliana na muuzaji kwa WhatsApp")}
              >
                {ICONS.whatsapp}
                <span>{t("Contact", "Wasiliana")}</span>
              </a>
            )}

            <button
              type="button"
              className="lang-btn"
              onClick={() => setLang(lang === "en" ? "sw" : "en")}
              aria-label={t("Switch to Swahili", "Badilisha hadi Kiingereza")}
            >
              {lang === "en" ? "SW" : "EN"}
            </button>

            <button
              ref={cartButtonRef}
              type="button"
              className="cart-btn"
              onClick={() => setCartOpen(true)}
              aria-label={t(`Open cart, ${cartCount} items`, `Fungua kikapu, bidhaa ${cartCount}`)}
            >
              {ICONS.cart}
              {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
            </button>
          </div>
        </div>
      </header>

      <main className="store-main">
        {!acceptsOrders && (
          <div className="store-alert" role="status">
            <span>{ICONS.alert}</span>
            <div>
              <strong>{t("This store is not taking orders right now.", "Duka hili halipokei oda kwa sasa.")}</strong>
              <p>{t("You can still browse products.", "Bado unaweza kutazama bidhaa.")}</p>
            </div>
          </div>
        )}

        {productsError && (
          <div className="store-alert" role="alert">
            <span>{ICONS.alert}</span>
            <div>
              <strong>{t("Products could not be loaded.", "Bidhaa hazikuweza kupakuliwa.")}</strong>
              <p>{t("Check your connection and try again.", "Angalia muunganisho wako kisha ujaribu tena.")}</p>
            </div>
            <button type="button" onClick={reloadPage}>
              {ICONS.refresh}
              {t("Retry", "Jaribu tena")}
            </button>
          </div>
        )}

        <div className="store-controls">
          <label className="store-search">
            <span className="sr-only">{t("Search products", "Tafuta bidhaa")}</span>
            <span className="store-search-icon">{ICONS.search}</span>
            <input
              type="search"
              placeholder={t("Search product...", "Tafuta bidhaa...")}
              value={search}
              onChange={(event) => {
                resetPage();
                setSearch(event.target.value);
              }}
            />
          </label>

          <div className="store-filter-row">
            {categories.length > 0 && (
              <label className="store-select-wrap">
                <span className="sr-only">{t("Category", "Aina")}</span>
                <select
                  value={category}
                  onChange={(event) => {
                    resetPage();
                    setCategory(event.target.value);
                  }}
                >
                  <option value="all">{t("All categories", "Aina zote")}</option>
                  {categories.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="store-select-wrap">
              <span className="sr-only">{t("Sort products", "Panga bidhaa")}</span>
              <select
                value={sort}
                onChange={(event) => {
                  resetPage();
                  setSort(event.target.value);
                }}
              >
                <option value="featured">{t("Featured", "Zilizochaguliwa")}</option>
                <option value="price_low">{t("Price: low to high", "Bei: ndogo hadi kubwa")}</option>
                <option value="price_high">{t("Price: high to low", "Bei: kubwa hadi ndogo")}</option>
                <option value="stock">{t("Lowest stock", "Zilizobaki kidogo")}</option>
              </select>
            </label>
          </div>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="store-empty">
            <div className="store-empty-icon">{ICONS.search}</div>
            <p>{t("No product found", "Hakuna bidhaa iliyopatikana")}</p>
            <span>
              {t("Try another search or category.", "Jaribu utafutaji au aina nyingine.")}
            </span>
          </div>
        ) : (
          <>
            <div className="product-list">
              {visibleProducts.map((product) => {
                const stock = Number(product.stock) || 0;
                const inCart = activeCart.find((item) => item.id === product.id)?.quantity ?? 0;
                const soldOut = stock <= 0;
                const atMax = inCart >= stock;

                return (
                  <div key={product.id} className="product-card">
                    <ProductCard
                      id={product.id}
                      name={product.name}
                      price={product.price}
                      image={product.image_url}
                      category={product.category}
                      stock={stock}
                      lang={lang}
                      shopSlug={shopSlug}
                    />

                    <button
                      type="button"
                      className="add-btn"
                      onClick={() => handleAddToCart(product)}
                      disabled={!acceptsOrders || soldOut || atMax}
                    >
                      {!acceptsOrders
                        ? t("Orders unavailable", "Oda hazipokelewi")
                        : soldOut
                        ? t("Out of stock", "Bidhaa imeisha")
                        : atMax
                        ? t("Max in cart", "Umefikia kiwango cha juu")
                        : inCart > 0
                        ? t(`Add more - ${inCart}`, `Ongeza zaidi - ${inCart}`)
                        : t("Add To Cart", "Weka kwenye kikapu")}
                    </button>
                  </div>
                );
              })}
            </div>

            {pageCount > 1 && (
              <div className="store-pagination" aria-label={t("Product pages", "Kurasa za bidhaa")}>
                <button
                  type="button"
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                  disabled={currentPage === 1}
                >
                  {t("Previous", "Nyuma")}
                </button>
                <span>
                  {currentPage} / {pageCount}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((value) => Math.min(pageCount, value + 1))}
                  disabled={currentPage === pageCount}
                >
                  {t("Next", "Mbele")}
                </button>
              </div>
            )}
          </>
        )}
      </main>

      {cartCount > 0 && !cartOpen && (
        <button type="button" className="cart-floating" onClick={() => setCartOpen(true)}>
          <span className="cart-floating-count">{cartCount}</span>
          <span>{t("View cart", "Tazama kikapu")}</span>
          <strong>{totalCartPrice.toLocaleString()} TZS</strong>
        </button>
      )}

      {cartOpen && (
        <div className="cart-overlay" onClick={() => setCartOpen(false)}>
          <div
            ref={drawerRef}
            className="cart-drawer"
            role="dialog"
            aria-modal="true"
            aria-label={t("Your cart", "Kikapu chako")}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="cart-drawer-header">
              <h3>
                {cartCount > 0
                  ? t(`Your cart (${cartCount})`, `Kikapu chako (${cartCount})`)
                  : t("Your cart", "Kikapu chako")}
              </h3>
              <button
                type="button"
                className="cart-close"
                onClick={() => setCartOpen(false)}
                aria-label={t("Close cart", "Funga kikapu")}
              >
                {ICONS.close}
              </button>
            </div>

            <div className="cart-drawer-body">
              {activeCart.length === 0 ? (
                <div className="cart-empty-state">
                  <div className="cart-empty-icon">{ICONS.cart}</div>
                  <p className="cart-empty-title">
                    {t("Your cart is empty", "Kikapu chako hakina bidhaa")}
                  </p>
                  <p className="cart-empty-text">
                    {t("Add some products to get started", "Ongeza bidhaa ili uanze")}
                  </p>
                  <button
                    type="button"
                    className="cart-continue-btn"
                    onClick={() => setCartOpen(false)}
                  >
                    {t("Continue Shopping", "Endelea Kununua")}
                  </button>
                </div>
              ) : (
                <>
                  {activeCart.map((item) => {
                    const max = Number.isFinite(item.stock) ? item.stock : 1;
                    const remaining = max - item.quantity;
                    return (
                      <div key={item.id} className="cart-row">
                        {item.image_url ? (
                          <Image
                            src={item.image_url}
                            alt={item.name}
                            width={48}
                            height={48}
                          />
                        ) : (
                          <div className="cart-img-placeholder" aria-hidden="true" />
                        )}

                        <div className="cart-info">
                          <span className="cart-name">{item.name}</span>
                          <span className="cart-line-price">
                            {(item.price * item.quantity).toLocaleString()} TZS
                          </span>
                          {remaining < LOW_STOCK && (
                            <span className="cart-low-stock">
                              {t(`Only ${remaining} left in stock`, `Zimesalia ${remaining} tu`) }
                            </span>
                          )}
                        </div>

                        <div className="qty-controls">
                          <button
                            type="button"
                            onClick={() => changeQuantity(item.id, -1)}
                            disabled={item.quantity <= 1}
                            aria-label={t(`Decrease ${item.name}`, `Punguza ${item.name}`)}
                          >
                            {ICONS.minus}
                          </button>
                          <span>{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => changeQuantity(item.id, 1)}
                            disabled={item.quantity >= max}
                            aria-label={t(`Increase ${item.name}`, `Ongeza ${item.name}`)}
                          >
                            +
                          </button>
                        </div>

                        <button
                          type="button"
                          className="cart-delete"
                          onClick={() => handleRemoveFromCart(item.id)}
                          aria-label={t(`Remove ${item.name}`, `Ondoa ${item.name}`)}
                        >
                          {ICONS.trash}
                        </button>
                      </div>
                    );
                  })}

                  <div className="cart-footer">
                    <p className="cart-total">
                      {t("Total:", "Jumla:")}{" "}
                      <strong>{totalCartPrice.toLocaleString()} TZS</strong>
                    </p>

                    <CheckoutForm
                      cart={activeCart}
                      cartTotal={totalCartPrice}
                      shopId={shopId}
                      shopName={shopName}
                      shopPhone={shopPhone}
                      shopSlug={shopSlug}
                      lang={lang}
                      acceptsOrders={acceptsOrders}
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ProductList;
