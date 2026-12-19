'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Store,
  ShoppingBag,
  Activity,
  Clock3,
  Search,
  X,
  CheckCircle2,
  AlertCircle,
  Power,
  Plus,
  CreditCard,
  LoaderCircle,
  ShieldCheck,
  PackageOpen,
  CalendarDays,
} from 'lucide-react'
import { supabase } from '../../lib/supabase'

function fmtDate(value) {
  if (!value) return '-'

  return new Date(value).toLocaleDateString('sw-TZ', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function getExpiryInfo(value, now) {
  if (!value) {
    return { expired: false, days: null, label: 'Hakuna tarehe' }
  }

  const expiry = new Date(value).getTime()

  if (Number.isNaN(expiry)) {
    return { expired: false, days: null, label: 'Tarehe haijulikani' }
  }

  const diff = expiry - now

  if (diff < 0) {
    const days = Math.ceil(Math.abs(diff) / 86400000)

    return {
      expired: true,
      days,
      label: `Imeisha siku ${days} zilizopita`,
    }
  }

  const days = Math.ceil(diff / 86400000)

  return {
    expired: false,
    days,
    label: days === 0 ? 'Inaisha leo' : `Siku ${days} zimebaki`,
  }
}

function getStatus(shop, now) {
  const expiry = getExpiryInfo(shop.expires_at, now)

  if (!shop.is_active) {
    return {
      label: 'Imezimwa',
      className: 'bg-slate-100 text-slate-600 ring-slate-200',
      dot: 'bg-slate-400',
      type: 'disabled',
    }
  }

  if (expiry.expired) {
    return {
      label: 'Muda umeisha',
      className: 'bg-red-50 text-red-700 ring-red-200',
      dot: 'bg-red-500',
      type: 'expired',
    }
  }

  if (expiry.days !== null && expiry.days <= 7) {
    return {
      label: 'Inakaribia kuisha',
      className: 'bg-amber-50 text-amber-700 ring-amber-200',
      dot: 'bg-amber-500',
      type: 'expiring',
    }
  }

  return {
    label: 'Hai',
    className: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    dot: 'bg-emerald-500',
    type: 'active',
  }
}

function StatusBadge({ shop, now }) {
  const status = getStatus(shop, now)

  return (
    <span
      className={`inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${status.className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
      {status.label}
    </span>
  )
}

function Spinner() {
  return (
    <LoaderCircle
      size={15}
      className="animate-spin motion-reduce:animate-none"
      aria-hidden="true"
    />
  )
}

function Skeleton() {
  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-7xl space-y-8 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="space-y-3">
          <div className="h-10 w-56 animate-pulse rounded-xl bg-slate-200" />
          <div className="h-4 w-72 max-w-full animate-pulse rounded bg-slate-100" />
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>

        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="h-6 w-32 animate-pulse rounded-lg bg-slate-200" />
            <div className="h-12 w-full animate-pulse rounded-xl bg-slate-100 sm:max-w-sm" />
          </div>

          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((item) => (
              <div
                key={item}
                className="h-11 w-28 animate-pulse rounded-xl bg-slate-100"
              />
            ))}
          </div>

          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="h-20 animate-pulse rounded-xl bg-slate-50"
            />
          ))}
        </div>
      </div>
    </main>
  )
}

function SummaryCard({ title, value, description, icon: Icon, color }) {
  const colors = {
    emerald: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
    blue: 'bg-blue-50 text-blue-600 ring-blue-100',
    violet: 'bg-violet-50 text-violet-600 ring-violet-100',
    amber: 'bg-amber-50 text-amber-600 ring-amber-100',
  }

  return (
    <div className="group relative min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md sm:p-5 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-slate-50 transition-transform duration-300 group-hover:scale-125 motion-reduce:transition-none"
      />

      <div className="relative flex items-center justify-between gap-2">
        <p className="truncate text-xs font-semibold uppercase tracking-wide text-slate-500 sm:text-sm">
          {title}
        </p>

        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset sm:h-10 sm:w-10 ${colors[color]}`}
        >
          <Icon size={19} />
        </div>
      </div>

      <p className="relative mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
        {value}
      </p>

      <p className="relative mt-1 truncate text-[11px] text-slate-500 sm:text-xs">
        {description}
      </p>
    </div>
  )
}

function ActionButton({
  children,
  onClick,
  disabled,
  loading,
  variant = 'secondary',
  className = '',
}) {
  const variants = {
    secondary:
      'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50',
    danger:
      'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100',
    dangerSolid:
      'border border-red-600 bg-red-600 text-white hover:bg-red-700',
    primary:
      'border border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700',
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || loading}
      className={`inline-flex min-h-11 select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3.5 text-xs font-semibold shadow-sm transition-all hover:shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none ${variants[variant]} ${className}`}
    >
      {loading && <Spinner />}
      {children}
    </button>
  )
}

function EmptyState({ search, onClear }) {
  return (
    <div className="flex flex-col items-center justify-center px-5 py-16 text-center sm:py-20">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-100">
        <PackageOpen size={29} />
      </div>

      <h3 className="mt-5 text-lg font-semibold text-slate-900">
        {search ? 'Hakuna matokeo' : 'Hakuna maduka bado'}
      </h3>

      <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
        {search
          ? 'Hatukuweza kupata duka linalolingana na utafutaji wako. Jaribu taarifa nyingine.'
          : 'Maduka yatakayojiunga na OdaLink yataonekana hapa.'}
      </p>

      {search && (
        <button
          type="button"
          onClick={onClear}
          className="mt-5 min-h-11 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 motion-reduce:transition-none"
        >
          Ondoa vichujio
        </button>
      )}
    </div>
  )
}

export default function AdminPage() {
  const router = useRouter()

  const [shops, setShops] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)

  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState('all')
  const [confirmShop, setConfirmShop] = useState(null)
  const [toast, setToast] = useState(null)

  const closeButtonRef = useRef(null)

  const getToken = useCallback(async () => {
    const { data } = await supabase.auth.getSession()
    return data.session?.access_token || null
  }, [])

  const load = useCallback(async () => {
    const token = await getToken()

    if (!token) {
      router.replace('/')
      return
    }

    try {
      const res = await fetch('/api/admin/shops', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      })

      if (res.status === 401 || res.status === 403) {
        router.replace('/dashboard')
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

  // Error -> Toast
  useEffect(() => {
    if (!error) return

    setToast({ type: 'error', message: error })
    setError('')
  }, [error])

  // Toast auto-dismiss
  useEffect(() => {
    if (!toast) return

    const timer = setTimeout(() => setToast(null), 4000)

    return () => clearTimeout(timer)
  }, [toast])

  // Modal keyboard accessibility
  useEffect(() => {
    if (!confirmShop) return

    closeButtonRef.current?.focus()

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setConfirmShop(null)
      }

      if (event.key === 'Tab') {
        const buttons = document.querySelectorAll(
          '[data-confirm-modal] button:not(:disabled)'
        )

        if (!buttons.length) return

        const first = buttons[0]
        const last = buttons[buttons.length - 1]

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (
          !event.shiftKey &&
          document.activeElement === last
        ) {
          event.preventDefault()
          first.focus()
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [confirmShop])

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

      if (!res.ok) {
        setError('Hatua imeshindikana. Jaribu tena.')
      } else {
        await load()

        setToast({
          type: 'success',
          message: 'Mabadiliko yamehifadhiwa kikamilifu.',
        })
      }
    } catch {
      setError('Kagua intaneti kisha ujaribu tena.')
    } finally {
      setBusyId(null)
    }
  }

  function toggleActive(shop) {
    const next = !shop.is_active

    setConfirmShop({
      shop,
      next,
      title: next ? 'Washa duka?' : 'Zima duka?',
      description: next
        ? `Una uhakika unataka kuwasha duka "${shop.name}"?`
        : `Una uhakika unataka kuzima duka "${shop.name}"? Wateja hawataweza kuagiza.`,
    })
  }

  function confirmToggle() {
    if (!confirmShop) return

    const { shop, next } = confirmShop

    setConfirmShop(null)

    act(shop.id, {
      action: 'set_active',
      value: next,
    })
  }

  const now = Date.now()

  const totalOrders = shops.reduce(
    (sum, shop) => sum + (Number(shop.orders_count) || 0),
    0
  )

  const stats = useMemo(() => {
    const active = shops.filter(
      (shop) => getStatus(shop, now).type === 'active'
    ).length

    const expiring = shops.filter(
      (shop) => getStatus(shop, now).type === 'expiring'
    ).length

    return {
      total: shops.length,
      active,
      expiring,
    }
  }, [shops, now])

  const filteredShops = useMemo(() => {
    const query = search.trim().toLowerCase()

    return shops.filter((shop) => {
      const matchesSearch =
        !query ||
        [
          shop.name,
          shop.owner_email,
          shop.phone,
          shop.slug,
        ].some((value) =>
          String(value || '').toLowerCase().includes(query)
        )

      const status = getStatus(shop, now)

      const matchesFilter =
        activeFilter === 'all' ||
        (activeFilter === 'active' && status.type === 'active') ||
        (activeFilter === 'expiring' && status.type === 'expiring') ||
        (activeFilter === 'expired' && status.type === 'expired') ||
        (activeFilter === 'disabled' && status.type === 'disabled')

      return matchesSearch && matchesFilter
    })
  }, [shops, search, activeFilter, now])

  const filters = [
    { id: 'all', label: 'Zote', count: shops.length },
    {
      id: 'active',
      label: 'Hai',
      count: shops.filter(s => getStatus(s, now).type === 'active').length,
    },
    {
      id: 'expiring',
      label: 'Yanakaribia kuisha',
      count: stats.expiring,
    },
    {
      id: 'expired',
      label: 'Yameisha',
      count: shops.filter(s => getStatus(s, now).type === 'expired').length,
    },
    {
      id: 'disabled',
      label: 'Yamezimwa',
      count: shops.filter(s => getStatus(s, now).type === 'disabled').length,
    },
  ]

  const todayLabel = new Date(now).toLocaleDateString('sw-TZ', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  if (loading) {
    return <Skeleton />
  }

  return (
    <main className="min-h-screen overflow-x-hidden bg-slate-50 text-slate-900">
      <div className="mx-auto w-full max-w-7xl space-y-6 px-3 py-5 sm:space-y-8 sm:px-6 sm:py-8 lg:px-8">

        {/* HEADER */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm shadow-emerald-600/30">
                <ShieldCheck size={22} />
              </div>

              <span className="text-sm font-bold uppercase tracking-widest text-emerald-700">
                OdaLink
              </span>

              <span className="rounded-md bg-emerald-50 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-700 ring-1 ring-inset ring-emerald-100">
                Admin
              </span>
            </div>

            <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Usimamizi wa maduka
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Simamia maduka, oda na usajili wa wafanyabiashara.
            </p>
          </div>

          <div className="inline-flex min-h-11 items-center gap-2.5 self-start rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm sm:self-auto">
            <CalendarDays size={15} className="shrink-0 text-slate-400" />

            <span className="text-xs font-medium capitalize text-slate-600">
              {todayLabel}
            </span>

            <span className="mx-1 h-4 w-px bg-slate-200" aria-hidden="true" />

            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75 motion-reduce:animate-none" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>

            <span className="text-xs font-medium text-slate-600">
              Mfumo uko tayari
            </span>
          </div>
        </header>

        {/* SUMMARY */}
        <section
          aria-label="Muhtasari wa maduka"
          className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
        >
          <SummaryCard
            title="Maduka"
            value={stats.total}
            description="Maduka yote yaliyosajiliwa"
            icon={Store}
            color="emerald"
          />

          <SummaryCard
            title="Oda zote"
            value={totalOrders.toLocaleString('en-US')}
            description="Oda zilizopokelewa"
            icon={ShoppingBag}
            color="blue"
          />

          <SummaryCard
            title="Maduka hai"
            value={stats.active}
            description="Yanaweza kupokea oda"
            icon={Activity}
            color="violet"
          />

          <SummaryCard
            title="Yanakaribia kuisha"
            value={stats.expiring}
            description="Ndani ya siku 7"
            icon={Clock3}
            color="amber"
          />
        </section>

        {/* SHOPS */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          {/* SEARCH AND FILTERS */}
          <div className="border-b border-slate-100 p-4 sm:p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Maduka yote
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  {filteredShops.length} kati ya {shops.length} maduka
                </p>
              </div>

              <div className="relative w-full lg:max-w-sm">
                <Search
                  size={18}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="search"
                  aria-label="Tafuta duka kwa jina, barua pepe au simu"
                  placeholder="Tafuta duka, email au simu..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-100 motion-reduce:transition-none"
                />

                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Futa utafutaji"
                    className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-200 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 motion-reduce:transition-none"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
            </div>

            {/* FILTER TABS */}
            <div
              role="group"
              aria-label="Chuja maduka kwa hali"
              className="-mx-1 mt-5 flex gap-2 overflow-x-auto px-1 pb-1"
            >
              {filters.map((filter) => {
                const isActive = activeFilter === filter.id

                return (
                  <button
                    key={filter.id}
                    type="button"
                    onClick={() => setActiveFilter(filter.id)}
                    aria-pressed={isActive}
                    className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 motion-reduce:transition-none ${
                      isActive
                        ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/30'
                        : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {filter.label}

                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                        isActive
                          ? 'bg-emerald-500/80 text-white'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {filter.count}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* MOBILE CARDS */}
          <div className="divide-y divide-slate-100 md:hidden">
            {filteredShops.map((shop) => {
              const expiry = getExpiryInfo(shop.expires_at, now)
              const isBusy = busyId === shop.id

              return (
                <article
                  key={shop.id}
                  className="space-y-4 p-4 sm:p-5"
                >
                  <div className="flex min-w-0 items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-100">
                        <Store size={20} />
                      </div>

                      <div className="min-w-0">
                        <h3 className="truncate font-bold text-slate-900">
                          {shop.name}
                        </h3>

                        <p className="truncate text-xs text-slate-400">
                          /{shop.slug}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 pt-0.5">
                      <StatusBadge shop={shop} now={now} />
                    </div>
                  </div>

                  <dl className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 sm:p-4">
                    <div className="min-w-0">
                      <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                        Mmiliki
                      </dt>

                      <dd className="mt-1 break-all text-xs font-medium text-slate-700">
                        {shop.owner_email || '-'}
                      </dd>

                      <dd className="mt-1 text-xs text-slate-500">
                        {shop.phone || '-'}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                        Oda zote
                      </dt>

                      <dd className="mt-1 text-sm font-bold text-slate-900">
                        {shop.orders_count}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                        Mpango
                      </dt>

                      <dd className="mt-1 text-xs font-semibold text-slate-700">
                        {shop.plan}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                        Muda wa huduma
                      </dt>

                      <dd
                        className={`mt-1 text-xs font-semibold ${
                          expiry.expired
                            ? 'text-red-600'
                            : expiry.days !== null && expiry.days <= 7
                              ? 'text-amber-600'
                              : 'text-slate-700'
                        }`}
                      >
                        {fmtDate(shop.expires_at)}
                      </dd>

                      <dd className="mt-1 text-[11px] text-slate-500">
                        {expiry.label}
                      </dd>
                    </div>
                  </dl>

                  {/* MOBILE ACTIONS */}
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    <ActionButton
                      variant={shop.is_active ? 'danger' : 'primary'}
                      disabled={isBusy || !!busyId}
                      loading={isBusy}
                      onClick={() => toggleActive(shop)}
                    >
                      <Power size={14} />
                      {shop.is_active ? 'Zima duka' : 'Washa duka'}
                    </ActionButton>

                    <ActionButton
                      disabled={isBusy || !!busyId}
                      loading={isBusy}
                      onClick={() => act(shop.id, { action: 'extend_30' })}
                    >
                      <Plus size={14} />
                      +30 siku
                    </ActionButton>

                    <div className="col-span-2 sm:col-span-1">
                      <ActionButton
                        variant="primary"
                        className="w-full"
                        disabled={isBusy || !!busyId || shop.plan === 'paid'}
                        loading={isBusy}
                        onClick={() =>
                          act(shop.id, {
                            action: 'set_plan',
                            value: 'paid',
                          })
                        }
                      >
                        <CreditCard size={14} />
                        Weka paid
                      </ActionButton>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>

          {/* DESKTOP TABLE */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[1000px] text-left">
              <thead className="bg-slate-50/80">
                <tr className="border-b border-slate-100">
                  {[
                    'Duka',
                    'Mmiliki',
                    'Oda',
                    'Mpango',
                    'Muda wa huduma',
                    'Hali',
                    'Hatua',
                  ].map((heading) => (
                    <th
                      key={heading}
                      scope="col"
                      className="whitespace-nowrap px-4 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredShops.map((shop) => {
                  const expiry = getExpiryInfo(shop.expires_at, now)
                  const isBusy = busyId === shop.id

                  return (
                    <tr
                      key={shop.id}
                      className="transition-colors hover:bg-emerald-50/40 motion-reduce:transition-none"
                    >
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-100">
                            <Store size={17} />
                          </div>

                          <div className="min-w-0">
                            <p className="whitespace-nowrap text-sm font-semibold text-slate-900">
                              {shop.name}
                            </p>

                            <p className="mt-0.5 text-xs text-slate-400">
                              /{shop.slug}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="max-w-52 px-4 py-4">
                        <p className="truncate text-xs font-medium text-slate-700">
                          {shop.owner_email || '-'}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          {shop.phone || '-'}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        <span className="inline-flex rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                          {shop.orders_count}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-lg px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
                            shop.plan === 'paid'
                              ? 'bg-emerald-50 text-emerald-700 ring-emerald-100'
                              : 'bg-slate-50 text-slate-600 ring-slate-200'
                          }`}
                        >
                          {shop.plan}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <p
                          className={`whitespace-nowrap text-xs font-semibold ${
                            expiry.expired
                              ? 'text-red-600'
                              : expiry.days !== null && expiry.days <= 7
                                ? 'text-amber-600'
                                : 'text-slate-700'
                          }`}
                        >
                          {fmtDate(shop.expires_at)}
                        </p>

                        <p className="mt-1 whitespace-nowrap text-[11px] text-slate-400">
                          {expiry.label}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        <StatusBadge shop={shop} now={now} />
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex items-center gap-1.5">
                          <ActionButton
                            variant={shop.is_active ? 'danger' : 'primary'}
                            disabled={isBusy || !!busyId}
                            loading={isBusy}
                            onClick={() => toggleActive(shop)}
                          >
                            {shop.is_active ? 'Zima' : 'Washa'}
                          </ActionButton>

                          <ActionButton
                            disabled={isBusy || !!busyId}
                            loading={isBusy}
                            onClick={() =>
                              act(shop.id, { action: 'extend_30' })
                            }
                          >
                            +30 siku
                          </ActionButton>

                          <ActionButton
                            variant="primary"
                            disabled={isBusy || !!busyId || shop.plan === 'paid'}
                            loading={isBusy}
                            onClick={() =>
                              act(shop.id, {
                                action: 'set_plan',
                                value: 'paid',
                              })
                            }
                          >
                            Paid
                          </ActionButton>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* EMPTY STATE */}
          {filteredShops.length === 0 && (
            <EmptyState
              search={search || activeFilter !== 'all'}
              onClear={() => {
                setSearch('')
                setActiveFilter('all')
              }}
            />
          )}

          {/* TABLE FOOTER */}
          {filteredShops.length > 0 && (
            <div className="border-t border-slate-100 bg-slate-50/50 px-4 py-3 sm:px-5">
              <p className="text-xs text-slate-500">
                Inaonyesha maduka{' '}
                <span className="font-semibold text-slate-700">
                  {filteredShops.length}
                </span>{' '}
                kati ya{' '}
                <span className="font-semibold text-slate-700">
                  {shops.length}
                </span>
              </p>
            </div>
          )}
        </section>

        {/* FOOTER */}
        <footer className="flex flex-col items-center justify-between gap-2 pb-6 text-center text-xs text-slate-400 sm:flex-row sm:text-left">
          <p>OdaLink Admin Dashboard</p>
          <p>Usimamizi wa biashara kwa urahisi.</p>
        </footer>
      </div>

      {/* CONFIRMATION MODAL */}
      {confirmShop && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/40 p-3 backdrop-blur-sm sm:p-5"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setConfirmShop(null)
            }
          }}
        >
          <div
            data-confirm-modal
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby="confirm-description"
            className="my-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${
                  confirmShop.next
                    ? 'bg-emerald-50 text-emerald-600 ring-emerald-100'
                    : 'bg-red-50 text-red-600 ring-red-100'
                }`}
              >
                <Power size={23} />
              </div>

              <button
                type="button"
                onClick={() => setConfirmShop(null)}
                aria-label="Funga dirisha"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 motion-reduce:transition-none"
              >
                <X size={17} />
              </button>
            </div>

            <h2
              id="confirm-title"
              className="mt-5 text-xl font-bold text-slate-900"
            >
              {confirmShop.title}
            </h2>

            <p
              id="confirm-description"
              className="mt-2 text-sm leading-6 text-slate-500"
            >
              {confirmShop.description}
            </p>

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => setConfirmShop(null)}
                className="min-h-11 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 motion-reduce:transition-none"
              >
                Ghairi
              </button>

              <button
                type="button"
                onClick={confirmToggle}
                className={`min-h-11 rounded-xl px-5 text-sm font-semibold text-white shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 motion-reduce:transition-none ${
                  confirmShop.next
                    ? 'bg-emerald-600 shadow-emerald-600/30 hover:bg-emerald-700 focus-visible:ring-emerald-500'
                    : 'bg-red-600 shadow-red-600/30 hover:bg-red-700 focus-visible:ring-red-500'
                }`}
              >
                {confirmShop.next
                  ? 'Ndiyo, washa duka'
                  : 'Ndiyo, zima duka'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TOAST NOTIFICATIONS */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed bottom-4 left-3 right-3 z-[60] flex flex-col gap-2 sm:bottom-6 sm:left-auto sm:right-6 sm:w-auto"
      >
        {toast && (
          <div
            role={toast.type === 'error' ? 'alert' : 'status'}
            className={`pointer-events-auto flex w-full min-w-0 items-center gap-3 rounded-2xl border bg-white px-4 py-3 shadow-xl sm:min-w-80 sm:max-w-md ${
              toast.type === 'success'
                ? 'border-emerald-200'
                : 'border-red-200'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2
                className="shrink-0 text-emerald-600"
                size={21}
              />
            ) : (
              <AlertCircle
                className="shrink-0 text-red-600"
                size={21}
              />
            )}

            <p className="min-w-0 flex-1 break-words text-sm font-medium text-slate-700">
              {toast.message}
            </p>

            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Funga taarifa"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 motion-reduce:transition-none"
            >
              <X size={17} />
            </button>
          </div>
        )}
      </div>
    </main>
  )
}
