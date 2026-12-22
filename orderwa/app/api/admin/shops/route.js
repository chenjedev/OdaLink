import { NextResponse } from 'next/server'
import { adminDb, requireAdmin } from '../../../../lib/adminAuth'

export const dynamic = 'force-dynamic'

export async function GET(request) {
  const admin = await requireAdmin(request)
  if (!admin) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  }

  const { data: shops, error } = await adminDb
    .from('shops')
    .select(
      'id, name, phone, slug, owner_id, plan, expires_at, is_active, created_at'
    )
    .order('created_at', { ascending: false })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const shopIds = (shops || []).map((s) => s.id)
  const [{ data: subs }, { data: subPayments }] = shopIds.length
    ? await Promise.all([
        adminDb.from('subscriptions').select('shop_id, paid_until').in('shop_id', shopIds),
        adminDb.from('subscription_payments').select('shop_id, status').in('shop_id', shopIds),
      ])
    : [{ data: [] }, { data: [] }]
  const subMap = new Map((subs || []).map((s) => [s.shop_id, s.paid_until]))
  const subCountMap = new Map()
  for (const row of subs || []) {
    if (row?.shop_id) subCountMap.set(row.shop_id, (subCountMap.get(row.shop_id) || 0) + 1)
  }
  for (const row of subPayments || []) {
    if (row?.shop_id) subCountMap.set(row.shop_id, (subCountMap.get(row.shop_id) || 0) + 1)
  }

  // Idadi ya oda kwa kila duka. Inatosha kwa wauzaji wa kwanza;
  // baadaye tubadilishe iwe SQL view/count.
  const { data: orders } = await adminDb.from('orders').select('shop_id')
  const counts = {}
  for (const o of orders || []) {
    counts[o.shop_id] = (counts[o.shop_id] || 0) + 1
  }

  // Email za wamiliki
  const emails = {}
  const { data: usersData } = await adminDb.auth.admin.listUsers({
    page: 1,
    perPage: 200,
  })
  for (const u of usersData?.users || []) {
    emails[u.id] = u.email
  }

  return NextResponse.json({
    shops: shops.map((s) => {
      const paidUntil = subMap.get(s.id) || null
      const nowTs = Date.now()
      const hasSubRecord = (subCountMap.get(s.id) || 0) > 0
      const paidActive = paidUntil ? new Date(paidUntil).getTime() > nowTs : false
      const subscriptionState = paidActive ? 'active' : hasSubRecord ? 'expired' : 'trial'
      return {
        ...s,
        plan: paidActive ? 'paid' : 'trial',
        subscription_state: subscriptionState,
        paid_until: paidUntil,
        expires_at: paidUntil || s.expires_at,
        orders_count: counts[s.id] || 0,
        owner_email: emails[s.owner_id] || null,
      }
    }),
  })
}
