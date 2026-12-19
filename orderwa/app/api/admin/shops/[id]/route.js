import { NextResponse } from 'next/server'
import { adminDb, requireAdmin } from '../../../../../lib/adminAuth'

const DAY_MS = 24 * 60 * 60 * 1000

export async function PATCH(request, { params }) {
  const admin = await requireAdmin(request)
  if (!admin) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  }

  const { id } = await params

  let body
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'bad request' }, { status: 400 })
  }

  const { data: shop, error: findError } = await adminDb
    .from('shops')
    .select('id, expires_at')
    .eq('id', id)
    .maybeSingle()

  if (findError || !shop) {
    return NextResponse.json({ error: 'shop not found' }, { status: 404 })
  }

  let patch

  switch (body.action) {
    case 'set_active':
      patch = { is_active: body.value === true }
      break

    case 'extend_30': {
      // Ongeza siku 30 kuanzia leo, au kuanzia expiry ya sasa kama bado haijaisha
      const now = Date.now()
      const current = shop.expires_at ? new Date(shop.expires_at).getTime() : now
      const base = Math.max(now, current)
      patch = { expires_at: new Date(base + 30 * DAY_MS).toISOString() }
      break
    }

    case 'set_plan':
      patch = { plan: body.value === 'paid' ? 'paid' : 'trial' }
      break

    default:
      return NextResponse.json({ error: 'unknown action' }, { status: 400 })
  }

  const { error } = await adminDb.from('shops').update(patch).eq('id', id)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
