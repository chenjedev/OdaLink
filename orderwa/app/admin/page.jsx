'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  LayoutDashboard, Store, Bell, MessageSquare, Megaphone, Link2, Settings, Menu, X, Search,
  CheckCircle2, AlertCircle, Power, Plus, CreditCard, LoaderCircle, ShieldCheck, ShoppingBag,
  Activity, Clock3, LogOut, Copy, Send, ExternalLink, UserPlus, CalendarX2, PackageOpen, Sun, Moon,
  Wallet, History, Download, Database, Eye, RefreshCw, TrendingDown, StickyNote, Target,
} from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { I18N, DEFAULT_TEMPLATES } from './i18n'

const DAY = 86400000
const TEMPLATE_KEY = 'odalink_admin_templates'
const LANG_KEY = 'odalink_admin_lang'
const THEME_KEY = 'odalink_admin_theme'
const GOAL_KEY = 'odalink_admin_goal'
const BACKUP_KEY = 'odalink_admin_backup'
const GOAL_DEFAULT = 100000
const AVATARS = ['🛍️', '👗', '👟', '🧵', '🏪', '👜', '🧢', '💄', '🧣', '👚']
const EMPTY_EXTRA = { payments: [], audit: [], ordersByDay: [], shopsByWeek: [], lastOrder: {} }
const TEMPLATE_IDS = ['expiring', 'expired', 'welcome']

const NAV = [
  { id: 'overview', icon: LayoutDashboard },
  { id: 'shops', icon: Store },
  { id: 'payments', icon: Wallet },
  { id: 'notifications', icon: Bell },
  { id: 'reminders', icon: MessageSquare },
  { id: 'broadcast', icon: Megaphone },
  { id: 'activity', icon: History },
  { id: 'links', icon: Link2 },
  { id: 'settings', icon: Settings },
]

const LINKS = [
  { name: 'odalink.store', desc: 'l_site', url: 'https://odalink.store' },
  { name: 'Supabase', desc: 'l_supabase', url: 'https://supabase.com/dashboard' },
  { name: 'Vercel', desc: 'l_vercel', url: 'https://vercel.com/dashboard' },
  { name: 'GitHub', desc: 'l_github', url: 'https://github.com/chenjedev/OdaLink' },
  { name: 'Resend', desc: 'l_resend', url: 'https://resend.com/emails' },
  { name: 'Spaceship', desc: 'l_spaceship', url: 'https://www.spaceship.com' },
  { name: 'Pesapal', desc: 'l_pesapal', url: 'https://www.pesapal.com' },
]

/* ------------------------------------------------------------------ */
/* CSS: dark mode (kubadilisha rangi za Tailwind) + animations          */
/* ------------------------------------------------------------------ */
const CSS = `
.odl-dark{color-scheme:dark;
--color-white:#111827;--color-slate-50:#0b1220;--color-slate-100:#1b2638;--color-slate-200:#273449;
--color-slate-300:#3a4a63;--color-slate-400:#7c8aa0;--color-slate-500:#94a3b8;--color-slate-600:#b6c2d4;
--color-slate-700:#cbd5e1;--color-slate-800:#e2e8f0;--color-slate-900:#f1f5f9;
--color-emerald-50:#0d2b22;--color-emerald-100:#123d2f;--color-emerald-200:#1c5a43;
--color-red-50:#3b1418;--color-red-100:#4c1a1f;--color-red-200:#7f1d1d;
--color-amber-50:#33260a;--color-amber-100:#4a350c;--color-amber-200:#78490f;
--color-blue-50:#0e2440;--color-violet-50:#241b47}
.odl-dark .text-white{color:#fff}
.odl-dark .text-emerald-700,.odl-dark .text-emerald-600{color:#6ee7b7}
.odl-dark .text-red-700,.odl-dark .text-red-600{color:#fca5a5}
.odl-dark .text-amber-700,.odl-dark .text-amber-600,.odl-dark .text-amber-800{color:#fcd34d}
.odl-dark .text-blue-600{color:#93c5fd}.odl-dark .text-violet-600{color:#c4b5fd}
@keyframes odl-in{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@keyframes odl-pop{from{opacity:0;transform:scale(.9) rotate(-8deg)}to{opacity:1;transform:none}}
@keyframes odl-slide{from{opacity:0;transform:translateX(48px)}to{opacity:1;transform:none}}
@keyframes odl-ring{0%,60%,100%{transform:rotate(0)}10%{transform:rotate(16deg)}20%{transform:rotate(-14deg)}30%{transform:rotate(10deg)}40%{transform:rotate(-8deg)}50%{transform:rotate(4deg)}}
@keyframes odl-bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
@keyframes odl-wave{0%,60%,100%{transform:rotate(0)}10%,30%{transform:rotate(16deg)}20%,40%{transform:rotate(-8deg)}50%{transform:rotate(10deg)}}
@keyframes odl-float{0%,100%{transform:translate(0,0)}50%{transform:translate(14px,-16px)}}
@keyframes odl-fall{from{transform:translateY(-8vh) rotate(0);opacity:1}to{transform:translateY(108vh) rotate(720deg);opacity:.9}}
@keyframes odl-glow{0%,100%{box-shadow:0 0 0 0 rgb(16 185 129 / .5)}50%{box-shadow:0 0 0 7px rgb(16 185 129 / 0)}}
@media (prefers-reduced-motion:no-preference){
.odl-view{animation:odl-in .35s ease both}
.odl-item{animation:odl-in .45s ease both}
.odl-pop{animation:odl-pop .25s ease-out both}
.odl-slide{animation:odl-slide .3s ease-out both}
.odl-ring{animation:odl-ring 2.6s ease-in-out infinite;transform-origin:top center}
.odl-bounce{animation:odl-bounce 1.8s ease-in-out infinite}
.odl-wave{display:inline-block;animation:odl-wave 2.4s ease-in-out infinite;transform-origin:70% 70%}
.odl-blob{animation:odl-float 7s ease-in-out infinite}
.odl-glow{animation:odl-glow 2s ease-out infinite}
.odl-confetti{position:fixed;top:0;animation:odl-fall var(--d) linear var(--delay) forwards}
.odl-lift{transition:transform .2s ease,box-shadow .2s ease}
.odl-lift:hover{transform:translateY(-3px)}
.odl-tap{transition:transform .12s ease,background-color .15s ease}
.odl-tap:active{transform:scale(.95)}
.odl-avatar{transition:transform .25s ease}
.odl-row:hover .odl-avatar{transform:rotate(-10deg) scale(1.15)}
.odl-bar{transition:height .5s cubic-bezier(.2,.8,.2,1)}
}
`

/* ------------------------------------------------------------------ */
/* Helpers                                                              */
/* ------------------------------------------------------------------ */
function makeT(lang) {
  const dict = I18N[lang] || I18N.sw
  return (key, vars) => {
    let text = dict[key] ?? I18N.sw[key] ?? key
    if (vars && typeof text === 'string') {
      for (const [k, v] of Object.entries(vars)) text = text.replaceAll(`{${k}}`, String(v))
    }
    return text
  }
}

const locale = (lang) => (lang === 'sw' ? 'sw-TZ' : 'en-GB')

function fmtDate(value, lang) {
  if (!value) return '-'
  return new Date(value).toLocaleDateString(locale(lang), { day: 'numeric', month: 'short', year: 'numeric' })
}

function fmtShort(value, lang) {
  if (!value) return '-'
  return new Date(value).toLocaleDateString(locale(lang), { day: 'numeric', month: 'short' })
}

function fmtDateTime(value, lang) {
  if (!value) return '-'
  return new Date(value).toLocaleString(locale(lang), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

const fmtMoney = (n) => `${Math.round(Number(n) || 0).toLocaleString('en-US')} TSh`

function getExpiryInfo(value, now, t) {
  if (!value) return { expired: false, days: null, label: t('exp_none') }
  const expiry = new Date(value).getTime()
  if (Number.isNaN(expiry)) return { expired: false, days: null, label: t('exp_bad') }
  const diff = expiry - now
  if (diff < 0) {
    const days = Math.ceil(Math.abs(diff) / DAY)
    return { expired: true, days, label: t('exp_ago', { n: days }) }
  }
  const days = Math.ceil(diff / DAY)
  return { expired: false, days, label: days === 0 ? t('exp_today') : t('exp_left', { n: days }) }
}

function getStatus(shop, expiry, t) {
  let type = 'active'
  let className = 'bg-emerald-50 text-emerald-700 ring-emerald-200'
  let dot = 'bg-emerald-500'
  if (!shop.is_active) {
    type = 'disabled'
    className = 'bg-slate-100 text-slate-600 ring-slate-200'
    dot = 'bg-slate-400'
  } else if (expiry.expired) {
    type = 'expired'
    className = 'bg-red-50 text-red-700 ring-red-200'
    dot = 'bg-red-500'
  } else if (expiry.days !== null && expiry.days <= 7) {
    type = 'expiring'
    className = 'bg-amber-50 text-amber-700 ring-amber-200'
    dot = 'bg-amber-500'
  }
  return { type, label: t(`st_${type}`), className, dot }
}

// Afya ya duka kulingana na oda ya mwisho
function getHealth(lastDays) {
  if (lastDays === null) return 'ghost'
  if (lastDays <= 3) return 'hot'
  if (lastDays <= 10) return 'ok'
  return 'sleepy'
}

const shopName = (shop) => shop.name || `/${shop.slug}`

function avatarFor(id) {
  let sum = 0
  for (const ch of String(id)) sum += ch.charCodeAt(0)
  return AVATARS[sum % AVATARS.length]
}

// Namba za Tanzania -> format ya wa.me (255XXXXXXXXX). Inarudisha null kama si sahihi.
function toWaNumber(phone) {
  let digits = String(phone || '').replace(/\D/g, '')
  if (digits.startsWith('00')) digits = digits.slice(2)
  if (digits.startsWith('0')) digits = `255${digits.slice(1)}`
  else if (digits.length === 9) digits = `255${digits}`
  return digits.length >= 11 && digits.length <= 15 ? digits : null
}

function waLink(phone, text) {
  const number = toWaNumber(phone)
  return number ? `https://wa.me/${number}?text=${encodeURIComponent(text)}` : null
}

function fillTemplate(text, shop) {
  return text
    .replaceAll('{jina}', shop.name || 'mfanyabiashara')
    .replaceAll('{tarehe}', shop.dateText)
    .replaceAll('{siku}', shop.expiry.label.toLowerCase())
}

// CSV inayofunguka vizuri kwenye Excel (BOM) na inayolinda dhidi ya formula injection.
function downloadCsv(filename, rows) {
  const esc = (v) => {
    let s = String(v ?? '')
    if (/^[=+\-@]/.test(s)) s = `'${s}`
    return `"${s.replaceAll('"', '""')}"`
  }
  const csv = '\uFEFF' + rows.map((r) => r.map(esc).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

function buildNotifications(shops, now, t, lang) {
  const list = []

  for (const shop of shops) {
    const name = shopName(shop)

    if (shop.status.type === 'expired') {
      list.push({ id: `exp-${shop.id}`, severity: 'red', icon: CalendarX2, title: t('n_expired', { name }), text: shop.expiry.label, shop, due: true })
    } else if (shop.status.type === 'expiring') {
      list.push({ id: `soon-${shop.id}`, severity: 'amber', icon: Clock3, title: t('n_soon', { name }), text: shop.expiry.label, shop, due: true })
    }

    const created = shop.created_at ? new Date(shop.created_at).getTime() : 0
    if (created && now - created <= 7 * DAY) {
      list.push({ id: `new-${shop.id}`, severity: 'blue', icon: UserPlus, title: t('n_new', { name }), text: t('n_new_x', { date: fmtDate(shop.created_at, lang) }), shop, due: false })
    } else if (created && shop.is_active && shop.orders_count === 0 && now - created > 7 * DAY) {
      list.push({ id: `idle-${shop.id}`, severity: 'slate', icon: PackageOpen, title: t('n_idle', { name }), text: t('n_idle_x'), shop, due: false })
    }

    // Anaelekea kuondoka: alikuwa anaagiza, sasa kimya zaidi ya siku 10
    if (shop.is_active && shop.status.type !== 'expired' && shop.orders_count > 0 && shop.lastDays !== null && shop.lastDays > 10) {
      list.push({ id: `churn-${shop.id}`, severity: 'violet', icon: TrendingDown, title: t('n_churn', { name, n: shop.lastDays }), text: t('n_churn_x'), shop, due: false })
    }
  }

  const order = { red: 0, amber: 1, violet: 2, blue: 3, slate: 4 }
  return list.sort((a, b) => order[a.severity] - order[b.severity])
}

const SEVERITY = {
  red: 'bg-red-50 text-red-600',
  amber: 'bg-amber-50 text-amber-600',
  violet: 'bg-violet-50 text-violet-600',
  blue: 'bg-blue-50 text-blue-600',
  slate: 'bg-slate-100 text-slate-500',
}

const HEALTH = {
  hot: 'bg-emerald-50 text-emerald-700',
  ok: 'bg-blue-50 text-blue-600',
  sleepy: 'bg-amber-50 text-amber-700',
  ghost: 'bg-slate-100 text-slate-600',
}

/* ------------------------------------------------------------------ */
/* Vipengele vidogo                                                     */
/* ------------------------------------------------------------------ */
function Spinner() {
  return <LoaderCircle size={15} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
}

function StatusBadge({ status }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${status.className}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${status.dot} ${status.type === 'active' ? 'odl-glow' : ''}`} />
      {status.label}
    </span>
  )
}

function HealthBadge({ health, t }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${HEALTH[health]}`}>
      {t(`h_${health}`)}
    </span>
  )
}

function CountUp({ value }) {
  const [shown, setShown] = useState(0)
  const fromRef = useRef(0)

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const from = fromRef.current

    if (reduce || from === value) {
      fromRef.current = value
      setShown(value)
      return
    }

    let raf
    let start
    const step = (ts) => {
      if (start === undefined) start = ts
      const p = Math.min((ts - start) / 700, 1)
      const eased = 1 - Math.pow(1 - p, 3)
      setShown(Math.round(from + (value - from) * eased))
      if (p < 1) raf = requestAnimationFrame(step)
      else fromRef.current = value
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [value])

  return <>{shown.toLocaleString('en-US')}</>
}

function SummaryCard({ title, value, description, icon: Icon, gradient, delay }) {
  return (
    <div className="odl-item odl-lift rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md" style={{ animationDelay: `${delay}ms` }}>
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className="flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-sm" style={{ background: gradient }}>
          <Icon size={19} />
        </div>
      </div>
      <p className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
        <CountUp value={value} />
      </p>
      <p className="mt-1 text-xs text-slate-500">{description}</p>
    </div>
  )
}

// Grafu ya nguzo bila library: bonyeza au pitisha kipanya uone thamani ya siku/wiki.
function MiniBars({ data, labelFor, unit, activeClass, loadingText }) {
  const [hover, setHover] = useState(null)

  if (!data || data.length === 0) {
    return <div className="flex h-40 items-center justify-center text-xs text-slate-400">{loadingText}</div>
  }

  const max = Math.max(1, ...data.map((d) => d.value))
  const shown = hover ?? data.length - 1
  const total = data.reduce((s, d) => s + d.value, 0)

  return (
    <div className="p-5">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <p className="text-3xl font-bold tracking-tight">{data[shown].value}</p>
          <p className="text-xs text-slate-500">{unit} · {labelFor(data[shown])}</p>
        </div>
        <p className="text-xs font-semibold text-slate-400">Σ {total}</p>
      </div>
      <div className="flex h-32 items-end gap-1" onMouseLeave={() => setHover(null)}>
        {data.map((d, i) => (
          <button
            key={d.date}
            type="button"
            aria-label={`${labelFor(d)}: ${d.value} ${unit}`}
            onMouseEnter={() => setHover(i)}
            onFocus={() => setHover(i)}
            onClick={() => setHover(i)}
            className="flex h-full min-w-0 flex-1 items-end rounded-t-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <span
              className={`odl-bar block w-full rounded-t-md ${i === shown ? activeClass : 'bg-slate-200'}`}
              style={{ height: `${Math.max(4, (d.value / max) * 100)}%` }}
            />
          </button>
        ))}
      </div>
    </div>
  )
}

function GoalRing({ pct }) {
  const r = 44
  const c = 2 * Math.PI * r
  const p = Math.min(Math.max(pct, 0), 100)
  return (
    <div className="relative h-28 w-28 shrink-0">
      <svg viewBox="0 0 110 110" className="h-28 w-28 -rotate-90" aria-hidden="true">
        <circle cx="55" cy="55" r={r} fill="none" strokeWidth="11" className="stroke-slate-200" />
        <circle
          cx="55" cy="55" r={r} fill="none" strokeWidth="11" strokeLinecap="round" stroke="#10b981"
          strokeDasharray={c} strokeDashoffset={c - (c * p) / 100} style={{ transition: 'stroke-dashoffset .8s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center text-xl font-bold">{Math.round(pct)}%</div>
    </div>
  )
}

const btnBase =
  'odl-tap inline-flex min-h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50'
const btnVariants = {
  secondary: 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
  danger: 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100',
  primary: 'border border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700',
}

function ActionButton({ children, onClick, disabled, loading, variant = 'secondary' }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled || loading} className={`${btnBase} ${btnVariants[variant]}`}>
      {loading && <Spinner />}
      {children}
    </button>
  )
}

function Panel({ title, subtitle, action, children }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

function EmptyState({ emoji, title, text, onClear, clearLabel }) {
  return (
    <div className="flex flex-col items-center justify-center px-5 py-14 text-center">
      <div className="odl-bounce flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-3xl" aria-hidden="true">
        {emoji}
      </div>
      <h3 className="mt-4 text-base font-semibold text-slate-900">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm leading-6 text-slate-500">{text}</p>
      {onClear && (
        <button type="button" onClick={onClear} className={`${btnBase} ${btnVariants.primary} mt-4 px-5`}>
          {clearLabel}
        </button>
      )}
    </div>
  )
}

function Sidebar({ view, onSelect, notifCount, onClose, onLogo, t }) {
  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 shrink-0 items-center gap-3 border-b border-slate-100 px-5">
        <button
          type="button"
          onClick={onLogo}
          aria-label="OdaLink"
          className="odl-tap flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          style={{ background: 'linear-gradient(135deg,#10b981,#0d9488)' }}
        >
          <ShieldCheck size={19} />
        </button>
        <div>
          <p className="text-sm font-bold leading-none text-slate-900">OdaLink</p>
          <p className="mt-1 text-[11px] text-slate-400">Admin</p>
        </div>
        {onClose && (
          <button type="button" onClick={onClose} aria-label={t('menu_close')} className="ml-auto flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500">
            <X size={18} />
          </button>
        )}
      </div>

      <nav aria-label={t('menu_main')} className="flex-1 space-y-1 overflow-y-auto p-3">
        {NAV.map((item) => {
          const Icon = item.icon
          const active = view === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`odl-tap flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                active ? 'bg-emerald-50 text-emerald-700' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon size={18} />
              {t(`nav_${item.id}`)}
              {item.id === 'notifications' && notifCount > 0 && (
                <span className="ml-auto rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-bold text-white">{notifCount}</span>
              )}
            </button>
          )
        })}
      </nav>

      <div className="shrink-0 border-t border-slate-100 p-4 text-[11px] text-slate-400">odalink.store</div>
    </div>
  )
}

function ShopActions({ shop, busy, onToggle, onAction, onPay, onOpen, t }) {
  const locked = !!busy
  const is = (key) => busy?.id === shop.id && busy.key === key

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {onOpen && (
        <ActionButton disabled={locked} onClick={() => onOpen(shop)}>
          <Eye size={14} />
          {t('a_view')}
        </ActionButton>
      )}
      <ActionButton variant={shop.is_active ? 'danger' : 'primary'} disabled={locked} loading={is('set_active')} onClick={() => onToggle(shop)}>
        <Power size={14} />
        {shop.is_active ? t('a_disable') : t('a_enable')}
      </ActionButton>
      <ActionButton disabled={locked} loading={is('extend_30')} onClick={() => onAction(shop.id, { action: 'extend_30' })}>
        <Plus size={14} />
        {t('a_plus')}
      </ActionButton>
      {/* Haizimwi kwa duka la "paid": malipo ya kila mwezi pia yanarekodiwa */}
      <ActionButton variant="primary" disabled={locked} loading={is('set_plan')} onClick={() => onPay(shop)}>
        <CreditCard size={14} />
        {t('a_paid')}
      </ActionButton>
    </div>
  )
}

const stagger = (i) => ({ animationDelay: `${Math.min(i, 10) * 45}ms` })

const inputClass =
  'h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100'
const textareaClass =
  'w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm leading-6 text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100'

/* ------------------------------------------------------------------ */
/* Ukurasa mkuu                                                         */
/* ------------------------------------------------------------------ */
export default function AdminPage() {
  const router = useRouter()

  const [lang, setLang] = useState('sw')
  const [theme, setTheme] = useState('light')
  const [view, setView] = useState('overview')
  const [menuOpen, setMenuOpen] = useState(false)

  const [shops, setShops] = useState([])
  const [extra, setExtra] = useState(EMPTY_EXTRA)
  const [now, setNow] = useState(() => Date.now())
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [busy, setBusy] = useState(null)
  const [adminEmail, setAdminEmail] = useState('')

  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState('all')
  const [confirmShop, setConfirmShop] = useState(null)
  const [toast, setToast] = useState(null)
  const [confetti, setConfetti] = useState([])
  const [quipIndex] = useState(() => Math.floor(Math.random() * 5))

  const [templates, setTemplates] = useState(DEFAULT_TEMPLATES.sw)
  const [reminderScope, setReminderScope] = useState('due')
  const [audience, setAudience] = useState('all')

  // Drawer ya duka
  const [drawerId, setDrawerId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailTick, setDetailTick] = useState(0)
  const [noteText, setNoteText] = useState('')

  // Malipo
  const [payShop, setPayShop] = useState(null)
  const [payForm, setPayForm] = useState({ amount: '', reference: '', method: 'lipa_namba', extend: true })
  const [payError, setPayError] = useState('')

  // Lengo la mwezi na backup
  const [goal, setGoal] = useState(GOAL_DEFAULT)
  const [goalDraft, setGoalDraft] = useState(null)
  const [backupAt, setBackupAt] = useState(null)

  const cancelRef = useRef(null)
  const confettiTimer = useRef(null)
  const logoClicks = useRef({ n: 0, timer: null })

  const t = useMemo(() => makeT(lang), [lang])
  const rootClass = `odl-root min-h-screen bg-slate-50 text-slate-900 ${theme === 'dark' ? 'odl-dark' : ''}`

  const notify = useCallback((type, message) => setToast({ type, message }), [])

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
        notify('error', t('x_load'))
        return
      }

      const json = await res.json()
      setShops(json.shops || [])
      setNow(Date.now())
    } catch {
      notify('error', t('x_net'))
    } finally {
      setLoading(false)
    }
  }, [getToken, router, notify, t])

  // Data ya ziada (malipo, historia, grafu). Ikishindwa, dashboard bado inafanya kazi.
  const loadExtra = useCallback(async () => {
    const token = await getToken()
    if (!token) return
    try {
      const res = await fetch('/api/admin/data', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      })
      if (res.ok) setExtra({ ...EMPTY_EXTRA, ...(await res.json()) })
    } catch {
      // kimya: grafu zitaonyesha "inapakia"
    }
  }, [getToken])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    loadExtra()
  }, [loadExtra])

  // Mipangilio iliyohifadhiwa kwenye browser
  useEffect(() => {
    try {
      const savedLang = localStorage.getItem(LANG_KEY)
      if (savedLang === 'sw' || savedLang === 'en') setLang(savedLang)

      const savedTheme = localStorage.getItem(THEME_KEY)
      if (savedTheme === 'dark' || savedTheme === 'light') setTheme(savedTheme)
      else if (window.matchMedia('(prefers-color-scheme: dark)').matches) setTheme('dark')

      const savedGoal = Number(localStorage.getItem(GOAL_KEY))
      if (savedGoal > 0) setGoal(savedGoal)

      setBackupAt(localStorage.getItem(BACKUP_KEY))
    } catch {
      // hifadhi ya browser imezuiwa
    }

    supabase.auth.getSession().then(({ data }) => {
      setAdminEmail(data.session?.user?.email || '')
    })
  }, [])

  // Templates ni za kila lugha
  useEffect(() => {
    document.documentElement.lang = lang
    try {
      const saved = JSON.parse(localStorage.getItem(`${TEMPLATE_KEY}_${lang}`) || 'null')
      setTemplates({ ...DEFAULT_TEMPLATES[lang], ...(saved && typeof saved === 'object' ? saved : {}) })
    } catch {
      setTemplates(DEFAULT_TEMPLATES[lang])
    }
  }, [lang])

  // Maelezo ya duka linapofunguliwa kwenye drawer
  useEffect(() => {
    if (!drawerId) {
      setDetail(null)
      return
    }
    let cancelled = false

    ;(async () => {
      setDetailLoading(true)
      try {
        const token = await getToken()
        const res = await fetch(`/api/admin/data?shop_id=${encodeURIComponent(drawerId)}`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        })
        if (!cancelled && res.ok) setDetail(await res.json())
      } catch {
        // drawer itaonyesha tupu
      } finally {
        if (!cancelled) setDetailLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [drawerId, detailTick, getToken])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 4000)
    return () => clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    return () => clearTimeout(confettiTimer.current)
  }, [])

  useEffect(() => {
    if (!confirmShop && !menuOpen && !drawerId && !payShop) return

    if (confirmShop) cancelRef.current?.focus()

    function onKey(event) {
      if (event.key !== 'Escape') return
      if (payShop) setPayShop(null)
      else if (confirmShop) setConfirmShop(null)
      else if (drawerId) setDrawerId(null)
      else setMenuOpen(false)
    }

    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [confirmShop, menuOpen, drawerId, payShop])

  function changeLang(code) {
    setLang(code)
    try {
      localStorage.setItem(LANG_KEY, code)
    } catch {
      // hakuna cha kufanya
    }
  }

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    try {
      localStorage.setItem(THEME_KEY, next)
    } catch {
      // hakuna cha kufanya
    }
  }

  function fireConfetti(big) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const emojis = ['🎉', '💰', '✨', '🛍️', '🎊', '💚']
    const count = big ? 60 : 32
    setConfetti(
      Array.from({ length: count }, (_, id) => ({
        id,
        left: Math.random() * 100,
        delay: Math.random() * 0.6,
        dur: 1.8 + Math.random() * 1.6,
        size: 16 + Math.random() * 16,
        emoji: emojis[Math.floor(Math.random() * emojis.length)],
      }))
    )
    clearTimeout(confettiTimer.current)
    confettiTimer.current = setTimeout(() => setConfetti([]), 4200)
  }

  function onLogo() {
    const c = logoClicks.current
    c.n += 1
    clearTimeout(c.timer)
    c.timer = setTimeout(() => {
      c.n = 0
    }, 1500)

    if (c.n >= 5) {
      c.n = 0
      fireConfetti(true)
      notify('success', t('toast_party'))
    }
  }

  async function refreshAll() {
    if (refreshing) return
    setRefreshing(true)
    await Promise.all([load(), loadExtra()])
    setDetailTick((n) => n + 1)
    setRefreshing(false)
    notify('success', t('toast_refreshed'))
  }

  // Inarudisha true ikifanikiwa (modal au fomu inajua kujifunga)
  async function act(id, payload) {
    if (busy) return false
    setBusy({ id, key: payload.action })
    let ok = false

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
        notify('error', t('x_act'))
      } else {
        ok = true
        await Promise.all([load(), loadExtra()])
        setDetailTick((n) => n + 1)

        if (payload.action === 'set_plan') {
          notify('success', t('toast_paid'))
          fireConfetti(false)
        } else if (payload.action === 'extend_30') {
          notify('success', t('toast_extend'))
        } else if (payload.action === 'add_note') {
          notify('success', t('toast_note'))
        } else {
          notify('success', t(payload.value ? 'toast_enabled' : 'toast_disabled'))
        }
      }
    } catch {
      notify('error', t('x_net'))
    } finally {
      setBusy(null)
    }

    return ok
  }

  function toggleActive(shop) {
    const next = !shop.is_active
    const name = shopName(shop)
    setConfirmShop({
      shop,
      next,
      title: t(next ? 'm_en_t' : 'm_dis_t'),
      description: t(next ? 'm_en_d' : 'm_dis_d', { name }),
    })
  }

  function confirmToggle() {
    if (!confirmShop) return
    const { shop, next } = confirmShop
    setConfirmShop(null)
    act(shop.id, { action: 'set_active', value: next })
  }

  function openPay(shop) {
    setPayForm({ amount: '', reference: '', method: 'lipa_namba', extend: true })
    setPayError('')
    setPayShop(shop)
  }

  async function submitPay() {
    if (!payShop) return
    const amount = Number(String(payForm.amount).replace(/[^\d]/g, ''))
    if (!(amount > 0)) {
      setPayError(t('p_bad'))
      return
    }
    const ok = await act(payShop.id, {
      action: 'set_plan',
      value: 'paid',
      amount,
      reference: payForm.reference,
      method: payForm.method,
      extend: payForm.extend,
    })
    if (ok) setPayShop(null)
  }

  async function addNote() {
    const body = noteText.trim()
    if (!body || !drawerId) return
    const ok = await act(drawerId, { action: 'add_note', body })
    if (ok) setNoteText('')
  }

  function updateTemplate(id, text) {
    const next = { ...templates, [id]: text }
    setTemplates(next)
    try {
      localStorage.setItem(`${TEMPLATE_KEY}_${lang}`, JSON.stringify(next))
    } catch {
      // mabadiliko yanabaki kwa kikao hiki tu
    }
  }

  async function copyText(text, okMessage) {
    try {
      await navigator.clipboard.writeText(text)
      notify('success', okMessage)
    } catch {
      notify('error', t('toast_copy_fail'))
    }
  }

  function saveGoal() {
    const value = Number(String(goalDraft).replace(/[^\d]/g, ''))
    if (value > 0) {
      setGoal(value)
      try {
        localStorage.setItem(GOAL_KEY, String(value))
      } catch {
        // hakuna cha kufanya
      }
    }
    setGoalDraft(null)
  }

  function markBackup() {
    const iso = new Date().toISOString()
    setBackupAt(iso)
    try {
      localStorage.setItem(BACKUP_KEY, iso)
    } catch {
      // hakuna cha kufanya
    }
    notify('success', t('toast_backup'))
  }

  async function signOut() {
    await supabase.auth.signOut()
    router.replace('/')
  }

  function selectView(id) {
    setView(id)
    setMenuOpen(false)
    window.scrollTo({ top: 0 })
  }

  function openShop(shop) {
    setDrawerId(shop.id)
  }

  const list = useMemo(
    () =>
      shops.map((shop) => {
        const expiry = getExpiryInfo(shop.expires_at, now, t)
        const lastOrderAt = extra.lastOrder?.[shop.id] || null
        const lastDays = lastOrderAt ? Math.max(0, Math.floor((now - new Date(lastOrderAt).getTime()) / DAY)) : null
        return {
          ...shop,
          expiry,
          status: getStatus(shop, expiry, t),
          dateText: fmtDate(shop.expires_at, lang),
          lastOrderAt,
          lastDays,
          health: getHealth(lastDays),
        }
      }),
    [shops, now, t, lang, extra.lastOrder]
  )

  const shopById = useMemo(() => Object.fromEntries(list.map((s) => [s.id, s])), [list])
  const drawerShop = drawerId ? shopById[drawerId] : null

  const count = useCallback((type) => list.filter((s) => s.status.type === type).length, [list])

  const stats = useMemo(
    () => ({
      total: list.length,
      orders: list.reduce((sum, s) => sum + (Number(s.orders_count) || 0), 0),
      active: count('active'),
      expiring: count('expiring'),
      expired: count('expired'),
      disabled: count('disabled'),
    }),
    [list, count]
  )

  const monthRevenue = useMemo(() => {
    const d = new Date(now)
    return extra.payments
      .filter((p) => {
        const x = new Date(p.paid_at)
        return x.getFullYear() === d.getFullYear() && x.getMonth() === d.getMonth()
      })
      .reduce((sum, p) => sum + Number(p.amount || 0), 0)
  }, [extra.payments, now])

  const totalRevenue = useMemo(
    () => extra.payments.reduce((sum, p) => sum + Number(p.amount || 0), 0),
    [extra.payments]
  )

  const goalPct = goal > 0 ? (monthRevenue / goal) * 100 : 0
  const backupDays = backupAt ? Math.max(0, Math.floor((now - new Date(backupAt).getTime()) / DAY)) : null
  const backupStale = backupDays === null || backupDays > 7

  const notifications = useMemo(() => buildNotifications(list, now, t, lang), [list, now, t, lang])
  const urgentCount = notifications.filter((n) => n.due).length

  const filteredShops = useMemo(() => {
    const query = search.trim().toLowerCase()
    return list.filter((shop) => {
      const matchesSearch =
        !query ||
        [shop.name, shop.owner_email, shop.phone, shop.slug].some((v) =>
          String(v || '').toLowerCase().includes(query)
        )
      return matchesSearch && (activeFilter === 'all' || shop.status.type === activeFilter)
    })
  }, [list, search, activeFilter])

  const filters = [
    { id: 'all', count: stats.total },
    { id: 'active', count: stats.active },
    { id: 'expiring', count: stats.expiring },
    { id: 'expired', count: stats.expired },
    { id: 'disabled', count: stats.disabled },
  ]

  const topShops = useMemo(
    () => [...list].filter((s) => s.orders_count > 0).sort((a, b) => b.orders_count - a.orders_count).slice(0, 5),
    [list]
  )

  const reminderShops = useMemo(
    () => list.filter((s) => reminderScope === 'all' || s.status.type === 'expired' || s.status.type === 'expiring'),
    [list, reminderScope]
  )

  const recipients = useMemo(
    () => list.filter((s) => audience === 'all' || s.status.type === audience),
    [list, audience]
  )

  const reminderText = (shop) =>
    fillTemplate(shop.status.type === 'expired' ? templates.expired : templates.expiring, shop)

  const lastText = (shop) =>
    shop.lastDays === null ? t('u_never') : shop.lastDays === 0 ? t('u_today') : t('u_days', { n: shop.lastDays })

  function exportShops() {
    downloadCsv('odalink-maduka.csv', [
      ['Jina', 'Slug', 'Email', 'Simu', 'Oda', 'Mpango', 'Muda unaisha', 'Hali', 'Oda ya mwisho'],
      ...list.map((s) => [
        s.name, s.slug, s.owner_email, s.phone, s.orders_count, s.plan,
        s.expires_at ? new Date(s.expires_at).toISOString().slice(0, 10) : '',
        s.status.type, s.lastOrderAt ? new Date(s.lastOrderAt).toISOString().slice(0, 10) : '',
      ]),
    ])
    notify('success', t('toast_csv'))
  }

  function exportPayments() {
    downloadCsv('odalink-malipo.csv', [
      ['Tarehe', 'Duka', 'Kiasi (TSh)', 'Njia', 'Namba ya muamala', 'Aliyeweka'],
      ...extra.payments.map((p) => [
        new Date(p.paid_at).toISOString().slice(0, 10),
        shopById[p.shop_id] ? shopName(shopById[p.shop_id]) : '',
        p.amount, p.method, p.reference, p.recorded_by,
      ]),
    ])
    notify('success', t('toast_csv'))
  }

  function auditText(entry) {
    const d = entry.details || {}
    if (entry.action === 'set_active') return t(d.value ? 'act_enable' : 'act_disable')
    if (entry.action === 'extend_30') return t('act_extend')
    if (entry.action === 'set_plan') return t('act_payment', { amount: fmtMoney(d.amount) })
    return entry.action
  }

  const auditIcon = (action) => (action === 'set_plan' ? CreditCard : action === 'extend_30' ? Plus : Power)

  const hour = new Date(now).getHours()
  const greeting = t(hour < 12 ? 'g_morning' : hour < 17 ? 'g_afternoon' : hour < 21 ? 'g_evening' : 'g_night')

  if (loading) {
    return (
      <div className={rootClass}>
        <style>{CSS}</style>
        <div className="mx-auto max-w-5xl space-y-4 p-6">
          <div className="h-8 w-48 animate-pulse rounded-lg bg-slate-200" />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-32 animate-pulse rounded-2xl bg-slate-100" />
            ))}
          </div>
          <div className="h-64 animate-pulse rounded-2xl bg-slate-100" />
        </div>
      </div>
    )
  }

  const audienceOptions = ['all', 'active', 'expiring', 'expired', 'disabled']

  return (
    <div className={`${rootClass} lg:pl-64`}>
      <style>{CSS}</style>

      {/* Sidebar ya desktop */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-200 lg:block">
        <Sidebar view={view} onSelect={selectView} notifCount={urgentCount} onLogo={onLogo} t={t} />
      </aside>

      {/* Drawer ya simu (menyu) */}
      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-950/40" onClick={() => setMenuOpen(false)} />
          <aside className="odl-pop absolute inset-y-0 left-0 w-72 max-w-[85%] shadow-2xl">
            <Sidebar view={view} onSelect={selectView} notifCount={urgentCount} onClose={() => setMenuOpen(false)} onLogo={onLogo} t={t} />
          </aside>
        </div>
      )}

      {/* Top bar */}
      <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:gap-3 sm:px-6">
        <button type="button" onClick={() => setMenuOpen(true)} aria-label={t('menu_open')} className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 lg:hidden">
          <Menu size={21} />
        </button>
        <h1 className="truncate text-lg font-bold">{t(`nav_${view}`)}</h1>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <div role="group" aria-label={t('lang_label')} className="flex rounded-xl border border-slate-200 p-0.5 text-xs font-bold">
            {['sw', 'en'].map((code) => (
              <button
                key={code}
                type="button"
                aria-pressed={lang === code}
                onClick={() => changeLang(code)}
                className={`odl-tap min-h-9 rounded-lg px-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                  lang === code ? 'bg-emerald-600 text-white' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {code.toUpperCase()}
              </button>
            ))}
          </div>

          <button type="button" onClick={refreshAll} aria-label={t('refresh')} className="odl-tap flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500">
            <RefreshCw size={19} className={refreshing ? 'animate-spin motion-reduce:animate-none' : ''} />
          </button>

          <button type="button" onClick={toggleTheme} aria-label={t('theme_toggle')} aria-pressed={theme === 'dark'} className="odl-tap flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500">
            <span key={theme} className="odl-pop flex">
              {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
            </span>
          </button>

          <button type="button" onClick={() => selectView('notifications')} aria-label={t('bell_label', { n: urgentCount })} className="relative flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500">
            <span className={urgentCount > 0 ? 'odl-ring flex' : 'flex'}>
              <Bell size={20} />
            </span>
            {urgentCount > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                {urgentCount}
              </span>
            )}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        <div key={view} className="odl-view space-y-6">
          {/* MUHTASARI */}
          {view === 'overview' && (
            <>
              <section
                className="odl-item relative overflow-hidden rounded-3xl p-6 shadow-sm sm:p-8"
                style={{ background: 'linear-gradient(135deg, #059669, #0d9488 55%, #0891b2)', color: '#fff' }}
              >
                <span className="odl-blob pointer-events-none absolute -right-10 -top-12 h-48 w-48 rounded-full" style={{ background: 'rgba(255,255,255,.12)' }} aria-hidden="true" />
                <span className="odl-blob pointer-events-none absolute -bottom-16 left-1/3 h-40 w-40 rounded-full" style={{ background: 'rgba(255,255,255,.1)', animationDelay: '-3s' }} aria-hidden="true" />
                <div className="relative">
                  <p className="text-2xl font-bold tracking-tight sm:text-3xl">
                    {greeting}, {t('boss')}! <span className="odl-wave" aria-hidden="true">👋</span>
                  </p>
                  <p className="mt-2 text-sm sm:text-base" style={{ color: 'rgba(255,255,255,.9)' }}>{t('quips')[quipIndex]}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <span className="inline-flex rounded-full px-3 py-1.5 text-xs font-semibold backdrop-blur" style={{ background: 'rgba(255,255,255,.2)' }}>
                      {urgentCount > 0 ? t('hero_urgent', { n: urgentCount }) : t('hero_ok')}
                    </span>
                    <span className="inline-flex rounded-full px-3 py-1.5 text-xs font-semibold backdrop-blur" style={{ background: 'rgba(255,255,255,.2)' }}>
                      {t('hero_rev', { amount: fmtMoney(monthRevenue) })}
                    </span>
                  </div>
                </div>
              </section>

              <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                <SummaryCard title={t('c_shops')} value={stats.total} description={t('c_shops_d')} icon={Store} gradient="linear-gradient(135deg,#10b981,#0d9488)" delay={0} />
                <SummaryCard title={t('c_orders')} value={stats.orders} description={t('c_orders_d')} icon={ShoppingBag} gradient="linear-gradient(135deg,#3b82f6,#6366f1)" delay={60} />
                <SummaryCard title={t('c_active')} value={stats.active} description={t('c_active_d')} icon={Activity} gradient="linear-gradient(135deg,#8b5cf6,#d946ef)" delay={120} />
                <SummaryCard title={t('c_exp')} value={stats.expiring} description={t('c_exp_d')} icon={Clock3} gradient="linear-gradient(135deg,#f59e0b,#f97316)" delay={180} />
              </section>

              <div className="grid gap-6 lg:grid-cols-2">
                <Panel title={t('ch_orders')} subtitle={t('ch_orders_s')}>
                  <MiniBars
                    data={extra.ordersByDay}
                    unit={t('ch_unit_orders')}
                    labelFor={(d) => fmtShort(d.date, lang)}
                    activeClass="bg-emerald-500"
                    loadingText={t('ch_loading')}
                  />
                </Panel>
                <Panel title={t('ch_shops')} subtitle={t('ch_shops_s')}>
                  <MiniBars
                    data={extra.shopsByWeek}
                    unit={t('ch_unit_shops')}
                    labelFor={(d) => t('ch_week', { date: fmtShort(d.date, lang) })}
                    activeClass="bg-violet-500"
                    loadingText={t('ch_loading')}
                  />
                </Panel>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <Panel title={t('goal_t')} subtitle={t('goal_s')} action={<Target size={18} className="text-slate-400" />}>
                  <div className="flex flex-wrap items-center gap-5 p-5">
                    <GoalRing pct={goalPct} />
                    <div className="min-w-0 flex-1">
                      <p className="text-2xl font-bold tracking-tight">{fmtMoney(monthRevenue)}</p>
                      <p className="text-xs text-slate-500">{t('goal_of', { goal: fmtMoney(goal) })}</p>
                      <p className="mt-2 text-xs font-semibold text-emerald-700">{goalPct >= 100 ? t('goal_done') : t('goal_go')}</p>
                      {goalDraft === null ? (
                        <button type="button" onClick={() => setGoalDraft(String(goal))} className="mt-3 text-xs font-semibold text-slate-500 hover:text-slate-800">
                          {t('goal_edit')}
                        </button>
                      ) : (
                        <div className="mt-3 flex gap-2">
                          <input
                            inputMode="numeric"
                            aria-label={t('goal_edit')}
                            value={goalDraft}
                            onChange={(e) => setGoalDraft(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && saveGoal()}
                            className={`${inputClass} h-10 max-w-40`}
                          />
                          <ActionButton variant="primary" onClick={saveGoal}>{t('goal_save')}</ActionButton>
                        </div>
                      )}
                    </div>
                  </div>
                </Panel>

                <Panel title={t('bk_t')} action={<Database size={18} className="text-slate-400" />}>
                  <div className="space-y-3 p-5">
                    <div className="flex items-center gap-3">
                      <span className={`flex h-11 w-11 items-center justify-center rounded-xl text-xl ${backupStale ? 'bg-amber-50' : 'bg-emerald-50'}`} aria-hidden="true">
                        {backupStale ? '⚠️' : '🛡️'}
                      </span>
                      <div>
                        <p className="text-sm font-bold">
                          {backupDays === null ? t('bk_never') : backupDays === 0 ? t('bk_today') : t('bk_ago', { n: backupDays })}
                        </p>
                        <p className={`text-xs font-semibold ${backupStale ? 'text-amber-700' : 'text-emerald-700'}`}>
                          {backupStale ? t('bk_warn') : t('bk_ok')}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs leading-5 text-slate-500">{t('bk_hint')}</p>
                    <div className="flex flex-wrap gap-2">
                      <ActionButton variant="primary" onClick={markBackup}>
                        <CheckCircle2 size={14} />
                        {t('bk_btn')}
                      </ActionButton>
                      <a href="https://supabase.com/dashboard" target="_blank" rel="noopener noreferrer" className={`${btnBase} ${btnVariants.secondary}`}>
                        <ExternalLink size={14} />
                        Supabase
                      </a>
                    </div>
                  </div>
                </Panel>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <Panel
                  title={t('o_attention')}
                  subtitle={t('o_attention_s')}
                  action={
                    <button type="button" onClick={() => selectView('notifications')} className="text-xs font-semibold text-emerald-700 hover:underline">
                      {t('o_all')}
                    </button>
                  }
                >
                  {notifications.length === 0 ? (
                    <EmptyState emoji="✨" title={t('o_ok_t')} text={t('o_ok_x')} />
                  ) : (
                    <ul className="divide-y divide-slate-100">
                      {notifications.slice(0, 5).map((n, i) => (
                        <li key={n.id} className="odl-item" style={stagger(i)}>
                          <button type="button" onClick={() => openShop(n.shop)} className="flex w-full items-start gap-3 px-5 py-3 text-left hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500">
                            <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${SEVERITY[n.severity]}`}>
                              <n.icon size={17} />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold">{n.title}</p>
                              <p className="text-xs text-slate-500">{n.text}</p>
                            </div>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </Panel>

                <Panel title={t('o_top')} subtitle={t('o_top_s')}>
                  {topShops.length === 0 ? (
                    <EmptyState emoji="📭" title={t('o_noorders_t')} text={t('o_noorders_x')} />
                  ) : (
                    <ul className="divide-y divide-slate-100">
                      {topShops.map((shop, index) => (
                        <li key={shop.id} className="odl-item odl-row" style={stagger(index)}>
                          <button type="button" onClick={() => openShop(shop)} className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500">
                            <span className="w-7 shrink-0 text-center text-xl" aria-hidden="true">
                              {index < 3 ? ['🥇', '🥈', '🥉'][index] : `#${index + 1}`}
                            </span>
                            <span className="odl-avatar flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-lg" aria-hidden="true">
                              {avatarFor(shop.id)}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold">{shopName(shop)}</p>
                              <p className="truncate text-xs text-slate-500">{shop.owner_email || '-'}</p>
                            </div>
                            <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-sm font-bold">{shop.orders_count}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </Panel>
              </div>
            </>
          )}

          {/* MADUKA */}
          {view === 'shops' && (
            <Panel
              title={t('s_title')}
              subtitle={t('s_sub', { a: filteredShops.length, b: list.length })}
              action={
                <ActionButton onClick={exportShops}>
                  <Download size={14} />
                  {t('s_export')}
                </ActionButton>
              }
            >
              <div className="space-y-4 border-b border-slate-100 p-4 sm:p-5">
                <div className="relative w-full lg:max-w-sm">
                  <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    aria-label={t('s_search_l')}
                    placeholder={t('s_search_p')}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-10 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />
                  {search && (
                    <button type="button" onClick={() => setSearch('')} aria-label={t('s_clear')} className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200">
                      <X size={16} />
                    </button>
                  )}
                </div>

                <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
                  {filters.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setActiveFilter(f.id)}
                      aria-pressed={activeFilter === f.id}
                      className={`odl-tap inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                        activeFilter === f.id ? 'bg-emerald-600 text-white' : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {t(`f_${f.id}`)}
                      <span className={`rounded-md px-1.5 py-0.5 text-[10px] ${activeFilter === f.id ? 'bg-emerald-500' : 'bg-slate-100 text-slate-500'}`}>
                        {f.count}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {filteredShops.length === 0 ? (
                <EmptyState
                  emoji={list.length === 0 ? '🏪' : '🔍'}
                  title={list.length === 0 ? t('s_none_t') : t('s_nores_t')}
                  text={list.length === 0 ? t('s_none_x') : t('s_nores_x')}
                  onClear={list.length === 0 ? undefined : () => { setSearch(''); setActiveFilter('all') }}
                  clearLabel={t('s_clearf')}
                />
              ) : (
                <>
                  {/* Kadi za simu */}
                  <div className="divide-y divide-slate-100 md:hidden">
                    {filteredShops.map((shop, i) => (
                      <article key={shop.id} className="odl-item odl-row space-y-3 p-4" style={stagger(i)}>
                        <div className="flex items-start justify-between gap-3">
                          <button type="button" onClick={() => openShop(shop)} className="flex min-w-0 items-center gap-3 text-left">
                            <span className="odl-avatar flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-xl" aria-hidden="true">
                              {avatarFor(shop.id)}
                            </span>
                            <div className="min-w-0">
                              <h3 className="truncate font-bold">{shopName(shop)}</h3>
                              <p className="truncate text-xs text-slate-500">{shop.owner_email || '-'}</p>
                              <p className="text-xs text-slate-400">{shop.phone || '-'}</p>
                            </div>
                          </button>
                          <StatusBadge status={shop.status} />
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <HealthBadge health={shop.health} t={t} />
                          <span className="text-xs text-slate-400">{lastText(shop)}</span>
                        </div>
                        <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-xs">
                          <div><p className="text-slate-400">{t('m_orders')}</p><p className="mt-1 font-bold">{shop.orders_count}</p></div>
                          <div><p className="text-slate-400">{t('m_plan')}</p><p className="mt-1 font-bold">{shop.plan}</p></div>
                          <div><p className="text-slate-400">{t('m_expiry')}</p><p className="mt-1 font-bold">{shop.dateText}</p></div>
                        </div>
                        <p className="text-xs text-slate-500">{shop.expiry.label}</p>
                        <ShopActions shop={shop} busy={busy} onToggle={toggleActive} onAction={act} onPay={openPay} onOpen={openShop} t={t} />
                      </article>
                    ))}
                  </div>

                  {/* Jedwali la desktop */}
                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50/80">
                        <tr className="border-b border-slate-100">
                          {['th_shop', 'th_owner', 'th_orders', 'th_plan', 'th_expiry', 'th_status', 'th_actions'].map((h) => (
                            <th key={h} scope="col" className="whitespace-nowrap px-4 py-3.5 text-xs font-semibold uppercase tracking-wide text-slate-500">{t(h)}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredShops.map((shop, i) => (
                          <tr key={shop.id} className="odl-item odl-row hover:bg-slate-50/70" style={stagger(i)}>
                            <td className="px-4 py-4">
                              <button type="button" onClick={() => openShop(shop)} className="flex items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500">
                                <span className="odl-avatar flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-lg" aria-hidden="true">
                                  {avatarFor(shop.id)}
                                </span>
                                <div>
                                  <p className="whitespace-nowrap text-sm font-semibold">{shopName(shop)}</p>
                                  <p className="mt-0.5 whitespace-nowrap text-xs text-slate-400">/{shop.slug} · {t(`h_${shop.health}`)}</p>
                                </div>
                              </button>
                            </td>
                            <td className="max-w-52 px-4 py-4">
                              <p className="truncate text-xs font-medium text-slate-700">{shop.owner_email || '-'}</p>
                              <p className="mt-0.5 text-xs text-slate-400">{shop.phone || '-'}</p>
                            </td>
                            <td className="px-4 py-4">
                              <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">{shop.orders_count}</span>
                            </td>
                            <td className="px-4 py-4 text-xs font-semibold text-slate-700">{shop.plan}</td>
                            <td className="px-4 py-4">
                              <p className={`whitespace-nowrap text-xs font-semibold ${shop.expiry.expired ? 'text-red-600' : shop.status.type === 'expiring' ? 'text-amber-600' : 'text-slate-700'}`}>
                                {shop.dateText}
                              </p>
                              <p className="mt-0.5 whitespace-nowrap text-[11px] text-slate-400">{shop.expiry.label}</p>
                            </td>
                            <td className="px-4 py-4"><StatusBadge status={shop.status} /></td>
                            <td className="px-4 py-4">
                              <ShopActions shop={shop} busy={busy} onToggle={toggleActive} onAction={act} onPay={openPay} onOpen={openShop} t={t} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </Panel>
          )}

          {/* MALIPO */}
          {view === 'payments' && (
            <>
              <section className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
                {[
                  { label: t('pv_month'), value: fmtMoney(monthRevenue), emoji: '📅' },
                  { label: t('pv_total'), value: fmtMoney(totalRevenue), emoji: '🏦' },
                  { label: t('pv_count'), value: extra.payments.length.toLocaleString('en-US'), emoji: '🧾' },
                ].map((c, i) => (
                  <div key={c.label} className="odl-item odl-lift rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" style={stagger(i)}>
                    <p className="text-sm font-medium text-slate-500"><span aria-hidden="true">{c.emoji}</span> {c.label}</p>
                    <p className="mt-3 text-2xl font-bold tracking-tight">{c.value}</p>
                  </div>
                ))}
              </section>

              <Panel
                title={t('pv_title')}
                subtitle={t('pv_sub')}
                action={
                  <ActionButton onClick={exportPayments} disabled={extra.payments.length === 0}>
                    <Download size={14} />
                    {t('s_export')}
                  </ActionButton>
                }
              >
                {extra.payments.length === 0 ? (
                  <EmptyState emoji="💰" title={t('pv_none_t')} text={t('pv_none_x')} />
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {extra.payments.map((p, i) => {
                      const shop = shopById[p.shop_id]
                      return (
                        <li key={p.id} className="odl-item odl-row flex flex-wrap items-center gap-3 px-5 py-3.5" style={stagger(i)}>
                          <span className="odl-avatar flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-lg" aria-hidden="true">💵</span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold">{shop ? shopName(shop) : '-'}</p>
                            <p className="truncate text-xs text-slate-500">
                              {fmtDateTime(p.paid_at, lang)} · {t(`pm_${p.method}`)}
                              {p.reference ? ` · ${p.reference}` : ''}
                            </p>
                            <p className="truncate text-[11px] text-slate-400">{t('pv_by', { who: p.recorded_by })}</p>
                          </div>
                          <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-sm font-bold text-emerald-700">{fmtMoney(p.amount)}</span>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </Panel>
            </>
          )}

          {/* TAARIFA */}
          {view === 'notifications' && (
            <Panel title={t('n_title')} subtitle={t('n_sub')}>
              {notifications.length === 0 ? (
                <EmptyState emoji="😎" title={t('n_none_t')} text={t('n_none_x')} />
              ) : (
                <ul className="divide-y divide-slate-100">
                  {notifications.map((n, i) => (
                    <li key={n.id} className="odl-item flex flex-wrap items-center gap-3 px-5 py-4" style={stagger(i)}>
                      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${SEVERITY[n.severity]}`}>
                        <n.icon size={18} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold">{n.title}</p>
                        <p className="text-xs text-slate-500">{n.text}</p>
                      </div>
                      <div className="flex gap-2">
                        {n.due && (
                          <ActionButton variant="primary" onClick={() => selectView('reminders')}>
                            <Send size={14} />
                            {t('n_remind')}
                          </ActionButton>
                        )}
                        <ActionButton onClick={() => openShop(n.shop)}>{t('n_view')}</ActionButton>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          )}

          {/* REMINDER */}
          {view === 'reminders' && (
            <>
              <Panel
                title={t('r_title')}
                subtitle={t('r_sub')}
                action={
                  <div className="flex rounded-xl border border-slate-200 p-1 text-xs font-semibold">
                    {[['due', 'r_due'], ['all', 'r_all']].map(([id, label]) => (
                      <button key={id} type="button" aria-pressed={reminderScope === id} onClick={() => setReminderScope(id)} className={`odl-tap min-h-9 rounded-lg px-3 ${reminderScope === id ? 'bg-emerald-600 text-white' : 'text-slate-600'}`}>
                        {t(label)}
                      </button>
                    ))}
                  </div>
                }
              >
                {reminderShops.length === 0 ? (
                  <EmptyState emoji="🎉" title={t('r_none_t')} text={t('r_none_x')} />
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {reminderShops.map((shop, i) => {
                      const text = reminderText(shop)
                      const link = waLink(shop.phone, text)
                      return (
                        <li key={shop.id} className="odl-item space-y-3 px-5 py-4" style={stagger(i)}>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-bold">{shopName(shop)}</p>
                            <StatusBadge status={shop.status} />
                            <span className="text-xs text-slate-400">{shop.phone || t('r_nophone')}</span>
                          </div>
                          <p className="rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-600">{text}</p>
                          <div className="flex flex-wrap gap-2">
                            {link ? (
                              <a href={link} target="_blank" rel="noopener noreferrer" className={`${btnBase} ${btnVariants.primary}`}>
                                <Send size={14} />
                                {t('r_send')}
                              </a>
                            ) : (
                              <span className={`${btnBase} ${btnVariants.secondary} opacity-50`}>{t('r_bad')}</span>
                            )}
                            <ActionButton onClick={() => copyText(text, t('toast_copied'))}>
                              <Copy size={14} />
                              {t('r_copy')}
                            </ActionButton>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </Panel>

              <Panel title={t('r_tpl')} subtitle={t('r_tpl_s')}>
                <div className="grid gap-5 p-5 lg:grid-cols-3">
                  {TEMPLATE_IDS.map((id) => (
                    <div key={id} className="space-y-2">
                      <label htmlFor={`tpl-${id}`} className="block text-sm font-semibold">{t(`tpl_${id}`)}</label>
                      <p className="text-xs text-slate-400">{t(`tpl_${id}_h`)}</p>
                      <textarea id={`tpl-${id}`} rows={6} value={templates[id]} onChange={(e) => updateTemplate(id, e.target.value)} className={textareaClass} />
                      <button type="button" onClick={() => updateTemplate(id, DEFAULT_TEMPLATES[lang][id])} className="text-xs font-semibold text-slate-500 hover:text-slate-800">
                        {t('r_reset')}
                      </button>
                    </div>
                  ))}
                </div>
              </Panel>

              <Panel title={t('r_auto')}>
                <div className="space-y-2 p-5 text-sm leading-6 text-slate-600">
                  <p>{t('r_auto_1')}</p>
                  <p className="text-xs text-slate-400">{t('r_auto_2')}</p>
                </div>
              </Panel>
            </>
          )}

          {/* UJUMBE KWA WOTE */}
          {view === 'broadcast' && (
            <>
              <Panel title={t('b_compose')} subtitle={t('b_compose_s')}>
                <div className="space-y-4 p-5">
                  <div>
                    <label htmlFor="audience" className="mb-1.5 block text-sm font-semibold">{t('b_aud')}</label>
                    <select id="audience" value={audience} onChange={(e) => setAudience(e.target.value)} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 sm:w-72">
                      {audienceOptions.map((o) => (
                        <option key={o} value={o}>{t(`b_${o}`)}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="broadcast-text" className="mb-1.5 block text-sm font-semibold">{t('b_msg')}</label>
                    <textarea id="broadcast-text" rows={5} value={templates.broadcast} onChange={(e) => updateTemplate('broadcast', e.target.value)} className={textareaClass} />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <ActionButton onClick={() => copyText(recipients.map((s) => toWaNumber(s.phone)).filter(Boolean).map((n) => `+${n}`).join('\n'), t('toast_numbers'))}>
                      <Copy size={14} />
                      {t('b_copy_n')}
                    </ActionButton>
                    <ActionButton onClick={() => copyText(templates.broadcast.replaceAll('{jina}', lang === 'sw' ? 'mfanyabiashara' : 'seller'), t('toast_copied'))}>
                      <Copy size={14} />
                      {t('b_copy_m')}
                    </ActionButton>
                  </div>
                  <p className="rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">{t('b_warn')}</p>
                </div>
              </Panel>

              <Panel title={t('b_rec', { n: recipients.length })}>
                {recipients.length === 0 ? (
                  <EmptyState emoji="📭" title={t('b_none_t')} text={t('b_none_x')} />
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {recipients.map((shop, i) => {
                      const link = waLink(shop.phone, fillTemplate(templates.broadcast, shop))
                      return (
                        <li key={shop.id} className="odl-item odl-row flex flex-wrap items-center gap-3 px-5 py-3" style={stagger(i)}>
                          <span className="odl-avatar flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-lg" aria-hidden="true">
                            {avatarFor(shop.id)}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold">{shopName(shop)}</p>
                            <p className="text-xs text-slate-400">{shop.phone || t('r_nophone')}</p>
                          </div>
                          {link ? (
                            <a href={link} target="_blank" rel="noopener noreferrer" className={`${btnBase} ${btnVariants.primary}`}>
                              <Send size={14} />
                              {t('b_wa')}
                            </a>
                          ) : (
                            <span className="text-xs text-slate-400">{t('r_bad')}</span>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                )}
              </Panel>
            </>
          )}

          {/* HISTORIA YA ADMIN */}
          {view === 'activity' && (
            <Panel title={t('av_title')} subtitle={t('av_sub')}>
              {extra.audit.length === 0 ? (
                <EmptyState emoji="📜" title={t('av_none_t')} text={t('av_none_x')} />
              ) : (
                <ul className="divide-y divide-slate-100">
                  {extra.audit.map((entry, i) => {
                    const Icon = auditIcon(entry.action)
                    return (
                      <li key={entry.id} className="odl-item flex items-center gap-3 px-5 py-3.5" style={stagger(i)}>
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                          <Icon size={17} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold">{auditText(entry)}</p>
                          <p className="truncate text-xs text-slate-500">{entry.shop_name || '-'} · {entry.admin_email}</p>
                        </div>
                        <p className="shrink-0 text-xs text-slate-400">{fmtDateTime(entry.created_at, lang)}</p>
                      </li>
                    )
                  })}
                </ul>
              )}
            </Panel>
          )}

          {/* LINKS */}
          {view === 'links' && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {LINKS.map((link, i) => (
                <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer" style={stagger(i)} className="odl-item odl-lift group flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold">{link.name}</p>
                    <p className="mt-1 text-xs leading-5 text-slate-500">{t(link.desc)}</p>
                  </div>
                  <ExternalLink size={17} className="shrink-0 text-slate-300 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </a>
              ))}
            </div>
          )}

          {/* MIPANGILIO */}
          {view === 'settings' && (
            <>
              <Panel title={t('t_account')}>
                <div className="flex flex-wrap items-center justify-between gap-4 p-5">
                  <div>
                    <p className="text-xs text-slate-400">{t('t_as')}</p>
                    <p className="text-sm font-semibold">{adminEmail || '-'}</p>
                  </div>
                  <ActionButton variant="danger" onClick={signOut}>
                    <LogOut size={14} />
                    {t('t_out')}
                  </ActionButton>
                </div>
              </Panel>

              <Panel title={t('t_data')} subtitle={t('t_data_s')}>
                <div className="flex flex-wrap gap-2 p-5">
                  <ActionButton onClick={exportShops}>
                    <Download size={14} />
                    {t('t_csv_shops')}
                  </ActionButton>
                  <ActionButton onClick={exportPayments} disabled={extra.payments.length === 0}>
                    <Download size={14} />
                    {t('t_csv_pay')}
                  </ActionButton>
                </div>
              </Panel>

              <Panel title={t('t_tpl')} subtitle={t('t_tpl_s')}>
                <div className="p-5">
                  <ActionButton
                    onClick={() => {
                      setTemplates(DEFAULT_TEMPLATES[lang])
                      try {
                        localStorage.removeItem(`${TEMPLATE_KEY}_${lang}`)
                      } catch {
                        // hakuna cha kufanya
                      }
                      notify('success', t('toast_reset'))
                    }}
                  >
                    {t('t_tpl_btn')}
                  </ActionButton>
                </div>
              </Panel>

              <Panel title={t('t_about')}>
                <ul className="space-y-2 p-5 text-sm text-slate-600">
                  <li>{t('t_b1')}</li>
                  <li>{t('t_b2')}</li>
                  <li>{t('t_b3')}</li>
                  <li className="text-xs text-slate-400">{t('t_hint')}</li>
                </ul>
              </Panel>
            </>
          )}
        </div>
      </main>

      {/* Drawer ya duka */}
      {drawerShop && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm" onClick={() => setDrawerId(null)} />
          <aside role="dialog" aria-modal="true" aria-labelledby="drawer-title" className="odl-slide absolute inset-y-0 right-0 flex w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl">
            <div className="flex items-start gap-3 border-b border-slate-100 p-5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-2xl" aria-hidden="true">
                {avatarFor(drawerShop.id)}
              </span>
              <div className="min-w-0 flex-1">
                <h2 id="drawer-title" className="truncate text-lg font-bold">{shopName(drawerShop)}</h2>
                <p className="truncate text-xs text-slate-500">{drawerShop.owner_email || '-'} · {drawerShop.phone || '-'}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <StatusBadge status={drawerShop.status} />
                  <HealthBadge health={drawerShop.health} t={t} />
                </div>
              </div>
              <button type="button" onClick={() => setDrawerId(null)} aria-label={t('d_close')} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500">
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-5">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-slate-50 p-3"><p className="text-slate-400">{t('d_orders')}</p><p className="mt-1 text-lg font-bold">{drawerShop.orders_count}</p></div>
                <div className="rounded-xl bg-slate-50 p-3"><p className="text-slate-400">{t('d_products')}</p><p className="mt-1 text-lg font-bold">{detail?.productsCount ?? '-'}</p></div>
                <div className="rounded-xl bg-slate-50 p-3"><p className="text-slate-400">{t('d_last')}</p><p className="mt-1 text-sm font-bold">{lastText(drawerShop).replace(/^[^:]+: /, '')}</p></div>
                <div className="rounded-xl bg-slate-50 p-3"><p className="text-slate-400">{t('d_plan')}</p><p className="mt-1 text-sm font-bold">{drawerShop.plan} · {drawerShop.expiry.label}</p></div>
              </div>

              <div className="space-y-2">
                <ShopActions shop={drawerShop} busy={busy} onToggle={toggleActive} onAction={act} onPay={openPay} t={t} />
                {waLink(drawerShop.phone, '') && (
                  <a href={waLink(drawerShop.phone, '')} target="_blank" rel="noopener noreferrer" className={`${btnBase} ${btnVariants.secondary}`}>
                    <Send size={14} />
                    {t('d_wa')}
                  </a>
                )}
              </div>

              <section>
                <h3 className="mb-2 flex items-center gap-2 text-sm font-bold"><StickyNote size={15} /> {t('d_notes')}</h3>
                <div className="flex gap-2">
                  <input
                    value={noteText}
                    maxLength={500}
                    onChange={(e) => setNoteText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && addNote()}
                    placeholder={t('d_note_ph')}
                    aria-label={t('d_notes')}
                    className={inputClass}
                  />
                  <ActionButton variant="primary" disabled={!noteText.trim()} loading={busy?.key === 'add_note'} onClick={addNote}>
                    {t('d_add')}
                  </ActionButton>
                </div>
                {detailLoading && !detail ? (
                  <p className="mt-3 text-xs text-slate-400">{t('d_loading')}</p>
                ) : (detail?.notes || []).length === 0 ? (
                  <p className="mt-3 text-xs text-slate-400">{t('d_no_notes')}</p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {detail.notes.map((n) => (
                      <li key={n.id} className="rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">
                        <p>{n.body}</p>
                        <p className="mt-1 opacity-70">{fmtDateTime(n.created_at, lang)} · {n.author}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section>
                <h3 className="mb-2 text-sm font-bold">{t('d_pay')}</h3>
                {(detail?.payments || []).length === 0 ? (
                  <p className="text-xs text-slate-400">{t('d_no_pay')}</p>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {detail.payments.map((p) => (
                      <li key={p.id} className="flex items-center justify-between gap-3 py-2 text-xs">
                        <div className="min-w-0">
                          <p className="font-semibold">{fmtDateTime(p.paid_at, lang)}</p>
                          <p className="truncate text-slate-400">{t(`pm_${p.method}`)}{p.reference ? ` · ${p.reference}` : ''}</p>
                        </div>
                        <p className="shrink-0 font-bold text-emerald-700">{fmtMoney(p.amount)}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section>
                <h3 className="mb-2 text-sm font-bold">{t('d_recent')}</h3>
                {(detail?.orders || []).length === 0 ? (
                  <p className="text-xs text-slate-400">{detailLoading && !detail ? t('d_loading') : t('d_no_orders')}</p>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {detail.orders.map((o) => (
                      <li key={o.id} className="flex items-center justify-between gap-3 py-2 text-xs">
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{o.customer_name || o.customer || o.buyer_name || '-'}</p>
                          <p className="text-slate-400">{fmtDateTime(o.created_at, lang)}</p>
                        </div>
                        <div className="shrink-0 text-right">
                          {o.total != null && <p className="font-bold">{fmtMoney(o.total)}</p>}
                          {o.status && <p className="text-slate-400">{o.status}</p>}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </aside>
        </div>
      )}

      {/* Modal ya kurekodi malipo */}
      {payShop && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setPayShop(null)
          }}
        >
          <div role="dialog" aria-modal="true" aria-labelledby="pay-title" className="odl-pop w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CreditCard size={23} />
            </div>
            <h2 id="pay-title" className="mt-5 text-xl font-bold">{t('p_title')}</h2>
            <p className="mt-1.5 text-sm leading-6 text-slate-500">{t('p_desc', { name: shopName(payShop) })}</p>

            <div className="mt-5 space-y-4">
              <div>
                <label htmlFor="pay-amount" className="mb-1.5 block text-sm font-semibold">{t('p_amount')}</label>
                <input id="pay-amount" inputMode="numeric" autoFocus value={payForm.amount} onChange={(e) => { setPayForm({ ...payForm, amount: e.target.value }); setPayError('') }} className={inputClass} placeholder="10000" />
              </div>
              <div>
                <label htmlFor="pay-method" className="mb-1.5 block text-sm font-semibold">{t('p_method')}</label>
                <select id="pay-method" value={payForm.method} onChange={(e) => setPayForm({ ...payForm, method: e.target.value })} className={inputClass}>
                  {['lipa_namba', 'cash', 'other'].map((m) => (
                    <option key={m} value={m}>{t(`pm_${m}`)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="pay-ref" className="mb-1.5 block text-sm font-semibold">{t('p_ref')}</label>
                <input id="pay-ref" maxLength={60} value={payForm.reference} onChange={(e) => setPayForm({ ...payForm, reference: e.target.value })} className={inputClass} />
              </div>
              <label className="flex items-center gap-2 text-sm font-medium">
                <input type="checkbox" checked={payForm.extend} onChange={(e) => setPayForm({ ...payForm, extend: e.target.checked })} className="h-4 w-4 accent-emerald-600" />
                {t('p_extend')}
              </label>
              {payError && <p role="alert" className="text-xs font-semibold text-red-600">{payError}</p>}
            </div>

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setPayShop(null)} className="odl-tap min-h-11 rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-600 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500">
                {t('m_cancel')}
              </button>
              <button type="button" onClick={submitPay} disabled={!!busy} className="odl-tap inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 disabled:opacity-50">
                {busy?.key === 'set_plan' && <Spinner />}
                {t('p_save')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal ya uthibitisho (washa/zima) */}
      {confirmShop && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setConfirmShop(null)
          }}
        >
          <div role="dialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-description" className="odl-pop w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${confirmShop.next ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
              <Power size={23} />
            </div>
            <h2 id="confirm-title" className="mt-5 text-xl font-bold">{confirmShop.title}</h2>
            <p id="confirm-description" className="mt-2 text-sm leading-6 text-slate-500">{confirmShop.description}</p>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button ref={cancelRef} type="button" onClick={() => setConfirmShop(null)} className="odl-tap min-h-11 rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-600 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500">
                {t('m_cancel')}
              </button>
              <button type="button" onClick={confirmToggle} className={`odl-tap min-h-11 rounded-xl px-5 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${confirmShop.next ? 'bg-emerald-600 hover:bg-emerald-700 focus-visible:ring-emerald-500' : 'bg-red-600 hover:bg-red-700 focus-visible:ring-red-500'}`}>
                {t(confirmShop.next ? 'm_yes_en' : 'm_yes_dis')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confetti */}
      {confetti.length > 0 && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[70] overflow-hidden">
          {confetti.map((p) => (
            <span key={p.id} className="odl-confetti" style={{ left: `${p.left}%`, fontSize: p.size, '--d': `${p.dur}s`, '--delay': `${p.delay}s` }}>
              {p.emoji}
            </span>
          ))}
        </div>
      )}

      {/* Toast */}
      <div aria-live="polite" aria-atomic="true" className="fixed bottom-5 right-4 z-[60] flex w-[calc(100%-2rem)] flex-col gap-2 sm:right-6 sm:w-auto">
        {toast && (
          <div key={toast.message} role={toast.type === 'error' ? 'alert' : 'status'} className={`odl-pop flex items-center gap-3 rounded-2xl border bg-white px-4 py-3 shadow-xl sm:min-w-80 ${toast.type === 'success' ? 'border-emerald-200' : 'border-red-200'}`}>
            {toast.type === 'success' ? <CheckCircle2 className="shrink-0 text-emerald-600" size={21} /> : <AlertCircle className="shrink-0 text-red-600" size={21} />}
            <p className="flex-1 text-sm font-medium text-slate-700">{toast.message}</p>
            <button type="button" onClick={() => setToast(null)} aria-label={t('x_close')} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100">
              <X size={17} />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
