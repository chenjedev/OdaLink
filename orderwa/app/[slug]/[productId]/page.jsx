import { notFound } from "next/navigation";
import { supabase } from "../../../lib/supabase";
import ProductDetail from "../../../app/components/ProductDetail";

export const revalidate = 60;

const SHOP_COLUMNS = "id, name, slug, phone, is_active, expires_at";
const PRODUCT_COLUMNS = "id, name, price, image_url, stock, category, is_active";

async function getShop(slug) {
  const { data, error } = await supabase
    .from("shops")
    .select(SHOP_COLUMNS)
    .eq("slug", slug)
    .maybeSingle();

  if (error) throw new Error(`Load shop failed: ${error.message}`);
  if (!data) return null;
  const acceptsOrders =
    data.is_active !== false &&
    (!data.expires_at || new Date(data.expires_at).getTime() > Date.now());
  return { ...data, accepts_orders: acceptsOrders };
}

async function getProduct(shopId, productId) {
  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_COLUMNS)
    .eq("shop_id", shopId)
    .eq("id", productId)
    .maybeSingle();

  if (error) return null;
  return data ?? null;
}

export async function generateMetadata({ params }) {
  const { slug, productId } = await params;
  const shop = await getShop(slug);
  if (!shop) return {title: "Product not found | OdaLink", robots: { index: false }};

  const product = await getProduct(shop.id, productId);
  if (!product) return {title: "Product not found | OdaLink"};

  const title = `${product.name} | ${shop.name}`;
  const description = `${product.name} - TZS ${Number(product.price || 0).toLocaleString()} at ${shop.name}. Order on OdaLink.`;

  return {
    title,
    description,
    ...(shop.is_active === false ? { robots: { index: false } } : {}),
    openGraph: {
      title,
      description,
      type: "website",
      images: product.image_url ? [product.image_url] : [],
    },
    twitter: {
      card: product.image_url ? "summary_large_image" : "summary",
      title,
      description,
      images: product.image_url ? [product.image_url] : [],
    },
  };
}

export default async function ProductPage({ params }) {
  const { slug, productId } = await params;
  const shop = await getShop(slug);

  if (!shop) notFound();

  const product = await getProduct(shop.id, productId);
  if (!product || product.is_active === false) notFound();

  return (
    <ProductDetail
      product={product}
      shopSlug={shop.slug}
      shopId={shop.id}
      shopName={shop.name}
      shopPhone={shop.phone}
      acceptsOrders={shop.accepts_orders}
    />
  );
}
