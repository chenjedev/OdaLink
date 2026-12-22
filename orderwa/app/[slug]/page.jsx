import { unstable_cache } from 'next/cache'
import { notFound } from 'next/navigation'
import { supabase } from '../../lib/supabase'
import ProductList from '../components/ProductList'

export const revalidate = 60

const PRODUCT_COLUMNS = 'id, name, price, image_url, stock, category, is_active'

async function getShop(slug) {
  const { data, error } = await supabase
    .from('shops')
    .select('id, name, slug, phone, is_active, expires_at')
    .eq('slug', slug)
    .maybeSingle()

  if (error) {
    console.error('Load shop failed:', error.message, error.cause ?? error)
    throw new Error(`Load shop failed: ${error.message}`)
  }

  if (!data) return null
  const acceptsOrders =
    data.is_active !== false &&
    (!data.expires_at || new Date(data.expires_at).getTime() > Date.now())
  return { ...data, accepts_orders: acceptsOrders }
}

const getCachedShop = unstable_cache(getShop, ['storefront-shop'], {
  revalidate: 60,
  tags: ['storefront-shops'],
})

async function getProducts(shopId) {
  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_COLUMNS)
    .eq('shop_id', shopId)
    .eq('is_active', true)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Load products failed:', error.message, error.cause ?? error)
    return { products: [], productsError: error.message }
  }

  return { products: data ?? [], productsError: null }
}

const getCachedProducts = unstable_cache(getProducts, ['storefront-products'], {
  revalidate: 60,
  tags: ['storefront-products'],
})

export async function generateMetadata({ params }) {
  const { slug } = await params
  const shop = await getCachedShop(slug)

  if (!shop) {
    return { title: 'Shop not found | OdaLink', robots: { index: false } }
  }

  return {
    title: `${shop.name} | OdaLink store`,
    ...(shop.is_active === false ? { robots: { index: false } } : {}),
    description: `Shop products from ${shop.name} and send your order directly to the seller on WhatsApp.`,
    openGraph: {
      title: `${shop.name} | OdaLink store`,
      description: `Browse products from ${shop.name} and order by WhatsApp.`,
      type: 'website',
    },
  }
}

export default async function ShopStorePage({ params }) {
  const { slug } = await params
  const shop = await getCachedShop(slug)

  if (!shop) notFound()

  const [{ products, productsError }] = await Promise.all([
    getCachedProducts(shop.id),
  ])
  const acceptsOrders = shop.accepts_orders

  return (
    <ProductList
      products={products}
      productsError={productsError}
      shopSlug={shop.slug}
      shopId={shop.id}
      shopName={shop.name}
      shopPhone={shop.phone}
      acceptsOrders={acceptsOrders}
    />
  )
}
