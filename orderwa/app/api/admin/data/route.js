import { NextResponse } from 'next/server'
import { supabaseAdmin } from '../../../../lib/supabaseAdmin'
import { requireAdmin } from '../../../../lib/adminAuth'

export const dynamic = 'force-dynamic'

const DAY = 86400000
const EAT = 3 * 3600000 // Tanzania ni UTC+3

const dayKey = (ts) => new Date(ts + EAT).toISOString().slice(0, 10)

export async function GET(request) {
  const auth = await requireAdmin(request)
  if (auth.error) return NextResponse.json({ error: 'forbidden' }, { status: auth.error })

  const shopId = new URL(request.url).searchParams.get('shop_id')

  /* Maelezo ya duka moja (drawer) */
  if (shopId) {
    const [orders, products, notes, payments] = await Promise.all([
      supabaseAdmin.from('orders').select('*').eq('shop_id', shopId).order('created_at', { ascending: false }).limit(8),
      supabaseAdmin.from('products').select('id', { count: 'exact', head: true }).eq('shop_id', shopId),
      supabaseAdmin.from('shop_notes').select('*').eq('shop_id', shopId).order('created_at', { ascending: false }).limit(50),
      supabaseAdmin.from('payments').select('*').eq('shop_id', shopId).order('paid_at', { ascending: false }).limit(20),
    ])

    return NextResponse.json({
      orders: orders.data || [],
      productsCount: products.count ?? null,
      notes: notes.data || [],
      payments: payments.data || [],
    })
  }

  /* Muhtasari wa jumla */
  const [orders, shops, payments, audit] = await Promise.all([
    supabaseAdmin.from('orders').select('shop_id, created_at').order('created_at', { ascending: false }).limit(20000),
    supabaseAdmin.from('shops').select('created_at'),
    supabaseAdmin.from('payments').select('*').order('paid_at', { ascending: false }).limit(300),
    supabaseAdmin.from('admin_audit').select('*').order('created_at', { ascending: false }).limit(100),
  ])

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
  })
}
