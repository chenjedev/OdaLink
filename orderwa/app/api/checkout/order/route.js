import { revalidateTag } from 'next/cache'
import { supabaseAdmin } from '../../../../lib/supabaseAdmin'
import {
  errorResponse,
  getClientIp,
  isUuid,
  rateLimit,
} from '../../../../lib/apiHelpers'

export const dynamic = 'force-dynamic'

function readString(value, max = 200) {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

function normalizeItems(value) {
  if (!Array.isArray(value) || value.length < 1 || value.length > 50) return null

  const items = []
  for (const raw of value) {
    const rawId = raw?.id ?? raw?.product_id
    const id = (typeof rawId === 'string' || (typeof rawId === 'number' && Number.isSafeInteger(rawId)))
      ? String(rawId).trim().slice(0, 100)
      : ''
    const quantity = Number(raw?.quantity)

    if (!id || !Number.isInteger(quantity) || quantity < 1 || quantity > 1000) {
      return null
    }

    items.push({ id, quantity })
  }

  return items
}

export async function POST(request) {
  const limited = rateLimit(`checkout-order:${getClientIp(request)}`, 12, 60_000)
  if (!limited.ok) {
    return errorResponse('Too many orders. Please wait before trying again.', 429, limited.retryAfter)
  }

  let body
  try {
    body = await request.json()
  } catch {
    return errorResponse('Invalid request.')
  }

  const shopId = readString(body?.shopId, 80)
  const name = readString(body?.name ?? body?.customerName, 120)
  const phone = readString(body?.phone ?? body?.customerPhone, 40)
  const idempotencyKey = readString(body?.idempotencyKey, 160)
  const paymentMethod = readString(body?.paymentMethod, 60)
  const paymentReference = readString(body?.paymentReference, 120)
  const paymentNote = readString(body?.paymentNote, 2000)
  const fulfillmentType = readString(body?.fulfillmentType, 20).toLowerCase() || 'pickup'
  const deliveryLocation = readString(body?.deliveryLocation, 200)
  const customerNote = readString(body?.customerNote, 500)
  const items = normalizeItems(body?.items ?? body?.cart)

  if (!isUuid(shopId)) return errorResponse('Invalid shop.')
  if (name.length < 2) return errorResponse('Please enter your name.')
  if (phone.replace(/\D/g, '').length < 9) return errorResponse('Please enter a valid phone number.')
  if (!items) return errorResponse('Your cart is invalid.')
  if (idempotencyKey.length < 8) return errorResponse('Invalid order reference.')
  if (!['pickup', 'delivery'].includes(fulfillmentType)) {
    return errorResponse('Please choose pickup or delivery.')
  }
  if (fulfillmentType === 'delivery' && deliveryLocation.length < 2) {
    return errorResponse('Please enter your delivery location.')
  }

  const { data, error } = await supabaseAdmin.rpc('place_order', {
    p_shop_id: shopId,
    p_customer_name: name,
    p_customer_phone: phone,
    p_items: items,
    p_idempotency_key: idempotencyKey,
    p_payment_method: paymentMethod || null,
    p_payment_reference: paymentReference || null,
    p_payment_note: paymentNote || null,
    p_fulfillment_type: fulfillmentType,
    p_delivery_location: fulfillmentType === 'delivery' ? deliveryLocation : null,
    p_customer_note: customerNote || null,
  })

  if (error) {
    const schemaCodes = new Set(['PGRST202', 'PGRST204', 'PGRST205', '42P01', '42703', '42883'])
    const schemaMessage = /does not exist|could not find (the )?(table|function|column)/i.test(error.message || '')
    if (schemaCodes.has(error.code) || schemaMessage) {
      console.error('Checkout database schema error:', error.code, error.message)
      return errorResponse('Checkout database setup is missing or out of date. Apply all storefront checkout migrations in Supabase.', 503)
    }
    console.error('place_order failed:', error.code, error.message)
    const message = error.message || 'Order could not be submitted.'
    const status = message.includes('not available') || message.includes('no longer')
      ? 409
      : message.includes('stock') || message.includes('quantity')
        ? 409
        : 400

    return errorResponse(message, status)
  }

  revalidateTag('storefront-products', 'max')

  return Response.json(data)
}



