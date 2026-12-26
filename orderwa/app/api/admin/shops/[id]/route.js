import { NextResponse } from 'next/server'
import { revalidateTag } from 'next/cache'
import { supabaseAdmin } from '../../../../../lib/supabaseAdmin'
import { requireAdmin } from '../../../../../lib/adminAuth'

const DAY = 86400000 // milliseconds in one day
const METHODS = ['lipa_namba', 'cash', 'other']

// Returns a date 30 days after the latest of: now, or any of the given dates.
// This way a shop never loses days it already has.
function extendedExpiry(...dates) {
  const times = dates.map((d) => (d ? new Date(d).getTime() : 0))
  const base = Math.max(Date.now(), ...times)
  return new Date(base + 30 * DAY).toISOString()
}

const SHOP_CHILD_TABLES = [
  'order_payment_proofs',
  'orders',
  'shop_payment_methods',
  'products',
  'shop_notes',
  'payments',
  'subscription_payments',
  'subscriptions',
  'store_events',
]

async function deleteShop(id, adminEmail) {
  const { data: shop, error: shopError } = await supabaseAdmin
    .from('shops')
    .select('id, name, slug, owner_id')
    .eq('id', id)
    .single()

  if (shopError || !shop) return { status: 404, body: { error: 'not_found' } }

  for (const table of SHOP_CHILD_TABLES) {
    const { error } = await supabaseAdmin.from(table).delete().eq('shop_id', id)
    if (error) console.error(`delete ${table} failed`, error.message)
  }

  const { data: deleted, error: deleteError } = await supabaseAdmin
    .from('shops')
    .delete()
    .eq('id', id)
    .select('id')

  if (deleteError) {
    console.error('delete shop failed', deleteError.message)
    return { status: 500, body: { error: 'db' } }
  }

  if (!deleted || deleted.length === 0) {
    return { status: 404, body: { error: 'not_found' } }
  }

  const { error: auditError } = await supabaseAdmin.from('admin_audit').insert({
    admin_email: adminEmail,
    action: 'delete_shop',
    shop_id: shop.id,
    shop_name: shop.name || shop.slug,
    details: { slug: shop.slug, owner_id: shop.owner_id },
  })
  if (auditError) console.error('audit failed', auditError.message)

  revalidateTag('storefront-shops', 'max')
  return { status: 200, body: { ok: true } }
}

export async function DELETE(request, { params }) {
  const admin = await requireAdmin(request)
  if (!admin) return NextResponse.json({ error: 'forbidden' }, { status: 403 })

  const { id } = await params
  const result = await deleteShop(id, admin.email)
  return NextResponse.json(result.body, { status: result.status })
}

export async function PATCH(request, { params }) {
  // Only admins may use this route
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

  // Read the current paid_until so extensions can start from it
  const { data: sub, error: subReadError } = await supabaseAdmin
    .from('subscriptions')
    .select('paid_until')
    .eq('shop_id', id)
    .maybeSingle()

  if (subReadError) return NextResponse.json({ error: 'db' }, { status: 500 })

  const adminEmail = admin.email
  const name = shop.name || shop.slug

  // Keeps a record of what each admin did
  async function audit(action, details = {}) {
    const { error } = await supabaseAdmin
      .from('admin_audit')
      .insert({ admin_email: adminEmail, action, shop_id: shop.id, shop_name: name, details })
    if (error) console.error('audit failed', error.message)
  }

  if (body.action === 'delete_shop') {
    const result = await deleteShop(id, adminEmail)
    return NextResponse.json(result.body, { status: result.status })
  }

  // Enable or disable a shop
  if (body.action === 'set_active') {
    if (typeof body.value !== 'boolean') return NextResponse.json({ error: 'bad_value' }, { status: 400 })
    const { error } = await supabaseAdmin.from('shops').update({ is_active: body.value }).eq('id', id)
    if (error) return NextResponse.json({ error: 'db' }, { status: 500 })
    revalidateTag('storefront-shops', 'max')
    await audit('set_active', { value: body.value })
    return NextResponse.json({ ok: true })
  }

  // Manually add 30 days
  if (body.action === 'extend_30') {
    const until = extendedExpiry(shop.expires_at, sub?.paid_until)

    // Keep shops.expires_at and subscriptions.paid_until the same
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

  // Record a payment taken by the admin and mark the shop as paid
  if (body.action === 'set_plan') {
    const amount = Math.round(Number(body.amount))
    if (!Number.isFinite(amount) || amount <= 0 || amount > 100000000) {
      return NextResponse.json({ error: 'bad_amount' }, { status: 400 })
    }
    const method = METHODS.includes(body.method) ? body.method : 'other'
    const reference = String(body.reference || '').trim().slice(0, 60) || null

    // 1) Save the payment first, as proof
    const { error: payError } = await supabaseAdmin
      .from('payments')
      .insert({ shop_id: shop.id, amount, method, reference, recorded_by: adminEmail })
    if (payError) return NextResponse.json({ error: 'db' }, { status: 500 })

    // 2) Then update the plan (plus 30 days if the admin chose to extend)
    const update = { plan: 'paid' }
    if (body.extend) update.expires_at = extendedExpiry(shop.expires_at, sub?.paid_until)
    const { error } = await supabaseAdmin.from('shops').update(update).eq('id', id)
    if (error) return NextResponse.json({ error: 'db' }, { status: 500 })

    if (update.expires_at) {
      const { error: subError } = await supabaseAdmin
        .from('subscriptions')
        .upsert({ shop_id: id, paid_until: update.expires_at }, { onConflict: 'shop_id' })
      if (subError) return NextResponse.json({ error: 'db' }, { status: 500 })
    }

    revalidateTag('storefront-shops', 'max')
    await audit('set_plan', { amount, method, reference, extended: !!body.extend })
    return NextResponse.json({ ok: true })
  }

  // Add a private note about the shop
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