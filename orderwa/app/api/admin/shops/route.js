import { NextResponse } from 'next/server'
import { adminDb, requireAdmin } from '../../../../lib/adminAuth'

export const dynamic = 'force-dynamic'

export async function GET(request) {
    const admin = await requireAdmin(request)
  if (!admin) {
    const header = request.headers.get('authorization') || ''
    const token = header.startsWith('Bearer ') ? header.slice(7) : ''
    const { data: u, error: ue } = await adminDb.auth.getUser(token)
    const { data: row, error: re } = u?.user
      ? await adminDb
          .from('admins')
          .select('user_id')
          .eq('user_id', u.user.id)
          .maybeSingle()
      : {}

    return NextResponse.json(
      {
        error: 'forbidden',
        debug: {
          keyStart: (process.env.SUPABASE_SERVICE_ROLE_KEY || 'MISSING').slice(0, 7),
          hasToken: !!token,
          userError: ue?.message || null,
          userId: u?.user?.id || null,
          foundAdminRow: !!row,
          adminError: re?.message || null,
        },
      },
      { status: 403 }
    )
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
    shops: shops.map((s) => ({
      ...s,
      orders_count: counts[s.id] || 0,
      owner_email: emails[s.owner_id] || null,
    })),
  })
}
