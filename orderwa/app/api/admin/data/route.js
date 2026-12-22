import { NextResponse } from 'next/server'
import { supabaseAdmin } from '../../../../lib/supabaseAdmin'
import { requireAdmin } from '../../../../lib/adminAuth'

export const dynamic = 'force-dynamic'

const DAY = 86400000
const EAT = 3 * 3600000 // Tanzania ni UTC+3

const dayKey = (ts) => new Date(ts + EAT).toISOString().slice(0, 10)

export async function GET(request) {
  const admin = await requireAdmin(request)
  if (!admin) return NextResponse.json({ error: 'forbidden' }, { status: 403 })

  const shopId = new URL(request.url).searchParams.get('shop_id')

  /* Maelezo ya duka moja (drawer) */
  if (shopId) {
    const [products, notes, payments, subPayments, events] = await Promise.all([
      supabaseAdmin.from('products').select('id', { count: 'exact' }).eq('shop_id', shopId),
      supabaseAdmin.from('shop_notes').select('*').eq('shop_id', shopId).order('created_at', { ascending: false }).limit(50),
      supabaseAdmin.from('payments').select('*').eq('shop_id', shopId).order('paid_at', { ascending: false }).limit(20),
      supabaseAdmin.from('subscription_payments').select('id, amount, transaction_id, status, created_at').eq('shop_id', shopId).order('created_at', { ascending: false }).limit(20),
      supabaseAdmin.from('store_events').select('event_type').eq('shop_id', shopId).order('created_at', { ascending: false }).limit(5000),
    ])

    const funnel = {product_view: 0, add_to_cart: 0, checkout_start: 0, order_created: 0, payment_submitted: 0, payment_verified: 0}
    for (const event of events.data || []) {
      if (event.event_type in funnel) funnel[event.event_type] += 1
    }

    const subPaymentRows = (subPayments.data || []).map((p) => ({
      id: `sub-${p.id}`,
      paid_at: p.created_at,
      amount: p.amount,
      method: 'lipa_namba',
      reference: p.transaction_id ? `${p.transaction_id} (${p.status})` : p.status,
      recorded_by: 'subscription',
      source: 'subscription',
    }))

    return NextResponse.json({
      productsCount: products.count ?? products.data?.length ?? 0,
      notes: notes.data || [],
      payments: [...(payments.data || []), ...subPaymentRows].sort((a, b) => new Date(b.paid_at || b.created_at || 0).getTime() - new Date(a.paid_at || a.created_at || 0).getTime()),
      funnel,
    })
  }

  /* Muhtasari wa jumla */
  const [orders, shops, payments, audit, lowStock, events] = await Promise.all([
    supabaseAdmin.from('orders').select('shop_id, created_at').order('created_at', { ascending: false }).limit(20000),
    supabaseAdmin.from('shops').select('id, name, slug, created_at'),
    supabaseAdmin.from('payments').select('*').order('paid_at', { ascending: false }).limit(300),
    supabaseAdmin.from('admin_audit').select('*').order('created_at', { ascending: false }),
    supabaseAdmin.from('products').select('shop_id, name, stock').lte('stock', 3).gt('stock', 0).eq('is_active', true).order('stock', { ascending: true }).limit(200),
    supabaseAdmin.from('store_events').select('event_type').order('created_at', { ascending: false }).limit(20000),
  ])

  const shopNameById = new Map((shops.data || []).map((s) => [s.id, s.name || s.slug || 'Shop']))
  const lowStockByShop = {}
  for (const p of lowStock.data || []) {
    if (!lowStockByShop[p.shop_id]) lowStockByShop[p.shop_id] = {name: shopNameById.get(p.shop_id) || 'Shop', count: 0, items: []}
    lowStockByShop[p.shop_id].count += 1
    if (lowStockByShop[p.shop_id].items.length < 4) lowStockByShop[p.shop_id].items.push(`${p.name} (${p.stock})`)
  }

  const funnel = {product_view: 0, add_to_cart: 0, checkout_start: 0, order_created: 0, payment_submitted: 0, payment_verified: 0}
  for (const event of events.data || []) {
    if (event.event_type in funnel) funnel[event.event_type] += 1
  }

  const now = Date.now()

  // Oda kwa siku (siku 30)
  const perDay = {}
  const lastOrder = {}
  for (const o of orders.data || []) {
    const ts = new Date(o.created_at).getTime()
    if (!lastOrder[o.shop_id]) lastOrder[o.shop_id] = o.created_at // zimepangwa mpya kwanza
    if (now - ts <= 30 * DAY) perDay[dayKey(ts)] = (perDay[dayKey(ts)] || 0) + 1
  }
  const ordersByDay = Array.from({ length: 30 }, (_, i) => {
    const key = dayKey(now - (29 - i) * DAY)
    return { date: key, value: perDay[key] || 0 }
  })

  // Maduka mapya kwa wiki (wiki 8, kila moja siku 7)
  const weeks = Array.from({ length: 8 }, (_, i) => ({
    date: dayKey(now - (7 - i) * 7 * DAY),
    value: 0,
  }))
  for (const s of shops.data || []) {
    const age = Math.floor((now - new Date(s.created_at).getTime()) / (7 * DAY))
    if (age >= 0 && age < 8) weeks[7 - age].value += 1
  }

  return NextResponse.json({
    ordersByDay,
    shopsByWeek: weeks,
    lastOrder,
    payments: payments.data || [],
    audit: audit.data || [],
    lowStock: Object.entries(lowStockByShop).map(([shop_id, value]) => ({shop_id, ...value})),
    funnel,
  })
}



