"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";

function ImagePlaceholder({ name }) {
  return (
    <div className="product-image-placeholder" aria-hidden="true">
      <span>{String(name || "?").trim().charAt(0).toUpperCase()}</span>
    </div>
  );
}

function ProductCard({ id, name, price, image, category, stock = 0, lang = "en", shopSlug }) {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = Boolean(image) && !imageFailed;
  const available = Number(stock) || 0;
  const lowStock = available > 0 && available <= 3;
  const t = (en, sw) => (lang === "sw" ? sw : en);

  const href = shopSlug ? `/${shopSlug}/${id}` : "#";

  return (
    <Link className="product-art" data-product-id={id} href={href}>
      <div className="product-image-wrap">
        {showImage ? (
          <Image
            src={image}
            alt={name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 900px) 33vw, 25vw"
            className="product-image"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <ImagePlaceholder name={name} />
        )}

        {lowStock && (
          <span className="stock-alert" role="status">
            {t(`Only ${available} left`, `Zimesalia ${available} tu`)}
          </span>
        )}

        {available <= 0 && (
          <span className="sold-out-badge">{t("Sold out", "Imeisha")}</span>
        )}
      </div>

      <div className="product-details">
        {category && <span className="product-category">{category}</span>}
        <p className="product-price">TZS {Number(price).toLocaleString()}</p>
        <p className="product-name">{name}</p>
      </div>
    </Link>
  );
}

export default ProductCard;
