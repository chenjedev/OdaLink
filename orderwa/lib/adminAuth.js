// SERVER ONLY. Usiiimport kwenye faili lolote lenye 'use client'.
// Service role key ikifika kwenye browser, mtu yeyote anapata ufikiaji kamili wa database.
import { createClient } from '@supabase/supabase-js'

export const adminDb = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY, // hakuna NEXT_PUBLIC_ mbele yake kwa makusudi
  { auth: { persistSession: false, autoRefreshToken: false } }
)

// Inarudisha user kama token ni halali NA yupo kwenye jedwali la admins. Vinginevyo null.
export async function requireAdmin(request) {
  const header = request.headers.get('authorization') || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!token) return null

  // Supabase Auth inathibitisha token (sahihi, haijaisha muda)
  const { data, error } = await adminDb.auth.getUser(token)
  if (error || !data?.user) return null

  const { data: row } = await adminDb
    .from('admins')
    .select('user_id')
    .eq('user_id', data.user.id)
    .maybeSingle()

  return row ? data.user : null
}
