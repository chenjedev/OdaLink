import { supabase } from '../../../../lib/supabase'
import {
  errorResponse,
  getClientIp,
  isOrderId,
  rateLimit,
} from '../../../../lib/apiHelpers'

export const dynamic = 'force-dynamic'

export async function GET(request) {
  const limited = rateLimit(`order-status:${getClientIp(request)}`, 30, 60_000)
  if (!limited.ok) {
    return errorResponse('Too many requests. Please wait.', 429, limited.retryAfter)
  }

  const { searchParams } = new URL(request.url)
  const id = (searchParams.get('id') || '').trim()
  const phone = (searchParams.get('phone') || '').trim()

  if (!isOrderId(id)) return errorResponse('Invalid order.')
  if (phone.replace(/\D/g, '').length < 9) return errorResponse('Enter the phone number used for this order.')

  const { data, error } = await supabase.rpc('get_order_status', {
    p_order_id: id,
    p_customer_phone: phone,
  })

  if (error) {
    return errorResponse(error.message || 'Could not load the order.', 400)
  }

  if (!data) return errorResponse('Order not found.', 404)

  return Response.json(data)
}
