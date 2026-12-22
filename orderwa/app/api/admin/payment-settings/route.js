import { NextResponse } from 'next/server'
import { adminDb } from '../../../../lib/adminAuth'

export const dynamic = 'force-dynamic'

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

export async function GET(request) {
  const admin = await requirePlatformAdmin(request)
  if (!admin) return NextResponse.json({ error: 'forbidden' }, { status: 403 })

  const { data, error } = await adminDb
    .from('payment_settings')
    .select('id, lipa_number, account_name, price')
    .eq('id', 1)
    .maybeSingle()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ settings: data })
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

  const lipa_number = String(body?.lipa_number ?? '').trim()
  const account_name = String(body?.account_name ?? '').trim()
  const priceRaw = body?.price
  const price = Number(priceRaw)

  if (!lipa_number) return NextResponse.json({ error: 'Lipa number is required' }, { status: 400 })
  if (!account_name) return NextResponse.json({ error: 'Account name is required' }, { status: 400 })
  if (!Number.isFinite(price) || price < 0) {
    return NextResponse.json({ error: 'Price must be a valid number' }, { status: 400 })
  }

  const { data, error } = await adminDb
    .from('payment_settings')
    .update({ lipa_number, account_name, price })
    .eq('id', 1)
    .select('id, lipa_number, account_name, price')
    .maybeSingle()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ settings: data })
}