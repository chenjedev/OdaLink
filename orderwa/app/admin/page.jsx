'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '../../lib/supabase'

const page = { maxWidth: 1100, margin: '0 auto', padding: '24px 16px' }
const cell = {
  padding: '10px 12px',
  borderBottom: '1px solid #e2e8f0',
  textAlign: 'left',
  fontSize: 14,
  whiteSpace: 'nowrap',
}
const btn = {
  padding: '6px 10px',
  border: '1px solid #cbd5e1',
  borderRadius: 8,
  background: '#fff',
  fontSize: 13,
  cursor: 'pointer',
  marginRight: 6,
}

function fmtDate(value) {
  if (!value) return '-'
  return new Date(value).toLocaleDateString('en-GB')
}

export default function AdminPage() {
  const router = useRouter()
  const [shops, setShops] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)

  const getToken = useCallback(async () => {
    const { data } = await supabase.auth.getSession()
    return data.session?.access_token || null
  }, [])

  const load = useCallback(async () => {
    const token = await getToken()

    if (!token) {
      router.replace('/') // haja-login
      return
    }

    try {
      const res = await fetch('/api/admin/shops', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      })

      // Server imekataa: si admin. Mrudishe kwenye dashboard ya kawaida.
            if (res.status === 401 || res.status === 403) {
        setError('DEBUG ' + (await res.text()))
        setLoading(false)
        return
      }

      if (!res.ok) {
        setError('Imeshindikana kupakia data. Jaribu tena.')
        setLoading(false)
        return
      }

      const json = await res.json()
      setShops(json.shops || [])
      setError('')
    } catch {
      setError('Kagua intaneti kisha ujaribu tena.')
    } finally {
      setLoading(false)
    }
  }, [getToken, router])

  useEffect(() => {
    load()
  }, [load])

  async function act(id, payload) {
    if (busyId) return
    setBusyId(id)

    try {
      const token = await getToken()
      const res = await fetch(`/api/admin/shops/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      })

      if (!res.ok) setError('Hatua imeshindikana. Jaribu tena.')
      else await load()
    } catch {
      setError('Kagua intaneti kisha ujaribu tena.')
    } finally {
      setBusyId(null)
    }
  }

  function toggleActive(shop) {
    const next = !shop.is_active
    const ok = window.confirm(
      next
        ? `Washa duka "${shop.name}"?`
        : `Zima duka "${shop.name}"? Wateja hawataweza kuagiza.`
    )
    if (ok) act(shop.id, { action: 'set_active', value: next })
  }

  if (loading) {
    return <main style={page}>Inapakia...</main>
  }

  const totalOrders = shops.reduce((sum, s) => sum + s.orders_count, 0)
  const now = Date.now()

  return (
    <main style={page}>
      <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>
        OdaLink Admin
      </h1>
      <p style={{ color: '#64748b', marginBottom: 20 }}>
        Maduka: {shops.length} | Oda zote: {totalOrders}
      </p>

      {error && (
        <p style={{ color: '#b91c1c', marginBottom: 12 }} role="alert">
          {error}
        </p>
      )}

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              {['Duka', 'Mmiliki', 'Oda', 'Plan', 'Expiry', 'Hali', 'Hatua'].map(
                (h) => (
                  <th key={h} style={{ ...cell, color: '#64748b', fontWeight: 600 }}>
                    {h}
                  </th>
                )
              )}
            </tr>
          </thead>

          <tbody>
            {shops.map((shop) => {
              const expired =
                shop.expires_at && new Date(shop.expires_at).getTime() < now

              let status = 'Hai'
              if (!shop.is_active) status = 'Imezimwa'
              else if (expired) status = 'Muda umeisha'

              return (
                <tr key={shop.id}>
                  <td style={cell}>
                    <strong>{shop.name}</strong>
                    <div style={{ color: '#64748b', fontSize: 12 }}>
                      /{shop.slug}
                    </div>
                  </td>
                  <td style={cell}>
                    {shop.owner_email || '-'}
                    <div style={{ color: '#64748b', fontSize: 12 }}>
                      {shop.phone || ''}
                    </div>
                  </td>
                  <td style={cell}>{shop.orders_count}</td>
                  <td style={cell}>{shop.plan}</td>
                  <td style={{ ...cell, color: expired ? '#b91c1c' : 'inherit' }}>
                    {fmtDate(shop.expires_at)}
                  </td>
                  <td style={cell}>{status}</td>
                  <td style={cell}>
                    <button
                      style={btn}
                      disabled={busyId === shop.id}
                      onClick={() => toggleActive(shop)}
                    >
                      {shop.is_active ? 'Zima' : 'Washa'}
                    </button>
                    <button
                      style={btn}
                      disabled={busyId === shop.id}
                      onClick={() => act(shop.id, { action: 'extend_30' })}
                    >
                      +30 siku
                    </button>
                    <button
                      style={btn}
                      disabled={busyId === shop.id || shop.plan === 'paid'}
                      onClick={() => act(shop.id, { action: 'set_plan', value: 'paid' })}
                    >
                      Weka paid
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {shops.length === 0 && (
        <p style={{ color: '#64748b', marginTop: 16 }}>Hakuna maduka bado.</p>
      )}
    </main>
  )
}
