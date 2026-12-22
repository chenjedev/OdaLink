"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { trackEvent } from "../../lib/trackEvent";

function Placeholder({ name }) {
  return (
    <div className="pd-placeholder" aria-hidden="true">
      {String(name || "?").trim().charAt(0).toUpperCase()}
    </div>
  );
}

export default function ProductDetail({
  product,
  shopSlug,
  shopId,
  shopName,
  shopPhone,
  acceptsOrders = true,
}) {
  const router = useRouter();
  const [imageFailed, setImageFailed] = useState(false);
  const [lang, setLang] = useState("en");
  const [quantity, setQuantity] = useState(1);
  const [notice, setNotice] = useState("");

  const stock = Number(product.stock) || 0;
  const soldOut = stock <= 0;
  const t = (en, sw) => (lang === "sw" ? sw : en);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        setLang(localStorage.getItem(`lang:${shopSlug}`) === "sw" ? "sw" : "en");
      } catch {}
    }, 0)
    trackEvent(shopId, "product_view", product.id, {
      name: product.name,
      slug: shopSlug,
    });
    return () => window.clearTimeout(timer)
  }, [product.id, product.name, shopId, shopSlug]);

  function addToCart() {
    if (soldOut || !acceptsOrders) return;
    const key = `cart:${shopSlug}`;

    try {
      const saved = JSON.parse(localStorage.getItem(key) || "[]");
      const current = Array.isArray(saved) ? saved : [];
      const existing = current.find((item) => String(item.id) === String(product.id));
      const next = existing
        ? current.map((item) =>
            String(item.id) === String(product.id)
              ? {
                  ...item,
                  quantity: Math.min(Number(item.quantity) + quantity, stock),
                  price: Number(product.price) || 0,
                  name: product.name,
                }
              : item
          )
        : [
            ...current,
            {
              id: product.id,
              name: product.name,
              price: Number(product.price) || 0,
              image_url: product.image_url || null,
              category: product.category || null,
              stock,
              quantity,
            },
          ];

      localStorage.setItem(key, JSON.stringify(next));
      trackEvent(shopId, "add_to_cart", product.id, {quantity});
      setNotice(t("Added to cart.", "Imewekwa kwenye kikapu."));
      router.push(`/${shopSlug}`);
    } catch {
      setNotice(t("Could not update your cart.", "Imeshindwa kusasisha kikapu."));
    }
  }

  async function shareProduct() {
    const url = window.location.href;
    const data = {
      title: product.name,
      text: `${product.name} - ${Number(product.price || 0).toLocaleString()} TZS`,
      url,
    };

    try {
      if (navigator.share) await navigator.share(data);
      else {
        await navigator.clipboard.writeText(url);
        setNotice(t("Product link copied.", "Link ya bidhaaimenakiliwa."));
      }
    } catch {}
  }

  const digits = String(shopPhone || "").replace(/\D/g, "");
  const whatsapp = digits.startsWith("0")
    ? `255${digits.slice(1)}`
    : digits.length === 9
    ? `255${digits}`
    : digits;

  return (
    <main className="pd-page">
      <style>{styles}</style>

      <div className="pd-card">
        <div className="pd-topbar">
          <Link href={`/${shopSlug}`} className="pd-back">
            {t("Back to shop", "Rudi dukani")}
          </Link>
          <button type="button" onClick={shareProduct} className="pd-share">
            {t("Share", "Shiriki")}
          </button>
        </div>

        {!acceptsOrders && (
          <div className="pd-alert" role="status">
            <strong>{t("This store is not taking orders right now.", "Duka hili halipokei oda kwa sasa.")}</strong>
            <span>{t("You can still browse products.", "Bado unaweza kutazama bidhaa.")}</span>
          </div>
        )}

        <div className="pd-media">
          {product.image_url && !imageFailed ? (
            <Image
              src={product.image_url}
              alt={product.name}
              fill
              sizes="(max-width: 700px) 100vw, 480px"
              className="pd-image"
              onError={() => setImageFailed(true)}
              priority
            />
          ) : (
            <Placeholder name={product.name} />
          )}
          {soldOut && <span className="pd-sold-out">{t("Sold out", "Imeisha")}</span>}
        </div>

        <div className="pd-content">
          {product.category && <span className="pd-category">{product.category}</span>}
          <h1>{product.name}</h1>
          <p className="pd-price">TZS {Number(product.price || 0).toLocaleString()}</p>

          <p className={`pd-stock${stock > 0 && stock <= 3 ? " is-low" : ""}`}>
            {soldOut
              ? t("This product is out of stock.", "Bidhaa hii imeisha.")
              : stock <= 3
              ? t(`Only ${stock} left`, `Zimesalia ${stock} tu`)
              : t(`${stock} in stock`, `Zipo ${stock} kwenye stoo`)}
          </p>

          <div className="pd-actions">
            {!soldOut && (
              <div className="pd-qty">
                <button
                  type="button"
                  onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                  aria-label={t("Decrease quantity", "Punguza idadi")}
                >
                  −
                </button>
                <span>{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((value) => Math.min(stock, value + 1))}
                  aria-label={t("Increase quantity", "Ongeza idadi")}
                >
                  +
                </button>
              </div>
            )}

            <button
              type="button"
              className="pd-add"
              onClick={addToCart}
              disabled={soldOut || !acceptsOrders}
            >
              {!acceptsOrders
                ? t("Orders unavailable", "Oda hazipokelewi")
                : soldOut
                  ? t("Out of stock", "Bidhaa imeisha")
                  : t("Add to cart", "Weka kwenye kikapu")}
            </button>
          </div>

          {notice && <p className="pd-notice" role="status">{notice}</p>}

          <div className="pd-shop">
            <p>{t("Sold by", "Inauzwa na")}</p>
            <strong>{shopName || shopSlug}</strong>
            {whatsapp && (
              <a
                href={`https://wa.me/${whatsapp}`}
                target="_blank"
                rel="noreferrer"
              >
                {t("Contact seller", "Wasiliana na muuzaji")}
              </a>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

const styles = `
.pd-page{min-height:100vh;background:#f8fafc;padding:14px;box-sizing:border-box;color:#0f172a;font-family:Arial,Helvetica,sans-serif}
.pd-card{width:100%;max-width:520px;margin:0 auto;background:#fff;border:1px solid #e2e8f0;border-radius:22px;overflow:hidden;box-shadow:0 10px 30px rgba(15,23,42,.05)}
.pd-topbar{display:flex;align-items:center;justify-content:space-between;padding:14px 16px}
.pd-back,.pd-share{font-size:14px;font-weight:700;color:#0f766e;text-decoration:none;background:transparent;border:0;cursor:pointer;font-family:inherit}
.pd-media{position:relative;width:100%;aspect-ratio:4/3;background:#f1f5f9;overflow:hidden}
.pd-image{object-fit:cover}
.pd-placeholder{display:grid;place-items:center;width:100%;height:100%;background:linear-gradient(135deg,#ccfbf1,#e0f2fe);color:#0f766e;font-size:72px;font-weight:800}
.pd-sold-out{position:absolute;left:14px;top:14px;padding:6px 12px;border-radius:999px;background:#0f172a;color:#fff;font-size:12px;font-weight:700}
.pd-content{padding:20px 18px 24px}
.pd-category{display:inline-block;padding:4px 10px;border-radius:999px;background:#f1f5f9;color:#475569;font-size:12px;font-weight:700}
.pd-content h1{margin:10px 0 4px;font-size:24px;line-height:1.25;overflow-wrap:anywhere}
.pd-price{margin:0;color:#0f766e;font-size:26px;font-weight:800}
.pd-stock{margin:8px 0 0;color:#64748b;font-size:13px}
.pd-stock.is-low{color:#b45309;font-weight:700}
.pd-actions{display:flex;gap:10px;margin-top:20px}
.pd-qty{display:flex;align-items:center;gap:8px;padding:4px;border:1px solid #e2e8f0;border-radius:12px}
.pd-qty button{width:36px;height:40px;border:0;border-radius:9px;background:#f1f5f9;color:#0f172a;font-size:20px;cursor:pointer}
.pd-qty span{min-width:24px;text-align:center;font-weight:700}
.pd-add{flex:1;padding:12px;border:0;border-radius:12px;background:#0f766e;color:#fff;font-size:15px;font-weight:800;cursor:pointer}
.pd-add:disabled{opacity:.5;cursor:not-allowed}
.pd-notice{margin:10px 0 0;color:#0f766e;font-size:13px}
        .pd-alert{display:grid;gap:4px;margin:14px 0 0;padding:12px 14px;border-radius:12px;background:#fef2f2;border:1px solid #fecaca;color:#991b1b;font-size:13px}
.pd-shop{margin-top:22px;padding-top:16px;border-top:1px solid #e2e8f0}
.pd-shop p{margin:0;color:#94a3b8;font-size:12px}
.pd-shop strong{display:block;margin-top:2px;font-size:15px}
.pd-shop a{display:inline-block;margin-top:8px;color:#0f766e;font-size:13px;font-weight:700}
`;
