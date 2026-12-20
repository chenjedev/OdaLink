import { supabaseAdmin } from '../../../../lib/supabaseAdmin'
import {
  errorResponse,
  getClientIp,
  isOrderId,
  rateLimit,
} from '../../../../lib/apiHelpers'

export const dynamic = 'force-dynamic'

function readString(value, max = 200) {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

export async function GET(request) {
  const url = new URL(request.url)
  const orderId = readString(url.searchParams.get('orderId'), 80)
  const phone = readString(url.searchParams.get('phone'), 40)

  if (!isOrderId(orderId) || phone.replace(/\D/g, '').length < 9) {
    return errorResponse('Invalid order or phone number.')
  }

  const { data, error } = await supabaseAdmin.rpc('get_order_status', {
    p_order_id: orderId,
    p_customer_phone: phone,
  })

  if (error) {
    return errorResponse(error.message || 'Could not load order status.', 400)
  }

  return Response.json(data)
}

export async function POST(request) {
  const limited = rateLimit(`checkout-proof:${getClientIp(request)}`, 10, 60_000)
  if (!limited.ok) {
    return errorResponse('Too many proof submissions. Please wait.', 429, limited.retryAfter)
  }

  let body
  try {
    body = await request.json()
  } catch {
    return errorResponse('Invalid request.')
  }

  const orderId = readString(body?.orderId, 80)
  const phone = readString(body?.phone, 40)
  const paymentMethod = readString(body?.paymentMethod, 60)
  const paymentReference = readString(body?.paymentReference, 120)
  const smsText = readString(body?.smsText, 2000)
  const fileName = readString(body?.fileName, 180)
  const mimeType = readString(body?.mimeType, 80)
  const contentBase64 = typeof body?.contentBase64 === 'string'
    ? body.contentBase64.trim()
    : ''

  if (!isOrderId(orderId)) return errorResponse('Invalid order.')
  if (phone.replace(/\D/g, '').length < 9) return errorResponse('Please enter a valid phone number.')
  if (!paymentMethod) return errorResponse('Choose a payment method.')

  const { data, error } = await supabaseAdmin.rpc('submit_order_payment', {
    p_order_id: orderId,
    p_customer_phone: phone,
    p_payment_method: paymentMethod,
    p_payment_reference: paymentReference || null,
    p_sms_text: smsText || null,
    p_file_name: fileName || null,
    p_mime_type: mimeType || null,
    p_content_base64: contentBase64 || null,
  })

  if (error) {
    if (error.code === 'PGRST202' || error.message?.includes('Could not find the function')) {
      return errorResponse('Payment database setup is missing. Please run the latest Supabase migration.', 503)
    }
    return errorResponse(error.message || 'Payment proof could not be saved.', 400)
  }

  return Response.json(data)
}
