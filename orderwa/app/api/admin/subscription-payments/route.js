import { NextResponse } from 'next/server'
import { adminDb } from '../../../../lib/adminAuth'

export const dynamic = 'force-dynamic'

const SUBSCRIPTION_DAYS = 30

async function requirePlatformAdmin(request) {
  const header = request.headers.get('authorization') || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!token) return null

  const { data, error } = await adminDb.auth.getUser(token)
  if (error || !data?.user) return null

  const { data: row, error: rowError } = await adminDb
    .from('platform_admins')
    .select('user_id')
    .eq('user_id', data.user.id)
    .maybeSingle()

  if (rowError || !row) return null
  return data.user
}

function addDays(base, days) {
  const d = new Date(base)
  d.setDate(d.getDate() + days)
  return d.toISOString()
}

export async function GET(request) {
  const admin = await requirePlatformAdmin(request)
  if (!admin) return NextResponse.json({ error: 'forbidden' }, { status: 403 })

  const { data, error } = await adminDb
    .from('subscription_payments')
    .select('id, shop_id, amount, transaction_id, status, created_at')
    .order('created_at', { ascending: false })
    .limit(300)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const shopIds = Array.from(new Set((data || []).map((p) => p.shop_id)))
  let shops = []
  let subs = []

  if (shopIds.length > 0) {
    const [shopsRes, subsRes] = await Promise.all([
      adminDb.from('shops').select('id, name, slug, owner_id').in('id', shopIds),
      adminDb.from('subscriptions').select('shop_id, paid_until').in('shop_id', shopIds),
    ])
    if (!shopsRes.error) shops = shopsRes.data || []
    if (!subsRes.error) subs = subsRes.data || []
  }

  const emails = {}
  const ownerIds = Array.from(new Set(shops.map((s) => s.owner_id).filter(Boolean)))
  if (ownerIds.length > 0) {
    const { data: usersData } = await adminDb.auth.admin.listUsers({ page: 1, perPage: 500 })
    for (const u of usersData?.users || []) {
      if (ownerIds.includes(u.id)) emails[u.id] = u.email
    }
  }

  const shopMap = new Map(shops.map((s) => [s.id, s]))
  const subMap = new Map(subs.map((s) => [s.shop_id, s]))

  const payments = (data || []).map((p) => {
    const shop = shopMap.get(p.shop_id)
    return {
      ...p,
      shop_name: shop?.name || shop?.slug || 'Shop',
      owner_email: shop?.owner_id ? emails[shop.owner_id] || null : null,
      paid_until: subMap.get(p.shop_id)?.paid_until ?? null,
    }
  })

  return NextResponse.json({ payments })
}

export async function PUT(request) {
  const admin = await requirePlatformAdmin(request)
  if (!admin) return NextResponse.json({ error: 'forbidden' }, { status: 403 })

  let body
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const id = String(body?.id ?? '')
  const decision = String(body?.decision ?? '').toLowerCase()
  if (!id) return NextResponse.json({ error: 'Payment id is required' }, { status: 400 })
  if (!['approve', 'reject'].includes(decision)) {
    return NextResponse.json({ error: 'Invalid decision' }, { status: 400 })
  }

  const { data: payment, error: loadError } = await adminDb
    .from('subscription_payments')
    .select('id, shop_id, amount, transaction_id, status')
    .eq('id', id)
    .maybeSingle()

  if (loadError) return NextResponse.json({ error: loadError.message }, { status: 500 })
  if (!payment) return NextResponse.json({ error: 'Payment not found' }, { status: 404 })
  if (payment.status === 'approved' || payment.status === 'rejected') {
    return NextResponse.json({ error: 'This payment was already reviewed' }, { status: 400 })
  }

  const status = decision === 'approve' ? 'approved' : 'rejected'
  const { data: updated, error: updateError } = await adminDb
    .from('subscription_payments')
    .update({ status })
    .eq('id', id)
    .select('id, shop_id, amount, transaction_id, status, created_at')
    .maybeSingle()

  if (updateError) return NextResponse.json({ error: updateError.message }, { status: 500 })

  if (decision === 'approve') {
    const { data: existing } = await adminDb
      .from('subscriptions')
      .select('shop_id, paid_until')
      .eq('shop_id', payment.shop_id)
      .maybeSingle()

    const base = existing?.paid_until && new Date(existing.paid_until).getTime() > Date.now()
      ? existing.paid_until
      : new Date().toISOString()
    const paidUntil = addDays(base, SUBSCRIPTION_DAYS)

    const { error: subError } = await adminDb
      .from('subscriptions')
      .upsert({ shop_id: payment.shop_id, paid_until: paidUntil }, { onConflict: 'shop_id' })

    if (subError) return NextResponse.json({ error: subError.message }, { status: 500 })
  }

  const { data: sub } = await adminDb
    .from('subscriptions')
    .select('paid_until')
    .eq('shop_id', payment.shop_id)
    .maybeSingle()

  return NextResponse.json({ payment: updated, paid_until: sub?.paid_until ?? null })
}