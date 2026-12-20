import { NextResponse } from 'next/server'
import { adminDb, requireAdmin } from '../../../../../../lib/adminAuth'
import {
  errorResponse,
  getClientIp,
  isOrderId,
  rateLimit,
} from '../../../../../../lib/apiHelpers'

export const dynamic = 'force-dynamic'

function readString(value, max = 500) {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

export async function POST(request, context) {
  const admin = await requireAdmin(request)
  if (!admin) return NextResponse.json({ error: 'forbidden' }, { status: 403 })

  const limited = rateLimit(`admin-review:${admin.id || getClientIp(request)}`, 60, 60_000)
  if (!limited.ok) {
    return errorResponse('Too many reviews. Please wait.', 429, limited.retryAfter)
  }

  const { id } = await context.params
  if (!isOrderId(id)) return errorResponse('Invalid order.')

  let body
  try {
    body = await request.json()
  } catch {
    return errorResponse('Invalid request.')
  }

  const decision = readString(body?.decision, 20).toLowerCase()
  const note = readString(body?.note, 500)

  if (decision !== 'approve' && decision !== 'reject') {
    return errorResponse('Invalid decision.')
  }

  const { data: orderMeta } = await adminDb
    .from('orders')
    .select('shop_id')
    .eq('id', id)
    .maybeSingle()
  const { data, error } = await adminDb.rpc('review_order_payment', {
    p_order_id: id,
    p_decision: decision,
    p_reviewer: admin.email || admin.id || 'admin',
    p_note: note || null,
  })

  if (error) {
    return errorResponse(error.message || 'Review could not be saved.', 400)
  }

  if (orderMeta?.shop_id) {
    const { data: shop } = await adminDb.from('shops').select('name, slug').eq('id', orderMeta.shop_id).maybeSingle()
    const { error: auditError } = await adminDb.from('admin_audit').insert({
      admin_email: admin.email || admin.id || 'admin',
      action: 'review_order_payment',
      shop_id: orderMeta.shop_id,
      shop_name: shop?.name || shop?.slug || null,
      details: { order_id: id, decision, note: note || null },
    })
    if (auditError) console.error('audit failed', auditError.message)
  }

  return Response.json(data)
}


