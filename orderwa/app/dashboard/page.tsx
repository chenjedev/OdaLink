"use client";

import ShopSettings from "../components/dashboard/ShopSettings";
import ProductPage from "./products/page";
import OrdersPanel, {
  type Order,
  niceName,
} from "../components/dashboard/OrdersPanel";
import SubscriptionPanel from "../components/dashboard/SubscriptionPanel";
import SkeletonLoader from "../components/SkeletonLoader";
import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowUpRight,
  ClipboardList,
  CircleDollarSign,
  CreditCard,
  LayoutDashboard,
  Package,
  ShoppingBag,
  Settings as SettingsIcon,
  Share2,
  Copy,
  ExternalLink,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

// CHANGE 1: Shop now has phone (the WhatsApp number)
type Shop = {
  id: string;
  name: string;
  slug: string;
  phone: string | null;
  is_active: boolean | null;
  expires_at?: string | null;
  created_at?: string | null;
};

type Product = {
  id: number | string;
  name: string;
  price: number;
  stock: number | null;
  category?: string | null;
  image_url?: string | null;
};

type OrderRow = Order;

type Lang = "en" | "sw";

type DashboardTab =
  | "overview"
  | "orders"
  | "products"
  | "subscription"
  | "settings";

function sumTotals(list: OrderRow[]) {
  return list.reduce(
    (sum, order) => sum + Number(order.total || 0),
    0
  );
}

function formatTzs(amount: number) {
  return `TZS ${new Intl.NumberFormat("en-US").format(amount)}`;
}

function formatNumber(amount: number) {
  return new Intl.NumberFormat("en-US").format(amount);
}

const dashboardTabs: {
  id: DashboardTab;
  label: string;
  icon: ReactNode;
}[] = [
  { id: "overview", label: "Overview", icon: <LayoutDashboard size={16} /> },
  { id: "orders", label: "Orders", icon: <ClipboardList size={16} /> },
  { id: "products", label: "Products", icon: <Package size={16} /> },
  { id: "subscription", label: "Subscription", icon: <CreditCard size={16} /> },
  { id: "settings", label: "Settings", icon: <SettingsIcon size={16} /> },
];

function StatCard({
  icon,
  label,
  value,
  note,
  alert = false,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  note: string;
  alert?: boolean;
  onClick?: () => void;
}) {
  const className = `ov-stat${alert ? " is-alert" : ""}`;
  const content = (
    <>
      <span className="ov-icon">{icon}</span>
      <span className="ov-label">{label}</span>
      <strong className="ov-value">{value}</strong>
      <span className="ov-note">{note}</span>
    </>
  );

  if (onClick) {
    return (
      <button type="button" className={className} onClick={onClick}>
        {content}
      </button>
    );
  }

  return <div className={className}>{content}</div>;
}

export default function DashboardPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [shop, setShop] = useState<Shop | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [lang, setLang] = useState<Lang>("en");
  const [activeTab, setActiveTab] = useState<DashboardTab>("overview");
  const [ordersFilter, setOrdersFilter] = useState("all");
  const [ordersDate, setOrdersDate] = useState("");
  const [productsFilter, setProductsFilter] = useState<"all" | "low">("all");
  const [ordersQuery, setOrdersQuery] = useState("");
  const [notice, setNotice] = useState("");
  const [paidUntil, setPaidUntil] = useState<string | null>(null);
  const [ordersVersion, setOrdersVersion] = useState(0);
  const [nowMs] = useState<number>(() => Date.now());

  const t = (en: string, sw: string) => (lang === "en" ? en : sw);

  // Shop URL: domain + /slug
  const shopUrl = shop
    ? `https://odalink.store/${shop.slug}`
    : "";

  // CHANGE 3: a shop is "not set up" until it has a name and a WhatsApp number.
  // This is calculated on every render, so it flips to false by itself
  // as soon as setShop() receives the saved details.
  const needsSetup =
    !!shop && (!shop.name?.trim() || !shop.phone?.trim());
  const shopDisabled = !!shop && shop.is_active === false;

  useEffect(() => {
    function applyUrlState() {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get("tab");

      if (
        tab === "overview" ||
        tab === "orders" ||
        tab === "products" ||
        tab === "subscription" ||
        tab === "settings"
      ) {
        setActiveTab(tab);
      }

      const q = params.get("q") ?? "";
      if (tab === "orders" && q) {
        setOrdersFilter("all");
        setOrdersDate("");
      }
      setOrdersQuery(q);
    }

    applyUrlState();
    window.addEventListener("popstate", applyUrlState);

    return () => {
      window.removeEventListener("popstate", applyUrlState);
    };
  }, []);

  useEffect(() => {
    function syncLanguage(event?: Event) {
      const customEvent = event as CustomEvent<Lang> | undefined;
      const eventLang = customEvent?.detail;
      const storedLang = localStorage.getItem("odLinkLanguage");

      const nextLang =
        eventLang === "en" || eventLang === "sw"
          ? eventLang
          : storedLang === "en" || storedLang === "sw"
            ? storedLang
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
    let mounted = true;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    async function loadOrders(shopId: string) {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .eq("shop_id", shopId)
        .order("created_at", { ascending: false });

      if (error) {
        console.error(error.message);
        return;
      }

      if (mounted) setOrders((data as OrderRow[]) ?? []);
    }

    async function load() {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;

        if (!user) {
          router.replace("/login");
          return;
        }

        if (!mounted) return;

        // CHANGE 2a: also read "phone"
        const { data: shopData, error: shopError } = await supabase
          .from("shops")
          .select("id, name, slug, phone, is_active, expires_at, created_at")
          .eq("owner_id", user.id)
          .maybeSingle();

        if (shopError) throw shopError;
        let resolvedShop = (shopData as Shop | null) ?? null;

        // First-time login: create a shop row so the seller can complete setup.
        if (!resolvedShop) {
          const base = `shop-${user.id.replace(/-/g, "").slice(0, 8)}`;
          let created: Shop | null = null;
          for (let i = 0; i < 4; i++) {
            const slug = i === 0 ? base : `${base}-${i + 1}`;
            const { data, error: createErr } = await supabase
              .from("shops")
              .insert({ id: user.id, owner_id: user.id, name: "", slug, phone: null })
              .select("id, name, slug, phone, is_active, expires_at, created_at")
              .maybeSingle();
            if (!createErr && data) {
              created = data as Shop;
              break;
            }
            if (createErr) console.error("Create shop failed:", createErr.code, createErr.message, createErr.details);
          }
          if (!created) {
            const { data: retry } = await supabase
              .from("shops")
              .select("id, name, slug, phone, is_active, expires_at, created_at")
              .eq("owner_id", user.id)
              .maybeSingle();
            created = (retry as Shop | null) ?? null;
          }
          resolvedShop = created;
        }

        if (!mounted) return;

        setShop(resolvedShop);

        // CHANGE 2b: new user with an incomplete shop -> open Settings first
        if (resolvedShop && (!resolvedShop.name?.trim() || !resolvedShop.phone?.trim())) {
          setActiveTab("settings");
        }

        if (resolvedShop) {
          const [productsResult, subResult] = await Promise.all([
            supabase
              .from("products")
              .select("*")
              .eq("shop_id", resolvedShop.id)
              .or("is_active.is.null,is_active.eq.true")
              .order("id"),
            supabase
              .from("subscriptions")
              .select("paid_until")
              .eq("shop_id", resolvedShop.id)
              .maybeSingle(),
          ]);

          await loadOrders(resolvedShop.id);

          if (!mounted) return;

          if (productsResult.error) {
            console.error(productsResult.error.message);
          } else {
            setProducts((productsResult.data as Product[]) ?? []);
          }

          if (subResult.error) {
            console.error(subResult.error.message);
          } else {
            setPaidUntil((subResult.data as { paid_until: string | null } | null)?.paid_until ?? null);
          }

          channel = supabase
            .channel(`dashboard-orders-${resolvedShop.id}`)
            .on(
              "postgres_changes",
              {
                event: "*",
                schema: "public",
                table: "orders",
                filter: `shop_id=eq.${resolvedShop.id}`,
              },
              () => {
                void loadOrders(resolvedShop.id);
              }
            )
            .subscribe();
        }
      } catch (error) {
        console.error("Dashboard loading failed:", error);

        if (mounted) {
          setNotice(
            "Could not load all dashboard data. Please refresh."
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    void load();

    return () => {
      mounted = false;
      if (channel) void supabase.removeChannel(channel);
    };
  }, [router]);

  useEffect(() => {
    const shopId = shop?.id;
    if (!shopId || ordersVersion === 0) return;
    let active = true;
    async function refreshOrders() {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .eq("shop_id", shopId)
        .order("created_at", { ascending: false });

      if (error) {
        console.error(error.message);
        return;
      }
      if (active) setOrders((data as OrderRow[]) ?? []);
    }
    void refreshOrders();
    return () => {
      active = false;
    };
  }, [shop?.id, ordersVersion]);

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const stockWorth = products.reduce(
    (sum, product) => sum + Number(product.price) * (product.stock ?? 0),
    0
  );

  const todayOrders = orders.filter(
    (order) =>
      new Date(order.created_at) >= startOfToday &&
      order.status.toLowerCase() !== "cancelled"
  );

  const pendingOrders = orders.filter(
    (order) => order.status.toLowerCase() === "pending"
  );

  const revenue = sumTotals(
    orders.filter((order) =>
      ["confirmed", "delivered"].includes(order.status.toLowerCase())
    )
  );

  // Products with 4 or fewer in stock count as low (same rule as the product list)
  const lowStockCount = products.filter(
    (product) => (product.stock ?? 0) <= 4
  ).length;

  const accessUntilValue = paidUntil ?? shop?.expires_at ?? null;
  const subscriptionDaysLeft = accessUntilValue && nowMs
    ? Math.ceil((new Date(accessUntilValue).getTime() - nowMs) / (1000 * 60 * 60 * 24))
    : null;
  const showSubscriptionBanner =
    !!shop && !needsSetup && subscriptionDaysLeft !== null && subscriptionDaysLeft <= 5;

  // Today as YYYY-MM-DD in the phone's local time
  const todayStr = new Date().toLocaleDateString("en-CA");

  function setDashboardTab(
    tab: DashboardTab,
    params?: { status?: string; date?: string; q?: string }
  ) {
    setActiveTab(tab);

    const url = new URL(window.location.href);
    url.searchParams.set("tab", tab);
    url.searchParams.delete("q");

    if (tab === "orders" && params?.q) {
      url.searchParams.set("q", params.q);
    }

    router.replace(`${url.pathname}${url.search}`, {
      scroll: false,
    });
  }

  function openOrders(status = "all", date = "", q = "") {
    setOrdersFilter(status);
    setOrdersDate(date);
    setOrdersQuery(q);
    setDashboardTab("orders", { status, date, q });
  }

  // Next.js pages cannot take custom props, so the filter is handed over
  // to the products page through sessionStorage.
  function rememberProductsFilter(filter: "all" | "low") {
    try {
      sessionStorage.setItem("odProductsFilter", filter);
    } catch {
      // storage unavailable: products simply open unfiltered
    }
  }

  function openProducts(filter: "all" | "low" = "all") {
    rememberProductsFilter(filter);
    setProductsFilter(filter);
    setDashboardTab("products");
  }

  function statusText(status: string) {
    if (lang === "en") return status;
    const labels: Record<string, string> = {
      pending: "Inasubiri",
      confirmed: "Imethibitishwa",
      delivered: "Imefikishwa",
      cancelled: "Imeghairiwa",
    };
    return labels[status.toLowerCase()] ?? status;
  }

  function shortDate(value: string) {
    const d = new Date(value);
    const loc = lang === "sw" ? "sw-TZ" : "en-GB";
    const day = d.toLocaleDateString(loc, { day: "numeric", month: "short" });
    const time = d.toLocaleTimeString(loc, {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    return `${day} ${time}`;
  }

  async function copyShopLink() {
    if (!shopUrl) return;

    try {
      await navigator.clipboard.writeText(shopUrl);
      setNotice(t("Shop link copied!", "Link ya duka imenakiliwa!"));
    } catch {
      setNotice(
        t(
          "Could not copy the link. Please copy it manually.",
          "Imeshindwa kunakili link. Tafadhali nakili mwenyewe."
        )
      );
    }
  }

  async function shareShopLink() {
    if (!shop || !shopUrl) return;

    try {
      if (navigator.share) {
        await navigator.share({
          title: shop.name,
          text: t(
            `Visit ${shop.name} on OdaLink`,
            `Tembelea ${shop.name} kupitia OdaLink`
          ),
          url: shopUrl,
        });
      } else {
        await navigator.clipboard.writeText(shopUrl);
        setNotice(
          t(
            "Sharing is unavailable here. Link copied instead.",
            "Kushare hakupatikani hapa. Link imenakiliwa badala yake."
          )
        );
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        return;
      }

      setNotice(
        t(
          "Could not share the link. Try copying it instead.",
          "Imeshindwa kushare link. Jaribu kuinakili."
        )
      );
    }
  }

  if (loading) {
    return (
      <div className="oda-dashboard">
        <SkeletonLoader label={t("Loading...", "Inapakia...")} variant="dashboard" />
      </div>
    );
  }

  const pageDescription: Record<DashboardTab, string> = {
    overview: "",
    orders: "",
    products: t(
      "Manage products, photos and stock.",
      "Dhibiti bidhaa, picha na stoo."
    ),
    subscription: t(
      "Manage your subscription and payments.",
      "Dhibiti usajili na malipo yako."
    ),
    settings: t(
      "Manage shop details and payment methods.",
      "Dhibiti taarifa za duka na njia za malipo."
    ),
  };

  return (
    <div className="oda-dashboard">
      <header className="dashboard-topbar">
        <div className="dashboard-topbar-inner">
          <Link href="/" className="dashboard-brand">
            <div className="dashboard-brand-icon">
              <Image src="/odalink-logo.png" alt="" width={36} height={37} priority />
            </div>
            <span className="dashboard-brand-copy">
              <strong>{shop?.name?.trim() || "OdaLink"}</strong>
              <small>Powered by OdaLink</small>
            </span>
          </Link>

          {shop && !needsSetup && (
            <a
              href={shopUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="dashboard-storefront-link"
            >
              {t("Open store", "Fungua duka")}
              <ExternalLink size={16} />
            </a>
          )}
        </div>
      </header>

      <div className="dashboard-tabs-wrapper">
        <div className="dashboard-tabs">
          {dashboardTabs.map((tab) => {
            // CHANGE 4: while setup is missing, only Settings can be opened
            const locked = needsSetup && tab.id !== "settings";

            return (
              <button
                key={tab.id}
                type="button"
                className={`dashboard-tab${
                  activeTab === tab.id ? " is-active" : ""
                }${locked ? " is-locked" : ""}`}
                onClick={() => {
                  if (locked) return;
                  setOrdersFilter("all");
                  setOrdersDate("");
                  setOrdersQuery("");
                  rememberProductsFilter("all");
                  setProductsFilter("all");
                  setDashboardTab(tab.id);
                }}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <main className={`dashboard-content${activeTab === "orders" ? " dashboard-content-orders" : ""}`}>
        {activeTab !== "products" && activeTab !== "overview" && activeTab !== "orders" && (
          <div className="dashboard-page-heading">
            <div>
              <p>{pageDescription[activeTab]}</p>
            </div>
          </div>
        )}

        {/* CHANGE 5: banner shown only while the shop is incomplete */}
        {needsSetup && (
          <p className="dashboard-live-message" role="status">
            {t(
              "Welcome! Add your shop name and WhatsApp number below to start.",
              "Karibu! Weka jina la duka na namba ya WhatsApp hapo chini ili kuanza."
            )}
          </p>
        )}

        {shopDisabled && (
          <p className="dashboard-live-message" role="status">
            {t(
              "Your shop is currently disabled by an administrator. Customers cannot place orders until it is re-enabled.",
              "Duka lako limezimwa na msimamizi. Wateja hawawezi kuweka oda mpaka litakapowashwa tena."
            )}
          </p>
        )}

        {showSubscriptionBanner && (
          <div className="dashboard-live-message" role="status" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <span>
              {subscriptionDaysLeft === null
                ? t("Your shop has no active subscription.", "Duka lako halina usajili unaoendelea.")
                : subscriptionDaysLeft < 0
                  ? t("Your subscription has expired.", "Usajili wako umeisha.")
                  : subscriptionDaysLeft === 0
                    ? t("Your subscription expires today.", "Usajili wako unaisha leo.")
                    : t(
                        `Your subscription expires in ${subscriptionDaysLeft} day${subscriptionDaysLeft === 1 ? "" : "s"}.`,
                        `Usajili wako unaisha ndani ya siku ${subscriptionDaysLeft}.`
                      )}
            </span>
            <Link
              href="/dashboard/subscription"
              className="dashboard-primary-button"
              style={{ padding: "8px 14px", fontSize: 13, textDecoration: "none" }}
            >
              {t("Pay now", "Lipa sasa")}
            </Link>
          </div>
        )}

        {notice && (
          <p className="dashboard-live-message" role="status">
            {notice}
          </p>
        )}

        {!shop && (
          <section className="dashboard-panel">
            <h2>{t("No shop found", "Duka halijapatikana")}</h2>
            <p className="dashboard-muted-copy">
              {t(
                "We couldn't find a shop connected to your account.",
                "Hatukuweza kupata duka lililounganishwa na akaunti yako."
              )}
            </p>
          </section>
        )}

        {activeTab === "overview" && shop && (
          <div className="ov-wrap">
            <div className="ov-grid">
              <StatCard
                alert={pendingOrders.length > 0}
                icon={<ClipboardList size={18} />}
                label={t("Pending orders", "Zinazosubiri")}
                value={String(pendingOrders.length)}
                note={t("Tap to follow up", "Bonyeza kuzifuatilia")}
                onClick={() => openOrders("pending")}
              />

              <StatCard
                icon={<ShoppingBag size={18} />}
                label={t("Orders today", "Oda za leo")}
                value={String(todayOrders.length)}
                note={formatTzs(sumTotals(todayOrders))}
                onClick={() => openOrders("all", todayStr)}
              />

              <StatCard
                icon={<Package size={18} />}
                label={t("Products", "Bidhaa")}
                value={String(products.length)}
                note={
                  lowStockCount > 0
                    ? `${lowStockCount} ${t(
                        "low on stock",
                        "zina stoo ndogo"
                      )}`
                    : `${t("Stock worth", "Thamani ya stoo")} ${formatTzs(
                        stockWorth
                      )}`
                }
                onClick={() =>
                  openProducts(lowStockCount > 0 ? "low" : "all")
                }
              />

              <StatCard
                icon={<CircleDollarSign size={18} />}
                label={t("Revenue (TZS)", "Mapato (TZS)")}
                value={formatNumber(revenue)}
                note={t(
                  "Confirmed + delivered, all time",
                  "Zilizothibitishwa + zilizofikishwa, zote"
                )}
              />
            </div>

            <section className="ov-card">
              <div className="ov-card-head">
                <h2>{t("Recent orders", "Oda za hivi karibuni")}</h2>

                <button
                  type="button"
                  className="ov-link"
                  onClick={() => openOrders()}
                >
                  {t("View all", "Angalia zote")} <ArrowUpRight size={14} />
                </button>
              </div>

              {orders.slice(0, 3).map((order) => (
                <button
                  key={order.id}
                  type="button"
                  className="ov-row"
                  onClick={() =>
                    openOrders("all", "", String(order.id))
                  }
                >
                  <div className="ov-row-title">
                    <span>#{order.id}</span>
                    {niceName(order.customer_name) || t("Customer", "Mteja")}
                  </div>
                  <div className="ov-row-sub">
                    <strong className="ov-row-total">{formatNumber(Number(order.total))} TZS</strong>
                    <span className="ov-row-date">{shortDate(order.created_at)}</span>
                  </div>
                  <span
                    className={`ov-badge ov-badge-${order.status.toLowerCase()}`}
                  >
                    {statusText(order.status)}
                  </span>
                </button>
              ))}

              {orders.length === 0 && (
                <p className="ov-empty">
                  {t("No orders yet.", "Bado hakuna oda.")}
                </p>
              )}
            </section>
          </div>
        )}

        {activeTab === "orders" && shop && (
          <div className="orders-wrap">
            <OrdersPanel
              orders={orders}
              lang={lang}
              shopId={shop.id}
              acceptsOrders={!shopDisabled}
              initialStatus={ordersFilter}
              initialDate={ordersDate}
              initialQuery={ordersQuery}
              onStatusChanged={(id, status) =>
                setOrders((prev) =>
                  prev.map((o) => (o.id === id ? { ...o, status } : o))
                )
              }
              onOrderCreated={() => setOrdersVersion((v) => v + 1)}
            />
          </div>
        )}

        {activeTab === "products" && shop && (
          <section className="dashboard-panel">
            <ProductPage
              key={productsFilter}
              initialProducts={products}
              initialShop={shop}
              onProductsChanged={setProducts}
            />
          </section>
        )}

        {activeTab === "subscription" && shop && (
          <SubscriptionPanel shopId={shop.id} shopName={shop.name || ""} disabled={shopDisabled} />
        )}

        {activeTab === "settings" && shop && (
          <div className="dashboard-panel-stack">
            {/* The shop link only makes sense once the shop is set up */}
            {!needsSetup && (
              <section className="dashboard-panel mb-5">
                <p className="dashboard-section-kicker">
                  {t("YOUR SHOP LINK", "LINK YA DUKA LAKO")}
                </p>

                <div className="settings-shop-link">
                  <a
                    href={shopUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shop-link-value"
                  >
                    {shopUrl}
                  </a>

                  <div className="shop-link-actions">
                    <button
                      type="button"
                      className="dashboard-primary-button"
                      onClick={() => void copyShopLink()}
                    >
                      <Copy size={16} />
                      {t("Copy Link", "Nakili Link")}
                    </button>

                    <button
                      type="button"
                      className="dashboard-primary-button"
                      onClick={() => void shareShopLink()}
                    >
                      <Share2 size={16} />
                      {t("Share Link", "Shiriki Link")}
                    </button>
                  </div>
                </div>
              </section>
            )}

            <section className="dashboard-panel">
              {/* CHANGE 6: when Settings saves, update the shop here too */}
              <ShopSettings
                onShopSaved={(saved) => {
                  setShop(saved);
                  setNotice("");
                }}
              />
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

