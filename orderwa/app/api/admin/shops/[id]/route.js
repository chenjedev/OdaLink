import { NextResponse } from 'next/server'
import { revalidateTag } from 'next/cache'
import { supabaseAdmin } from '../../../../../lib/supabaseAdmin'
import { requireAdmin } from '../../../../../lib/adminAuth'

const DAY = 86400000
const METHODS = ['lipa_namba', 'cash', 'other']

function extendedExpiry(current) {
  const cur = current ? new Date(current).getTime() : 0
  const base = Number.isFinite(cur) ? Math.max(Date.now(), cur) : Date.now()
  return new Date(base + 30 * DAY).toISOString()
}

export async function PATCH(request, { params }) {
  const admin = await requireAdmin(request)
  if (!admin) return NextResponse.json({ error: 'forbidden' }, { status: 403 })

  const { id } = await params
  let body
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'bad_json' }, { status: 400 })
  }

  const { data: shop, error: shopError } = await supabaseAdmin
    .from('shops')
    .select('id, name, slug, is_active, expires_at, plan')
    .eq('id', id)
    .single()

  if (shopError || !shop) return NextResponse.json({ error: 'not_found' }, { status: 404 })

  const adminEmail = admin.email
  const name = shop.name || shop.slug

  async function audit(action, details = {}) {
    const { error } = await supabaseAdmin
      .from('admin_audit')
      .insert({ admin_email: adminEmail, action, shop_id: shop.id, shop_name: name, details })
    if (error) console.error('audit failed', error.message)
  }

  if (body.action === 'set_active') {
    if (typeof body.value !== 'boolean') return NextResponse.json({ error: 'bad_value' }, { status: 400 })
    const { error } = await supabaseAdmin.from('shops').update({ is_active: body.value }).eq('id', id)
    if (error) return NextResponse.json({ error: 'db' }, { status: 500 })
    revalidateTag('storefront-shops', 'max')
    await audit('set_active', { value: body.value })
    return NextResponse.json({ ok: true })
  }

  if (body.action === 'extend_30') {
    const until = extendedExpiry(shop.expires_at)
    const { error } = await supabaseAdmin.from('shops').update({ expires_at: until }).eq('id', id)
    if (error) return NextResponse.json({ error: 'db' }, { status: 500 })
    const { error: subError } = await supabaseAdmin
      .from('subscriptions')
      .upsert({ shop_id: id, paid_until: until }, { onConflict: 'shop_id' })
    if (subError) return NextResponse.json({ error: 'db' }, { status: 500 })
    revalidateTag('storefront-shops', 'max')
    await audit('extend_30', { until })
    return NextResponse.json({ ok: true })
  }

  if (body.action === 'set_plan') {
    const amount = Math.round(Number(body.amount))
    if (!Number.isFinite(amount) || amount <= 0 || amount > 100000000) {
      return NextResponse.json({ error: 'bad_amount' }, { status: 400 })
    }
    const method = METHODS.includes(body.method) ? body.method : 'other'
    const reference = String(body.reference || '').trim().slice(0, 60) || null

    // 1) kumbukumbu ya malipo kwanza (ushahidi)
    const { error: payError } = await supabaseAdmin
      .from('payments')
      .insert({ shop_id: shop.id, amount, method, reference, recorded_by: adminEmail })
    if (payError) return NextResponse.json({ error: 'db' }, { status: 500 })

    // 2) kisha plan (na siku 30 kama ulichagua)
    const update = { plan: 'paid' }
    if (body.extend) update.expires_at = extendedExpiry(shop.expires_at)
    const { error } = await supabaseAdmin.from('shops').update(update).eq('id', id)
    if (error) return NextResponse.json({ error: 'db' }, { status: 500 })

    if (body.extend && update.expires_at) {
      const { error: subError } = await supabaseAdmin
        .from('subscriptions')
        .upsert({ shop_id: id, paid_until: update.expires_at }, { onConflict: 'shop_id' })
      if (subError) return NextResponse.json({ error: 'db' }, { status: 500 })
    }

    revalidateTag('storefront-shops', 'max')
    await audit('set_plan', { amount, method, reference, extended: !!body.extend })
    return NextResponse.json({ ok: true })
  }

  if (body.action === 'add_note') {
    const text = String(body.body || '').trim().slice(0, 500)
    if (!text) return NextResponse.json({ error: 'empty' }, { status: 400 })
    const { error } = await supabaseAdmin
      .from('shop_notes')
      .insert({ shop_id: shop.id, body: text, author: adminEmail })
    if (error) return NextResponse.json({ error: 'db' }, { status: 500 })
    await audit('add_note', { length: text.length })
    return NextResponse.json({ ok: true })
  }

  return NextResponse.json({ error: 'unknown_action' }, { status: 400 })
}

