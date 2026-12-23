import { NextResponse } from 'next/server'
import { revalidateTag } from 'next/cache'
import { adminDb, requireAdmin } from '../../../../lib/adminAuth'

export const dynamic = 'force-dynamic'

const SUBSCRIPTION_DAYS = 30

function addDays(base, days) {
  const d = new Date(base)
  d.setDate(d.getDate() + days)
  return d.toISOString()
}

// List the latest subscription payments for the admin page
export async function GET(request) {
  const admin = await requireAdmin(request)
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

  // Find the email of each shop owner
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

// Approve or reject one payment
export async function PUT(request) {
  const admin = await requireAdmin(request)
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

  const status = decision === 'approve' ? 'approved' : 'rejected'

  // Change the status only if it is still pending.
  // This stops a double click from adding 60 days.
  const { data: updated, error: updateError } = await adminDb
    .from('subscription_payments')
    .update({ status })
    .eq('id', id)
    .eq('status', 'pending')
    .select('id, shop_id, amount, transaction_id, status, created_at')
    .maybeSingle()

  if (updateError) return NextResponse.json({ error: updateError.message }, { status: 500 })
  if (!updated) {
    return NextResponse.json({ error: 'Payment not found or already reviewed' }, { status: 400 })
  }

  // If adding the days fails, set the payment back to pending so it can be retried
  async function fail(message) {
    await adminDb.from('subscription_payments').update({ status: 'pending' }).eq('id', id)
    return NextResponse.json({ error: message }, { status: 500 })
  }

  if (decision === 'approve') {
    const [subRes, shopRes] = await Promise.all([
      adminDb.from('subscriptions').select('paid_until').eq('shop_id', updated.shop_id).maybeSingle(),
      adminDb.from('shops').select('expires_at').eq('id', updated.shop_id).single(),
    ])
    if (subRes.error) return fail(subRes.error.message)
    if (shopRes.error) return fail(shopRes.error.message)

    // Start from the latest of: today, paid_until, expires_at
    const base = Math.max(
      Date.now(),
      new Date(subRes.data?.paid_until || 0).getTime(),
      new Date(shopRes.data.expires_at || 0).getTime()
    )
    const paidUntil = addDays(base, SUBSCRIPTION_DAYS)

    const { error: subError } = await adminDb
      .from('subscriptions')
      .upsert({ shop_id: updated.shop_id, paid_until: paidUntil }, { onConflict: 'shop_id' })
    if (subError) return fail(subError.message)

    const { error: shopError } = await adminDb
      .from('shops')
      .update({ plan: 'paid', expires_at: paidUntil })
      .eq('id', updated.shop_id)
    if (shopError) return fail(shopError.message)

    revalidateTag('storefront-shops', 'max')
  }

  const { data: sub } = await adminDb
    .from('subscriptions')
    .select('paid_until')
    .eq('shop_id', updated.shop_id)
    .maybeSingle()

  return NextResponse.json({ payment: updated, paid_until: sub?.paid_until ?? null })
}