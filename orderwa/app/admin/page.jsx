'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import SkeletonLoader from '../components/SkeletonLoader'
import {
  LayoutDashboard, Store, Bell, Link2, Settings, Menu, X, Search,
  CheckCircle2, AlertCircle, Power, Plus, CreditCard, ShoppingBag,
  Activity, Clock3, LogOut, Copy, Send, ExternalLink, UserPlus, CalendarX2, PackageOpen,
  Wallet, History, Download, Database, Eye, RefreshCw, TrendingDown, StickyNote, Target, MoreHorizontal, PanelLeftClose, PanelLeftOpen,
  Pencil, Trash2,
} from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { I18N, DEFAULT_TEMPLATES } from './i18n'

const DAY = 86400000
const TEMPLATE_KEY = 'odalink_admin_templates'
const LANG_KEY = 'odalink_admin_lang'
const THEME_KEY = 'odalink_admin_theme'
const GOAL_KEY = 'odalink_admin_goal'
const BACKUP_KEY = 'odalink_admin_backup'
const READ_ALERTS_KEY = 'odalink_admin_read_alerts'
const QUICK_LINKS_KEY = 'odalink_admin_quick_links'
const GOAL_DEFAULT = 100000
const EMPTY_EXTRA = { payments: [], audit: [], ordersByDay: [], shopsByWeek: [], lastOrder: {} }
const TEMPLATE_IDS = ['expiring', 'expired', 'welcome']

const NAV = [
  { id: 'overview', icon: LayoutDashboard },
  { id: 'shops', icon: Store },
  { id: 'payments', icon: Wallet },
  { id: 'subscription_payments', icon: CreditCard, label: 'Sub payments', href: '/dashboard/admin/subscription-payments' },
  { id: 'notifications', icon: Bell },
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
.odl-root{
  --odl-accent:#2563eb;
  --odl-accent-dark:#1d4ed8;
  --odl-navy:#172554;
  background:#f4f6f8!important;
  color:#172033;
  font-feature-settings:"cv02","cv03","cv04","cv11";
}
.odl-root>aside.fixed{width:248px!important;border-right:1px solid #e5e9ef!important;box-shadow:0 1px 0 rgba(15,23,42,.02)}
.odl-root>aside.fixed+*{}
.odl-root.lg\\:pl-64{padding-left:248px!important}
.odl-root>header{height:72px!important;border-bottom:1px solid #e5e9ef!important;background:rgba(255,255,255,.96)!important;box-shadow:0 1px 3px rgba(15,23,42,.03)}
.odl-root>header h1{font-size:17px!important;letter-spacing:-.01em}
.odl-root>main{max-width:1440px!important;padding-top:24px!important;padding-bottom:40px!important}
.odl-root aside>div,.odl-root aside nav{background:#fff!important}
.odl-root aside nav{padding:14px 12px!important}
.odl-root aside nav button{height:44px;border-radius:8px!important;font-size:13px!important}
.odl-root aside nav button.bg-emerald-600{background:#eff6ff!important;color:#1d4ed8!important;box-shadow:inset 3px 0 0 #2563eb}
.odl-root aside nav button.bg-emerald-600 svg{color:#2563eb}
.odl-root main>div>section.odl-item.relative{min-height:150px;border:1px solid #1e3a8a!important;border-radius:14px!important;background:linear-gradient(135deg,#172554 0%,#1e3a8a 65%,#1d4ed8 100%)!important;box-shadow:0 10px 30px rgba(30,58,138,.12)!important}
.odl-root main>div>section.odl-item.relative>span{display:none!important}
.odl-root main>div>section.odl-item.relative p{color:#fff!important}
.odl-root main>div>section.odl-item.relative span.inline-flex{border:1px solid rgba(255,255,255,.18)!important;border-radius:7px!important;background:rgba(255,255,255,.10)!important}
.odl-root .odl-item.odl-lift{border-radius:12px!important;border:1px solid #e3e7ed!important;box-shadow:0 1px 2px rgba(15,23,42,.04)!important;padding:20px!important}
.odl-root .odl-item.odl-lift:hover{transform:translateY(-2px)!important;box-shadow:0 8px 22px rgba(15,23,42,.07)!important}
.odl-root .odl-item.odl-lift>div>div{background:#eff6ff!important;border-radius:9px!important;color:#2563eb!important;box-shadow:none!important}
.odl-root .odl-item.odl-lift p.text-3xl{font-size:30px!important;letter-spacing:-.04em!important}
.odl-root section.overflow-hidden.rounded-2xl{border-radius:12px!important;border-color:#e3e7ed!important;box-shadow:0 1px 2px rgba(15,23,42,.04)!important}
.odl-root section.overflow-hidden.rounded-2xl>div:first-child{background:#fff;border-bottom:1px solid #edf0f4!important;padding:16px 20px!important}
.odl-root section.overflow-hidden.rounded-2xl>div:first-child h2{font-size:14px!important;letter-spacing:-.01em!important}
.odl-root section.overflow-hidden.rounded-2xl table th{height:44px;background:#f8fafc!important;color:#64748b!important;font-size:11px!important;text-transform:uppercase;letter-spacing:.04em}
.odl-root section.overflow-hidden.rounded-2xl table td{border-bottom-color:#edf0f4!important}
.odl-root section.overflow-hidden.rounded-2xl table tbody tr:hover{background:#f8fafc!important}
.odl-root button.bg-emerald-600{border-color:#2563eb!important;background:#2563eb!important}
.odl-root button.bg-emerald-600:hover{background:#1d4ed8!important}
.odl-root .text-emerald-600,.odl-root .text-emerald-700{color:#2563eb!important}
.odl-root .bg-emerald-50{background:#eff6ff!important}
.odl-root .bg-emerald-100{background:#dbeafe!important}
.odl-root .focus\\:ring-emerald-500:focus,.odl-root .focus-visible\\:ring-emerald-500:focus-visible{--tw-ring-color:#3b82f6!important}
.odl-root input:focus,.odl-root select:focus{border-color:#93c5fd!important;box-shadow:0 0 0 3px rgba(59,130,246,.12)!important}
.odl-root .rounded-3xl{border-radius:14px!important}
.odl-root .odl-bar.bg-emerald-500{background:#2563eb!important}
.odl-root .odl-bar.bg-violet-500{background:#64748b!important}
.odl-root .odl-row:hover{background:#f8fafc!important}
.odl-root .odl-avatar{border-radius:8px!important}
.odl-dark{background:#0f172a!important}
.odl-dark aside.fixed,.odl-dark aside>div,.odl-dark aside nav,.odl-dark>header{background:#111827!important;border-color:#24324a!important}
.odl-dark section.overflow-hidden.rounded-2xl,.odl-dark .odl-item.odl-lift{background:#111827!important;border-color:#24324a!important}
.odl-dark section.overflow-hidden.rounded-2xl>div:first-child{background:#111827!important;border-color:#24324a!important}
.odl-root{
  background:
    radial-gradient(circle at 82% 8%,rgba(99,102,241,.10),transparent 18rem),
    radial-gradient(circle at 20% 100%,rgba(16,185,129,.06),transparent 24rem),
    #090d18!important;
  color:#edf2f7!important;
}
.odl-root>aside.fixed,
.odl-root aside>div,
.odl-root aside nav,
.odl-root>header{
  background:#0d1321!important;
  border-color:#1c2638!important;
}
.odl-root>header{
  height:68px!important;
  box-shadow:0 8px 28px rgba(0,0,0,.12)!important;
  backdrop-filter:blur(18px)!important;
}
.odl-root>header h1{color:#f8fafc!important;font-size:15px!important}
.odl-root aside nav button{
  height:43px!important;margin:2px 0;border:1px solid transparent!important;
  color:#8090a8!important;border-radius:9px!important;
  transition:all .18s ease!important;
}
.odl-root aside nav button:hover{background:#131d2e!important;color:#dbe7f8!important;border-color:#26344b!important}
.odl-root aside nav button.bg-emerald-600{
  background:linear-gradient(90deg,rgba(96,165,250,.16),rgba(96,165,250,.06))!important;
  color:#93c5fd!important;border-color:rgba(96,165,250,.16)!important;
  box-shadow:inset 2px 0 0 #60a5fa!important;
}
.odl-root aside nav button.bg-emerald-600 svg{color:#93c5fd!important}
.odl-root main{max-width:1380px!important}
.odl-root main>div>section.odl-item.relative{
  min-height:164px!important;
  border:1px solid rgba(129,140,248,.20)!important;
  border-radius:16px!important;
  background:
    linear-gradient(120deg,rgba(99,102,241,.92),rgba(79,70,229,.88) 48%,rgba(14,165,233,.78))!important;
  box-shadow:0 18px 45px rgba(4,8,20,.28)!important;
}
.odl-root main>div>section.odl-item.relative p:first-of-child,
.odl-root main>div>section.odl-item.relative p{color:#fff!important;text-shadow:0 1px 14px rgba(15,23,42,.18)}
.odl-root main>div>section.odl-item.relative span.inline-flex{
  border:1px solid rgba(255,255,255,.18)!important;border-radius:8px!important;
  background:rgba(8,15,32,.18)!important;
}
.odl-root .odl-item.odl-lift{
  position:relative!important;overflow:hidden;border:1px solid #202b3d!important;
  border-radius:14px!important;background:#111827!important;
  box-shadow:0 10px 30px rgba(0,0,0,.12)!important;padding:18px!important;
}
.odl-root .odl-item.odl-lift:before{content:"";position:absolute;left:0;top:0;bottom:0;width:2px;background:#64748b}
.odl-root .odl-item.odl-lift:nth-of-type(1):before{background:#60a5fa}
.odl-root .odl-item.odl-lift:nth-of-type(2):before{background:#34d399}
.odl-root .odl-item.odl-lift:nth-of-type(3):before{background:#a78bfa}
.odl-root .odl-item.odl-lift:nth-of-type(4):before{background:#fb923c}
.odl-root .odl-item.odl-lift>div>div{
  background:#1a2435!important;border:1px solid #29374d!important;
  color:#a5b4fc!important;border-radius:10px!important;
}
.odl-root .odl-item.odl-lift p.text-sm,.odl-root .odl-item.odl-lift p.text-xs{color:#8e9db4!important}
.odl-root .odl-item.odl-lift p.text-3xl{color:#f8fafc!important;font-size:32px!important}
.odl-root section.overflow-hidden.rounded-2xl{
  border:1px solid #202b3d!important;border-radius:14px!important;
  background:#111827!important;box-shadow:0 10px 30px rgba(0,0,0,.10)!important;
}
.odl-root section.overflow-hidden.rounded-2xl>div:first-child{
  background:#111827!important;border-bottom:1px solid #202b3d!important;padding:15px 18px!important;
}
.odl-root section.overflow-hidden.rounded-2xl>div:first-child h2{color:#e8eef7!important;font-size:14px!important}
.odl-root section.overflow-hidden.rounded-2xl>div:first-child p{color:#8391a7!important}
.odl-root section.overflow-hidden.rounded-2xl table th{
  height:42px!important;background:#0d1321!important;color:#718096!important;
  border-bottom:1px solid #202b3d!important;
}
.odl-root section.overflow-hidden.rounded-2xl table td{border-bottom:1px solid #1d2838!important;color:#cbd5e1!important}
.odl-root section.overflow-hidden.rounded-2xl table tbody tr:hover{background:#151e2e!important}
.odl-root .odl-row:hover{background:#151e2e!important}
.odl-root .odl-avatar{background:#1a2435!important;border:1px solid #29374d!important;border-radius:9px!important}
.odl-root .bg-slate-50,.odl-root .bg-slate-100{background:#172033!important}
.odl-root .bg-white{background:#111827!important}
.odl-root .text-slate-900,.odl-root .text-slate-800{color:#edf2f7!important}
.odl-root .text-slate-700,.odl-root .text-slate-600,.odl-root .text-slate-500,.odl-root .text-slate-400{color:#8e9db4!important}
.odl-root .border-slate-100,.odl-root .border-slate-200,.odl-root .divide-slate-100>*+*{border-color:#202b3d!important}
.odl-root .border-slate-200:where(input),.odl-root input,.odl-root select{background:#0d1321!important;border-color:#26344a!important;color:#dce6f5!important}
.odl-root input::placeholder{color:#65748a!important}
.odl-root button.bg-emerald-600{border:1px solid #4f46e5!important;background:#4f46e5!important}
.odl-root button.bg-emerald-600:hover{background:#4338ca!important}
.odl-root .odl-bar.bg-emerald-500{background:linear-gradient(180deg,#818cf8,#4f46e5)!important}
.odl-root .odl-bar.bg-violet-500{background:linear-gradient(180deg,#38bdf8,#0284c7)!important}
.odl-root .odl-bar.bg-slate-200{background:#1f2a3d!important}
.odl-root .text-emerald-600,.odl-root .text-emerald-700{color:#a5b4fc!important}
.odl-root .bg-emerald-50,.odl-root .bg-emerald-100{background:#17203a!important}
@media (max-width:1023px){
.odl-root.lg\\:pl-64{padding-left:0!important}
.odl-root>header{height:64px!important;padding-left:12px!important;padding-right:12px!important}
.odl-root>main{padding:16px 12px 32px!important}
.odl-root main>div>section.odl-item.relative{min-height:132px;padding:20px!important}
}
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

/* AppDashboard-inspired operating workspace */
.odl-root{
  --ad-bg:#050505;
  --ad-sidebar:#090909;
  --ad-header:#090909;
  --ad-panel:#111111;
  --ad-panel-soft:#171717;
  --ad-line:#292929;
  --ad-muted:#9a9a9a;
  --ad-blue:#b5b5b5;
  background:var(--ad-bg)!important;
  color:#edf4ff!important;
  color-scheme:dark;
  font-family:var(--font-manrope),'Segoe UI',sans-serif!important;
}
.odl-root>aside.fixed{width:268px!important;border-right:1px solid var(--ad-line)!important;background:var(--ad-sidebar)!important}
.odl-root.lg\\:pl-64{padding-left:268px!important}
.odl-root>aside.fixed>div,.odl-root aside nav{background:var(--ad-sidebar)!important}
.odl-root aside nav{padding:18px 14px!important}
.odl-root aside nav button{
  height:48px!important;margin:1px 0;border:1px solid transparent!important;border-radius:9px!important;
  padding:0 14px!important;color:#99a9bf!important;font-size:13px!important;
}
.odl-root aside nav button:hover{background:#18253a!important;border-color:#293a55!important;color:#dde8f7!important}
.odl-root aside nav button.bg-emerald-600{
  background:#17243a!important;border-color:#2a3a55!important;color:#87aaff!important;
  box-shadow:inset 3px 0 0 var(--ad-blue)!important;
}
.odl-root aside nav button.bg-emerald-600 svg{color:#87aaff!important}
.odl-root>header{
  height:72px!important;border-bottom:1px solid var(--ad-line)!important;
  background:rgba(15,26,43,.97)!important;padding:0 24px!important;
  box-shadow:0 8px 24px rgba(2,6,23,.14)!important;
}
.odl-root>header h1{color:#f7faff!important;font-size:15px!important;font-weight:800!important}
.odl-root>header button,.odl-root>header [role=group]{border-color:var(--ad-line)!important;color:#9babc1!important}
.odl-root>header [role=group]{border-radius:9px!important;background:#10192a!important}
.odl-root>main{max-width:1420px!important;padding:34px 28px 48px!important}
.odl-root main>div>section.odl-item.relative{
  min-height:178px!important;border:1px solid #29405f!important;border-radius:14px!important;
  background:linear-gradient(135deg,#18284b 0%,#16253f 62%,#18233a 100%)!important;
  box-shadow:0 20px 44px rgba(2,6,23,.16)!important;padding:34px 36px!important;
}
.odl-root main>div>section.odl-item.relative:before{
  content:'COMMAND CENTER';display:block;margin-bottom:12px;
  color:#7ca8ff!important;font-size:12px;font-weight:800;letter-spacing:.12em;
}
.odl-root main>div>section.odl-item.relative>span{display:none!important}
.odl-root main>div>section.odl-item.relative p.text-2xl{
  color:#f7faff!important;font-size:42px!important;line-height:1.05!important;
  font-weight:800!important;letter-spacing:-.035em!important;
}
.odl-root main>div>section.odl-item.relative p.mt-2{
  max-width:720px;color:#a7b4c8!important;font-size:16px!important;line-height:1.55!important;
}
.odl-root main>div>section.odl-item.relative .odl-wave{display:none!important}
.odl-root main>div>section.odl-item.relative span.inline-flex{
  border:0!important;border-radius:7px!important;background:#1d3159!important;
  color:#b9c8df!important;padding:8px 10px!important;
}
.odl-root .odl-item.odl-lift{
  border:1px solid var(--ad-line)!important;border-radius:12px!important;
  background:linear-gradient(145deg,#15243a,#111d30)!important;
  box-shadow:0 14px 34px rgba(2,6,23,.10)!important;padding:20px!important;
}
.odl-root .odl-item.odl-lift:hover{transform:translateY(-3px)!important;box-shadow:0 18px 38px rgba(2,6,23,.18)!important}
.odl-root .odl-item.odl-lift>div>div{
  width:44px!important;height:44px!important;border-radius:11px!important;
  background:#18283f!important;border:1px solid #2a3b56!important;box-shadow:none!important;color:#75a2ff!important;
}
.odl-root .odl-item.odl-lift p.text-sm{color:#98a7bc!important;font-size:13px!important;font-weight:700!important}
.odl-root .odl-item.odl-lift p.text-xs{color:#75859c!important}
.odl-root .odl-item.odl-lift p.text-3xl{color:#f7faff!important;font-size:30px!important;line-height:1!important;letter-spacing:-.025em!important}
.odl-root section.overflow-hidden.rounded-2xl{
  border:1px solid var(--ad-line)!important;border-radius:13px!important;
  background:var(--ad-panel)!important;box-shadow:0 10px 30px rgba(2,6,23,.10)!important;
}
.odl-root section.overflow-hidden.rounded-2xl>div:first-child{
  min-height:72px;background:transparent!important;border-bottom:1px solid var(--ad-line)!important;padding:16px 20px!important;
}
.odl-root section.overflow-hidden.rounded-2xl>div:first-child h2{color:#edf4ff!important;font-size:14px!important;font-weight:800!important}
.odl-root section.overflow-hidden.rounded-2xl>div:first-child p{color:#8292a8!important}
.odl-root section.overflow-hidden.rounded-2xl table th{
  height:48px!important;background:#0f1a2b!important;color:#7f8fa6!important;
  border-bottom:1px solid var(--ad-line)!important;text-transform:uppercase;font-size:10px!important;letter-spacing:.055em;
}
.odl-root section.overflow-hidden.rounded-2xl table td{border-bottom:1px solid #1d2b40!important;color:#c9d5e6!important}
.odl-root section.overflow-hidden.rounded-2xl table tbody tr:hover{background:#16243a!important}
.odl-root .odl-row:hover{background:#16243a!important}
.odl-root .odl-avatar{background:#1b2a42!important;border:1px solid #2a3b56!important;border-radius:9px!important}
.odl-root .bg-slate-50,.odl-root .bg-slate-100{background:#17243a!important}
.odl-root .bg-white{background:var(--ad-panel)!important}
.odl-root .text-slate-900,.odl-root .text-slate-800{color:#edf4ff!important}
.odl-root .text-slate-700,.odl-root .text-slate-600,.odl-root .text-slate-500,.odl-root .text-slate-400{color:#91a0b6!important}
.odl-root .border-slate-100,.odl-root .border-slate-200,.odl-root .divide-slate-100>*+*{border-color:var(--ad-line)!important}
.odl-root input,.odl-root select{background:#0f1929!important;border-color:#2a3a55!important;color:#dfe9f7!important}
.odl-root input::placeholder{color:#718097!important}
.odl-root input:focus,.odl-root select:focus{border-color:#6b94ef!important;box-shadow:0 0 0 3px rgba(91,140,255,.12)!important}
.odl-root button.bg-emerald-600{border-color:#638df8!important;background:#638df8!important;color:#fff!important}
.odl-root button.bg-emerald-600:hover{background:#527deb!important}
.odl-root .text-emerald-600,.odl-root .text-emerald-700{color:#82a9ff!important}
.odl-root .bg-emerald-50,.odl-root .bg-emerald-100{background:#17243a!important}
.odl-root .odl-bar.bg-emerald-500{background:linear-gradient(180deg,#7aa4ff,#4f80ed)!important}
.odl-root .odl-bar.bg-violet-500{background:linear-gradient(180deg,#9b8cff,#7865e8)!important}
.odl-root .odl-bar.bg-slate-200{background:#1e2d43!important}
.odl-root .bg-red-50,.odl-root .bg-amber-50,.odl-root .bg-blue-50,.odl-root .bg-violet-50{background:#17243a!important}
.odl-root button.border-slate-600,
.odl-root .border-slate-600{border-color:#26364e!important}
.odl-root section.overflow-hidden.rounded-2xl ul.divide-y{
  background:#111e32!important;
  padding:10px!important;
}
.odl-root section.overflow-hidden.rounded-2xl ul.divide-y>li{
  border:1px solid #26364e!important;
  border-radius:10px!important;
  background:#17243a!important;
  overflow:hidden;
  margin-bottom:8px;
}
.odl-root section.overflow-hidden.rounded-2xl ul.divide-y>li:last-child{margin-bottom:0}
.odl-root section.overflow-hidden.rounded-2xl ul.divide-y>li>button{
  background:#17243a!important;
  color:#edf4ff!important;
  min-height:64px;
}
.odl-root section.overflow-hidden.rounded-2xl ul.divide-y>li>button:hover{background:#1b2a42!important}
.odl-root section.overflow-hidden.rounded-2xl ul.divide-y>li>button p,
.odl-root section.overflow-hidden.rounded-2xl ul.divide-y>li>button span{
  color:#edf4ff!important;
}
.odl-root section.overflow-hidden.rounded-2xl ul.divide-y>li>button p.text-xs,
.odl-root section.overflow-hidden.rounded-2xl ul.divide-y>li>button p.text-slate-500{
  color:#91a2ba!important;
}
.odl-root section.overflow-hidden.rounded-2xl ul.divide-y>li>button .bg-slate-100,
.odl-root section.overflow-hidden.rounded-2xl ul.divide-y>li>button .bg-slate-50{
  background:#26364e!important;
  color:#edf4ff!important;
}
@media (max-width:1023px){
.odl-root.lg\\:pl-64{padding-left:0!important}
.odl-root>header{height:64px!important;padding:0 12px!important}
.odl-root>header h1{font-size:14px!important}
.odl-root>main{padding:18px 12px 32px!important}
.odl-root main>div>section.odl-item.relative{min-height:150px!important;padding:24px 20px!important}
.odl-root main>div>section.odl-item.relative p.text-2xl{font-size:30px!important}
.odl-root main>div>section.odl-item.relative p.mt-2{font-size:13px!important}
}

/* Compact sidebar rail */
.odl-sidebar-collapsed>aside.fixed{width:72px!important}
.odl-sidebar-collapsed.lg\\:pl-64{padding-left:72px!important}
.odl-sidebar-collapsed>aside.fixed .odl-sidebar-label,
.odl-sidebar-collapsed>aside.fixed .odl-nav-label,
.odl-sidebar-collapsed>aside.fixed .odl-nav-badge,
.odl-sidebar-collapsed>aside.fixed>div>div:last-child{display:none!important}
.odl-sidebar-collapsed>aside.fixed>div>div:first-child{justify-content:center!important;padding-left:8px!important;padding-right:8px!important}
.odl-sidebar-collapsed>aside.fixed>div>div:first-child{
  height:72px!important;
  flex-direction:row!important;
  justify-content:center!important;
  align-items:center!important;
  padding:0!important;
  border-bottom:1px solid var(--ad-line)!important;
}
.odl-sidebar-collapsed>aside.fixed>div>div:first-child>button[aria-label="OdaLink"]{
  display:flex!important;width:36px!important;height:36px!important;padding:4px!important;
  border:0!important;background:transparent!important;box-shadow:none!important;
}
.odl-sidebar-collapsed>aside.fixed>div>div:first-child>button[aria-label="OdaLink"] img{
  display:block!important;
  border-radius:10px!important;
  box-shadow:0 8px 18px rgba(99,141,248,.18)!important;
}
.odl-sidebar-collapsed>aside.fixed .odl-sidebar-toggle{
  display:none!important;
}
.odl-sidebar-collapsed>aside.fixed .odl-sidebar-toggle{margin:0!important}
.odl-sidebar-collapsed>aside.fixed nav{padding:18px 10px!important}
.odl-sidebar-collapsed>aside.fixed nav button{
  display:flex!important;
  width:52px!important;
  height:52px!important;
  min-height:52px!important;
  justify-content:center!important;
  align-items:center!important;
  padding:0!important;
  margin:2px 0!important;
  border-radius:10px!important;
  overflow:visible!important;
  color:#64748b!important;
}
.odl-sidebar-collapsed>aside.fixed nav button svg{
  display:block!important;
  width:21px!important;
  height:21px!important;
  flex:none!important;
  opacity:1!important;
  visibility:visible!important;
  color:currentColor!important;
  stroke-width:2!important;
}
.odl-sidebar-collapsed>aside.fixed nav button[aria-current="page"]{
  background:#eef1f4!important;
  color:#334155!important;
  border:1px solid #dde3e8!important;
  box-shadow:inset 3px 0 0 #94a3b8!important;
}
.odl-root:not(.odl-light).odl-sidebar-collapsed>aside.fixed nav button{
  color:#b0bac9!important;
}
.odl-root:not(.odl-light).odl-sidebar-collapsed>aside.fixed nav button[aria-current="page"]{
  background:#26364e!important;
  color:#f1f5f9!important;
  border-color:#26364e!important;
  box-shadow:inset 3px 0 0 #94a3b8!important;
}
.odl-sidebar-expanded>aside.fixed{width:268px!important}
.odl-sidebar-expanded.lg\\:pl-64{padding-left:268px!important}
.odl-sidebar-expanded>aside.fixed nav button{justify-content:flex-start!important}
.odl-sidebar-expanded>aside.fixed .odl-nav-label{display:inline!important}
.odl-sidebar-toggle{border:1px solid transparent!important}

/* Clean shop rows and action menus */
.odl-root section.overflow-hidden.rounded-2xl ul.divide-y>li{border:0!important}
.odl-shop-menu{
  background:#111e32!important;
  border-color:#26364e!important;
  box-shadow:0 18px 42px rgba(2,6,23,.42)!important;
}
.odl-shop-menu button,
.odl-shop-menu-item,
.odl-shop-menu-primary,
.odl-shop-menu-danger{
  display:flex;width:100%;height:38px;align-items:center;gap:9px;
  border:0;border-radius:8px;background:transparent;padding:0 10px;
  color:#dce7f7;font-size:12px;text-align:left;
}
.odl-shop-menu button:hover,
.odl-shop-menu-item:hover{background:#1b2a42!important}
.odl-shop-menu-primary{color:#93c5fd!important}
.odl-shop-menu-danger{color:#fca5a5!important}
.odl-shop-menu-primary:hover,.odl-shop-menu-danger:hover{background:#1b2a42!important}
.odl-root .odl-shop-menu-button,.odl-root .odl-shop-view{border-color:#26364e!important}

/* Remove white drawer and make it theme-native */
.odl-root [role="dialog"][aria-labelledby="drawer-title"]{
  background:#111e32!important;border-left:1px solid #26364e!important;color:#edf4ff!important;
}
.odl-root [role="dialog"][aria-labelledby="drawer-title"]>div:first-child{
  background:#111e32!important;border-bottom:0!important;
}
.odl-root [role="dialog"][aria-labelledby="drawer-title"] .bg-slate-50,
.odl-root [role="dialog"][aria-labelledby="drawer-title"] .bg-slate-100{
  background:#17243a!important;
}
.odl-root [role="dialog"][aria-labelledby="drawer-title"] .text-slate-500,
.odl-root [role="dialog"][aria-labelledby="drawer-title"] .text-slate-400{
  color:#91a2ba!important;
}
.odl-root [role="dialog"][aria-labelledby="drawer-title"] .text-slate-900,
.odl-root [role="dialog"][aria-labelledby="drawer-title"] h2,
.odl-root [role="dialog"][aria-labelledby="drawer-title"] p{
  color:#edf4ff!important;
}

/* Light theme */
.odl-root.odl-light{
  --ad-bg:#f4f7fb;
  --ad-sidebar:#ffffff;
  --ad-header:#ffffff;
  --ad-panel:#ffffff;
  --ad-panel-soft:#f8fafc;
  --ad-line:#dfe6ef;
  --ad-muted:#64748b;
  background:var(--ad-bg)!important;
  color:#172033!important;
  color-scheme:light;
}
.odl-root.odl-light>aside.fixed,.odl-root.odl-light>aside.fixed>div,.odl-root.odl-light aside nav,
.odl-root.odl-light>header{background:#fff!important;border-color:#e2e8f0!important}
.odl-root.odl-light>header h1,.odl-root.odl-light .text-slate-900,.odl-root.odl-light .text-slate-800{color:#172033!important}
.odl-root.odl-light section.overflow-hidden.rounded-2xl,.odl-root.odl-light .odl-item.odl-lift{
  background:#fff!important;border-color:#e2e8f0!important;
}
.odl-root.odl-light section.overflow-hidden.rounded-2xl>div:first-child{background:#fff!important;border-color:#edf2f7!important}
.odl-root.odl-light .text-slate-700,.odl-root.odl-light .text-slate-600,.odl-root.odl-light .text-slate-500,.odl-root.odl-light .text-slate-400{color:#64748b!important}
.odl-root.odl-light section.overflow-hidden.rounded-2xl ul.divide-y{background:#fff!important}
.odl-root.odl-light section.overflow-hidden.rounded-2xl ul.divide-y>li,
.odl-root.odl-light section.overflow-hidden.rounded-2xl ul.divide-y>li>button{background:#fff!important}
.odl-root.odl-light section.overflow-hidden.rounded-2xl ul.divide-y>li>button p,
.odl-root.odl-light section.overflow-hidden.rounded-2xl ul.divide-y>li>button span{color:#172033!important}
.odl-root.odl-light section.overflow-hidden.rounded-2xl ul.divide-y>li>button p.text-xs,
.odl-root.odl-light section.overflow-hidden.rounded-2xl ul.divide-y>li>button p.text-slate-500{color:#64748b!important}
.odl-root.odl-light [role="dialog"][aria-labelledby="drawer-title"]{background:#fff!important;border-left:1px solid #e2e8f0!important;color:#172033!important}
.odl-root.odl-light [role="dialog"][aria-labelledby="drawer-title"]>div:first-child{background:#fff!important}
.odl-root.odl-light [role="dialog"][aria-labelledby="drawer-title"] h2,
.odl-root.odl-light [role="dialog"][aria-labelledby="drawer-title"] p{color:#172033!important}
.odl-root.odl-light .odl-shop-menu{background:#fff!important;border-color:#dfe6ef!important}
.odl-root.odl-light .odl-shop-menu button{color:#334155!important}
.odl-root.odl-light .odl-shop-menu button:hover{background:#f1f5f9!important}
.odl-status-active{background:#ecfdf5!important;color:#047857!important;border:1px solid #a7f3d0!important;box-shadow:none!important}
.odl-status-disabled{background:#fef2f2!important;color:#b91c1c!important;border:1px solid #fecaca!important;box-shadow:none!important}
.odl-status-expired{background:#fff1f2!important;color:#be123c!important;border:1px solid #fecdd3!important;box-shadow:none!important}
.odl-status-expiring{background:#fffbeb!important;color:#b45309!important;border:1px solid #fde68a!important;box-shadow:none!important}
.odl-root.odl-light section.overflow-hidden.rounded-2xl table td,
.odl-root.odl-light section.overflow-hidden.rounded-2xl table td p{
  color:#334155!important;
}
.odl-root.odl-light section.overflow-hidden.rounded-2xl table th{background:#f1f5f9!important;color:#64748b!important;border-color:#e2e8f0!important}
.odl-root.odl-light section.overflow-hidden.rounded-2xl table tbody tr:hover{background:#f1f5f9!important}
.odl-root:not(.odl-light) .odl-status-active{background:rgba(16,185,129,.14)!important;color:#6ee7b7!important;border-color:rgba(52,211,153,.28)!important}
.odl-root:not(.odl-light) .odl-status-disabled{background:rgba(239,68,68,.13)!important;color:#fca5a5!important;border-color:rgba(248,113,113,.25)!important}
.odl-root:not(.odl-light) .odl-status-expired{background:rgba(244,63,94,.13)!important;color:#fda4af!important;border-color:rgba(251,113,133,.25)!important}
.odl-root:not(.odl-light) .odl-status-expiring{background:rgba(245,158,11,.14)!important;color:#fcd34d!important;border-color:rgba(251,191,36,.28)!important}
.odl-root aside nav button:hover,
.odl-root aside nav button[aria-current="page"]:not(.odl-tap){
  background:#eef1f4!important;
  border-color:#e1e5e9!important;
  color:#475569!important;
  box-shadow:none!important;
}
.odl-root:not(.odl-light) aside nav button:hover,
.odl-root:not(.odl-light) aside nav button[aria-current="page"]{
  background:#26364e!important;
  border-color:#26364e!important;
  color:#e9eef6!important;
  box-shadow:inset 3px 0 0 #b6bcc5!important;
}
.odl-root aside nav button:focus-visible{
  background:#eef1f4!important;
  border-color:#dfe5ec!important;
  color:#475569!important;
  box-shadow:0 0 0 2px #cbd5e1!important;
}
.odl-root:not(.odl-light) aside nav button:focus-visible{
  background:#26364e!important;
  border-color:#9aa4b2!important;
  color:#f1f5f9!important;
  box-shadow:0 0 0 2px #4b5563!important;
}
.odl-root .odl-link-action:hover{background:#eef1f4!important;border-color:#e1e5e9!important;color:#475569!important}
.odl-root .odl-link-editor .odl-tap,
.odl-root .odl-link-editor input{border-color:#dfe5ec!important}
.odl-root section.overflow-hidden.rounded-2xl>div:first-child h2,
.odl-root section.overflow-hidden.rounded-2xl>div:first-child p{
  opacity:1!important;
}
.odl-root .odl-item.odl-lift.odl-link-card,
.odl-root [data-quick-link]{border:0!important;box-shadow:none!important}
.odl-root [data-quick-link]:before{display:none!important}
.odl-root .odl-item.odl-lift:hover,
.odl-root button:hover,
.odl-root a:hover,
.odl-root tr:hover,
.odl-root li:hover{
  transition:background-color .16s ease,border-color .16s ease,color .16s ease!important;
}
.odl-root aside nav button:hover,
.odl-root>header button:hover,
.odl-root section.overflow-hidden.rounded-2xl ul.divide-y>li>button:hover,
.odl-root section.overflow-hidden.rounded-2xl table tbody tr:hover,
.odl-root .odl-row:hover,
.odl-root .odl-item.odl-lift:hover,
.odl-root .odl-link-action:hover,
.odl-root .odl-shop-menu button:hover{
  background:#26364e!important;
  border-color:#26364e!important;
  color:#edf4ff!important;
}
.odl-root.odl-light aside nav button:hover,
.odl-root.odl-light>header button:hover,
.odl-root.odl-light section.overflow-hidden.rounded-2xl ul.divide-y>li>button:hover,
.odl-root.odl-light section.overflow-hidden.rounded-2xl table tbody tr:hover,
.odl-root.odl-light .odl-row:hover,
.odl-root.odl-light .odl-item.odl-lift:hover,
.odl-root.odl-light .odl-link-action:hover,
.odl-root.odl-light .odl-shop-menu button:hover{
  background:#eef1f4!important;
  border-color:#dfe5ec!important;
  color:#334155!important;
}
.odl-root .odl-link-action{border:1px solid transparent!important}
.odl-root .odl-link-editor{
  background:#111e32!important;
  border-color:#26364e!important;
  color:#edf4ff!important;
}
.odl-root.odl-light .odl-link-editor{
  background:#fff!important;
  border-color:#dfe6ef!important;
  color:#172033!important;
}
.odl-root .odl-link-editor{
  max-width:460px!important;
  border-radius:18px!important;
  padding:22px!important;
  border:1px solid #334155!important;
  background:#111827!important;
  box-shadow:0 24px 80px rgba(2,6,23,.55)!important;
  animation:odl-pop .18s ease-out both;
}
.odl-root.odl-light .odl-link-editor{
  border-color:#dfe6ef!important;
  background:#fff!important;
  box-shadow:0 24px 70px rgba(15,23,42,.18)!important;
}
.odl-root .odl-link-editor .odl-field-label{color:#94a3b8!important}
.odl-root.odl-light .odl-link-editor .odl-field-label{color:#475569!important}
.odl-root .odl-link-field{
  height:48px!important;
  border-width:1px!important;
  border-radius:11px!important;
  background:#1f2937!important;
  border-color:#374151!important;
  color:#f8fafc!important;
  font-size:14px!important;
}
.odl-root.odl-light .odl-link-field{
  background:#f8fafc!important;
  border-color:#dfe6ef!important;
  color:#172033!important;
}
.odl-root .odl-link-field::placeholder{color:#64748b!important}
.odl-root .odl-link-field:focus{
  border-color:#94a3b8!important;
  box-shadow:0 0 0 3px rgba(148,163,184,.14)!important;
}
.odl-root .odl-link-modal-close{
  border:1px solid #334155!important;
  background:#1f2937!important;
  color:#94a3b8!important;
}
.odl-root .odl-link-modal-close:hover{
  background:#334155!important;
  color:#fff!important;
}
.odl-root.odl-light .odl-link-modal-close{
  border-color:#dfe6ef!important;
  background:#f8fafc!important;
  color:#64748b!important;
}

/* Final premium pass: consistent surfaces, controls, states and motion */
.odl-root{
  letter-spacing:-.006em;
  isolation:isolate;
}
.odl-root>aside.fixed{box-shadow:18px 0 50px rgba(2,8,23,.10)!important}
.odl-root>header{backdrop-filter:blur(18px)!important}
.odl-root>header button,
.odl-root>header [role=group]{border-radius:10px!important}
.odl-root>main{scroll-behavior:smooth}
.odl-root>main .odl-view{max-width:1320px;margin:0 auto}
.odl-root section.overflow-hidden.rounded-2xl,
.odl-root .odl-item.odl-lift,
.odl-root [role="dialog"]{box-shadow:0 14px 34px rgba(2,8,23,.12)!important}
.odl-root section.overflow-hidden.rounded-2xl{backdrop-filter:blur(12px)}
.odl-root section.overflow-hidden.rounded-2xl>div:first-child{
  min-height:68px!important;
  padding:14px 18px!important;
}
.odl-root section.overflow-hidden.rounded-2xl>div:first-child h2{
  font-size:15px!important;
  line-height:1.25!important;
}
.odl-root section.overflow-hidden.rounded-2xl>div:first-child p{
  font-size:12px!important;
  line-height:1.45!important;
}
.odl-root input,
.odl-root select,
.odl-root textarea{
  border-radius:10px!important;
  transition:border-color .16s ease,background .16s ease,box-shadow .16s ease!important;
}
.odl-root input:focus,
.odl-root select:focus,
.odl-root textarea:focus{
  outline:none!important;
  border-color:#94a3b8!important;
  box-shadow:0 0 0 3px rgba(148,163,184,.12)!important;
}
.odl-root button,
.odl-root a,
.odl-root [role="button"]{
  transition:background-color .16s ease,border-color .16s ease,color .16s ease,transform .16s ease,box-shadow .16s ease!important;
}
.odl-root button:active,
.odl-root a:active,
.odl-root [role="button"]:active{transform:translateY(1px)}
.odl-root button:focus-visible,
.odl-root a:focus-visible,
.odl-root [role="button"]:focus-visible{
  outline:none!important;
  box-shadow:0 0 0 2px #94a3b8!important;
}
.odl-root aside nav button{
  position:relative;
  border-radius:9px!important;
}
.odl-root aside nav button[aria-current="page"]{
  font-weight:760!important;
}
.odl-root aside nav button[aria-current="page"]:before{
  content:'';
  position:absolute;
  left:-14px;
  top:9px;
  bottom:9px;
  width:3px;
  border-radius:0 3px 3px 0;
  background:#64748b;
}
.odl-root aside nav button .odl-nav-badge{
  min-width:22px;
  text-align:center;
  background:#ef4444!important;
  color:#fff!important;
}
.odl-root .odl-item.odl-lift{
  min-height:118px;
}
.odl-root .odl-item.odl-lift p.text-3xl{
  margin-top:18px!important;
}
.odl-root table{border-collapse:separate;border-spacing:0}
.odl-root table th{
  font-weight:750!important;
  letter-spacing:.07em!important;
}
.odl-root table tbody tr{transition:background .16s ease,transform .16s ease}
.odl-root table tbody tr:hover td:first-child{border-left:2px solid #94a3b8!important}
.odl-root table tbody td:first-child{border-left:2px solid transparent!important}
.odl-root .odl-status-active,
.odl-root .odl-status-disabled,
.odl-root .odl-status-expired,
.odl-root .odl-status-expiring{
  border-radius:999px!important;
  border-width:1px!important;
  min-height:26px;
  padding:4px 9px!important;
  font-size:11px!important;
  font-weight:800!important;
  box-shadow:none!important;
}
.odl-root .odl-status-active{background:rgba(16,185,129,.14)!important;color:#5ee0ad!important;border-color:rgba(52,211,153,.24)!important}
.odl-root .odl-status-disabled{background:rgba(239,68,68,.13)!important;color:#f7a0a0!important;border-color:rgba(248,113,113,.24)!important}
.odl-root .odl-status-expired{background:rgba(244,63,94,.13)!important;color:#fda4af!important;border-color:rgba(251,113,133,.24)!important}
.odl-root .odl-status-expiring{background:rgba(245,158,11,.13)!important;color:#fbd17a!important;border-color:rgba(251,191,36,.24)!important}
.odl-root.odl-light .odl-status-active{background:#ecfdf5!important;color:#047857!important;border-color:#a7f3d0!important}
.odl-root.odl-light .odl-status-disabled{background:#fef2f2!important;color:#b91c1c!important;border-color:#fecaca!important}
.odl-root.odl-light .odl-status-expired{background:#fff1f2!important;color:#be123c!important;border-color:#fecdd3!important}
.odl-root.odl-light .odl-status-expiring{background:#fffbeb!important;color:#b45309!important;border-color:#fde68a!important}
.odl-root [data-quick-link],
.odl-root [data-quick-link] > a{
  border:0!important;
  box-shadow:none!important;
  background:transparent!important;
}
.odl-root [data-quick-link]{
  min-height:118px;
  border:1px solid var(--ad-line)!important;
  border-radius:12px!important;
  padding:16px!important;
  background:transparent!important;
}
.odl-root [data-quick-link]:hover{
  background:rgba(148,163,184,.12)!important;
  border-color:#b0bac7!important;
  transform:translateY(-2px)!important;
}
.odl-root .odl-link-action{
  border:1px solid var(--ad-line)!important;
  background:#26364e!important;
  color:#f1f5f9!important;
  box-shadow:0 4px 12px rgba(2,8,23,.10)!important;
}
.odl-root.odl-light .odl-link-action{
  background:#f8fafc!important;
  border-color:#dfe6ef!important;
  color:#475569!important;
}
.odl-root .odl-language-toggle{
  background:#26364e!important;
  border-color:#3a4658!important;
  color:#edf4ff!important;
  letter-spacing:.04em;
}
.odl-root.odl-light .odl-language-toggle{
  background:#f1f5f9!important;
  border-color:#dfe6ef!important;
  color:#334155!important;
}
.odl-root .odl-link-edit{
  width:42px!important;
  height:42px!important;
  background:#e8edf3!important;
  border:1px solid #cbd5e1!important;
  color:#64748b!important;
}
.odl-root .odl-link-delete{
  width:42px!important;
  height:42px!important;
  background:#fff1f2!important;
  border:1px solid #fecdd3!important;
  color:#e11d48!important;
}
.odl-root .odl-link-edit svg,
.odl-root .odl-link-delete svg{
  width:22px!important;
  height:22px!important;
  stroke-width:2.5!important;
}
.odl-root .odl-link-edit:hover{
  background:#94a3b8!important;
  border-color:#94a3b8!important;
  color:#fff!important;
}
.odl-root .odl-link-delete:hover{
  background:#ef4444!important;
  border-color:#ef4444!important;
  color:#fff!important;
}
.odl-root.odl-light .odl-link-edit{
  background:#f1f5f9!important;
  border-color:#dfe6ef!important;
  color:#64748b!important;
}
.odl-root.odl-light .odl-link-delete{
  background:#fff1f2!important;
  border-color:#fecdd3!important;
  color:#e11d48!important;
}
.odl-root:not(.odl-light) .odl-link-edit{
  background:#26364e!important;
  border-color:#46566d!important;
  color:#dbe7f7!important;
}
.odl-root:not(.odl-light) .odl-link-delete{
  background:#3a2730!important;
  border-color:#633a47!important;
  color:#fb7185!important;
}
.odl-root [data-quick-link] > a > div:first-child p:first-child{
  font-size:15px!important;
  font-weight:800!important;
  line-height:1.25!important;
}
.odl-root [data-quick-link] > a > div:first-child p:last-child{
  margin-top:5px!important;
  font-size:12px!important;
  line-height:1.45!important;
}
.odl-root [data-quick-link] > a > svg{
  width:18px!important;
  height:18px!important;
  color:#94a3b8!important;
}
.odl-root .odl-link-action svg{width:15px;height:15px;stroke-width:2}
.odl-root .odl-shop-menu{
  border-radius:12px!important;
  border:1px solid #3a4658!important;
  padding:6px!important;
}
.odl-root [role="dialog"][aria-labelledby="drawer-title"]{
  max-width:430px!important;
  border-left:1px solid var(--ad-line)!important;
  box-shadow:-24px 0 60px rgba(2,8,23,.28)!important;
}
.odl-root [role="dialog"][aria-labelledby="drawer-title"]>div:last-child::-webkit-scrollbar{width:6px}
.odl-root [role="dialog"][aria-labelledby="drawer-title"]>div:last-child::-webkit-scrollbar-thumb{background:#94a3b8;border-radius:999px}
.odl-root.odl-light [role="dialog"][aria-labelledby="drawer-title"]{box-shadow:-24px 0 60px rgba(15,23,42,.12)!important}
.odl-root .odl-empty,
.odl-root [data-empty-state]{border:1px dashed var(--ad-line)!important}
.odl-root.odl-light{--ad-blue:#5f76a7}
.odl-root.odl-light>header{box-shadow:0 8px 24px rgba(15,23,42,.05)!important}
.odl-root.odl-light aside nav button{color:#64748b!important}
.odl-root.odl-light aside nav button:hover,
.odl-root.odl-light aside nav button:focus-visible{background:#edf1f5!important;color:#334155!important;border-color:#e2e8f0!important}
.odl-root.odl-light aside nav button[aria-current="page"]{
  background:#edf1f5!important;
  color:#334155!important;
  border-color:#dde3e8!important;
  box-shadow:inset 3px 0 0 #94a3b8!important;
}
.odl-root.odl-light section.overflow-hidden.rounded-2xl,
.odl-root.odl-light .odl-item.odl-lift{
  box-shadow:0 10px 28px rgba(15,23,42,.055)!important;
}
.odl-root.odl-light table tbody tr:hover td:first-child{border-left:2px solid #94a3b8!important}
.odl-root.odl-light [role="dialog"][aria-labelledby="drawer-title"] input,
.odl-root.odl-light [role="dialog"][aria-labelledby="drawer-title"] select,
.odl-root.odl-light [role="dialog"][aria-labelledby="drawer-title"] textarea{
  background:#f8fafc!important;
  border-color:#dfe6ef!important;
  color:#334155!important;
}
.odl-root.odl-light .odl-shop-menu,
.odl-root.odl-light .odl-link-editor{box-shadow:0 18px 42px rgba(15,23,42,.12)!important}

@media (max-width:767px){
.odl-root>header{position:sticky!important}
.odl-root>header h1{max-width:95px!important}
.odl-root>header [role=group]{display:none!important}
.odl-root>main{padding:14px 10px 28px!important}
.odl-root section.overflow-hidden.rounded-2xl>div:first-child{align-items:flex-start!important}
.odl-root table{min-width:760px}
.odl-root .odl-item.odl-lift{min-height:108px}
.odl-root [role="dialog"][aria-labelledby="drawer-title"]{max-width:min(92vw,430px)!important}
.odl-sidebar-collapsed>aside.fixed,
.odl-sidebar-expanded>aside.fixed{display:none!important}
.odl-sidebar-collapsed.lg\\:pl-64,
.odl-sidebar-expanded.lg\\:pl-64{padding-left:0!important}
}

/* True full-black theme: no navy or light surfaces */
.odl-root.odl-dark{
  --ad-bg:#050505;
  --ad-sidebar:#080808;
  --ad-header:#080808;
  --ad-panel:#101010;
  --ad-panel-soft:#151515;
  --ad-line:#292929;
  --ad-muted:#9a9a9a;
  --ad-blue:#b3b3b3;
  background:#050505!important;
  color:#f5f5f5!important;
  color-scheme:dark;
}
.odl-root.odl-dark>aside.fixed,
.odl-root.odl-dark>aside.fixed>div,
.odl-root.odl-dark aside nav,
.odl-root.odl-dark>header{background:#080808!important;border-color:#292929!important}
.odl-root.odl-dark>header{box-shadow:0 8px 24px rgba(0,0,0,.45)!important}
.odl-root.odl-dark>main{background:#050505!important}
.odl-root.odl-dark section.overflow-hidden.rounded-2xl,
.odl-root.odl-dark .odl-item.odl-lift,
.odl-root.odl-dark [role="dialog"][aria-labelledby="drawer-title"]{
  background:#101010!important;
  border-color:#292929!important;
  box-shadow:0 14px 34px rgba(0,0,0,.28)!important;
}
.odl-root.odl-dark main>div>section.odl-item.relative{
  background:linear-gradient(135deg,#171717 0%,#101010 70%,#171717 100%)!important;
  border-color:#303030!important;
  box-shadow:0 20px 44px rgba(0,0,0,.35)!important;
}
.odl-root.odl-dark section.overflow-hidden.rounded-2xl>div:first-child,
.odl-root.odl-dark [role="dialog"][aria-labelledby="drawer-title"]>div:first-child{
  background:#101010!important;
  border-color:#292929!important;
}
.odl-root.odl-dark .bg-slate-50,
.odl-root.odl-dark .bg-slate-100,
.odl-root.odl-dark .bg-white{background:#151515!important}
.odl-root.odl-dark input,
.odl-root.odl-dark select,
.odl-root.odl-dark textarea{
  background:#151515!important;
  border-color:#333333!important;
  color:#f5f5f5!important;
}
.odl-root.odl-dark table th{background:#0b0b0b!important;color:#a0a0a0!important;border-color:#292929!important}
.odl-root.odl-dark table td{background:#101010!important;border-color:#292929!important}
.odl-root.odl-dark table tbody tr:hover td{background:#171717!important}
.odl-root.odl-dark aside nav button{color:#9a9a9a!important}
.odl-root.odl-dark aside nav button:hover,
.odl-root.odl-dark aside nav button:focus-visible,
.odl-root.odl-dark aside nav button[aria-current="page"]{
  background:#1b1b1b!important;
  border-color:#303030!important;
  color:#f5f5f5!important;
  box-shadow:inset 3px 0 0 #aaaaaa!important;
}
.odl-root.odl-dark .odl-shop-menu,
.odl-root.odl-dark .odl-link-editor,
.odl-root.odl-dark [role="dialog"][aria-labelledby="drawer-title"]{
  background:#101010!important;
  border-color:#303030!important;
}
.odl-root.odl-dark .odl-link-field{
  background:#151515!important;
  border-color:#333333!important;
  color:#f5f5f5!important;
}
.odl-root.odl-dark .odl-link-action,
.odl-root.odl-dark .odl-language-toggle,
.odl-root.odl-dark .odl-shop-menu-button,
.odl-root.odl-dark .odl-shop-view{
  background:#151515!important;
  border-color:#333333!important;
  color:#cfcfcf!important;
}
.odl-root.odl-dark .odl-link-edit{background:#1a1a1a!important;border-color:#3a3a3a!important;color:#d4d4d4!important}
.odl-root.odl-dark .odl-link-delete{background:#221315!important;border-color:#4a292d!important;color:#f87171!important}
.odl-plan-badge{
  display:inline-flex;
  min-height:26px;
  align-items:center;
  justify-content:center;
  border-radius:999px;
  border:1px solid transparent;
  padding:4px 9px;
  font-size:11px;
  font-weight:800;
  text-transform:capitalize;
  letter-spacing:.01em;
}
.odl-plan-paid{background:rgba(16,185,129,.14)!important;border-color:rgba(52,211,153,.28)!important;color:#5ee0ad!important}
.odl-plan-trial{background:rgba(245,158,11,.14)!important;border-color:rgba(251,191,36,.28)!important;color:#fcd34d!important}
.odl-plan-lapsed{background:rgba(239,68,68,.12)!important;border-color:rgba(248,113,113,.28)!important;color:#fca5a5!important}
.odl-root.odl-light .odl-plan-paid{background:#ecfdf5!important;border-color:#a7f3d0!important;color:#047857!important}
.odl-root.odl-light .odl-plan-trial{background:#fffbeb!important;border-color:#fde68a!important;color:#b45309!important}
.odl-root.odl-light .odl-plan-lapsed{background:#fef2f2!important;border-color:#fecaca!important;color:#b91c1c!important}

/* Final black cleanup for every admin section */
.odl-root.odl-dark,
.odl-root.odl-dark>div,
.odl-root.odl-dark main,
.odl-root.odl-dark aside,
.odl-root.odl-dark aside>div,
.odl-root.odl-dark nav,
.odl-root.odl-dark header,
.odl-root.odl-dark section,
.odl-root.odl-dark article{
  background-color:#050505!important;
  border-color:#292929!important;
  color:#ededed!important;
}
.odl-root.odl-dark>header{background:#080808!important}
.odl-root.odl-dark>aside.fixed,
.odl-root.odl-dark>aside.fixed>div,
.odl-root.odl-dark aside nav{background:#080808!important}
.odl-root.odl-dark aside nav button{
  background:transparent!important;
  border:1px solid transparent!important;
  color:#a3a3a3!important;
}
.odl-root.odl-dark aside nav button:hover,
.odl-root.odl-dark aside nav button:focus-visible,
.odl-root.odl-dark aside nav button[aria-current="page"]{
  background:#1a1a1a!important;
  border-color:#303030!important;
  color:#f5f5f5!important;
  box-shadow:inset 3px 0 0 #b3b3b3!important;
}
.odl-root.odl-dark section.overflow-hidden.rounded-2xl,
.odl-root.odl-dark .odl-item.odl-lift,
.odl-root.odl-dark [data-quick-link],
.odl-root.odl-dark [role="dialog"],
.odl-root.odl-dark .odl-shop-menu,
.odl-root.odl-dark .odl-link-editor{
  background:#101010!important;
  border-color:#292929!important;
}
.odl-root.odl-dark section.overflow-hidden.rounded-2xl>div:first-child,
.odl-root.odl-dark section.overflow-hidden.rounded-2xl ul.divide-y,
.odl-root.odl-dark section.overflow-hidden.rounded-2xl ul.divide-y>li,
.odl-root.odl-dark section.overflow-hidden.rounded-2xl ul.divide-y>li>button{
  background:#101010!important;
  border-color:#292929!important;
}
.odl-root.odl-dark section.overflow-hidden.rounded-2xl ul.divide-y>li>button:hover,
.odl-root.odl-dark table tbody tr:hover,
.odl-root.odl-dark table tbody tr:hover td,
.odl-root.odl-dark .odl-row:hover{
  background:#181818!important;
}
.odl-root.odl-dark .bg-slate-50,
.odl-root.odl-dark .bg-slate-100,
.odl-root.odl-dark .bg-white,
.odl-root.odl-dark .bg-emerald-50,
.odl-root.odl-dark .bg-amber-50,
.odl-root.odl-dark .bg-red-50,
.odl-root.odl-dark .bg-blue-50,
.odl-root.odl-dark .bg-violet-50{
  background:#151515!important;
  border-color:#292929!important;
}
.odl-root.odl-dark .border-slate-100,
.odl-root.odl-dark .border-slate-200,
.odl-root.odl-dark .divide-slate-100>*+*{
  border-color:#292929!important;
}
.odl-root.odl-dark .text-slate-900,
.odl-root.odl-dark .text-slate-800,
.odl-root.odl-dark .text-slate-700,
.odl-root.odl-dark p,
.odl-root.odl-dark h1,
.odl-root.odl-dark h2,
.odl-root.odl-dark h3,
.odl-root.odl-dark td,
.odl-root.odl-dark th{color:#ededed!important}
.odl-root.odl-dark .text-slate-600,
.odl-root.odl-dark .text-slate-500,
.odl-root.odl-dark .text-slate-400{color:#9a9a9a!important}
.odl-root.odl-dark button.bg-emerald-600,
.odl-root.odl-dark button.bg-blue-600{background:#242424!important;border-color:#454545!important;color:#fff!important}
.odl-root.odl-dark .text-slate-900,
.odl-root.odl-dark .text-slate-800,
.odl-root.odl-dark h1,
.odl-root.odl-dark h2,
.odl-root.odl-dark h3,
.odl-root.odl-dark p{color:#ededed!important}
.odl-root.odl-dark .text-slate-700,
.odl-root.odl-dark .text-slate-600,
.odl-root.odl-dark .text-slate-500,
.odl-root.odl-dark .text-slate-400{color:#9a9a9a!important}
.odl-root.odl-dark aside nav button svg{
  display:block!important;
  width:21px!important;
  height:21px!important;
  min-width:21px!important;
  opacity:1!important;
  visibility:visible!important;
  color:currentColor!important;
  stroke-width:2!important;
}
.odl-sidebar-collapsed>aside.fixed nav button{
  width:52px!important;
  height:52px!important;
  justify-content:center!important;
  align-items:center!important;
  padding:0!important;
}
.odl-root.odl-dark .odl-account{
  background:#080808!important;
  border-color:#292929!important;
  border-width:1px 0 0 0!important;
  padding:10px!important;
}
.odl-root.odl-dark .odl-account-button{color:#ededed!important;background:transparent!important}
.odl-root.odl-dark .odl-account-button:hover{background:#171717!important}
.odl-root.odl-dark .odl-account-avatar{background:#202020!important;border:1px solid #353535!important;color:#f5f5f5!important}
.odl-root.odl-dark .odl-account-menu{bottom:calc(100% + 6px)!important;left:10px!important;right:10px!important;margin:0!important;background:#101010!important;border:1px solid #303030!important}
.odl-root.odl-dark .odl-account-item{
  display:flex;width:100%;height:38px;align-items:center;gap:9px;
  border:0;border-radius:8px;background:transparent;padding:0 10px;
  color:#d4d4d4!important;font-size:12px;text-align:left;
}
.odl-root.odl-dark .odl-account-item:hover{background:#1a1a1a!important}
.odl-root.odl-dark .odl-account-signout{color:#f87171!important}
.odl-sidebar-collapsed>aside.fixed .odl-account-label{display:none!important}
.odl-sidebar-collapsed>aside.fixed .odl-account{padding:8px!important}
.odl-sidebar-collapsed>aside.fixed .odl-account-button{justify-content:center!important;padding:4px!important}
.odl-sidebar-collapsed>aside.fixed .odl-account-menu{left:58px!important;right:auto!important;width:180px!important;bottom:8px!important}
.odl-root.odl-dark [data-quick-link]{border:1px solid #292929!important}
.odl-root.odl-dark .odl-shop-panel .odl-row,
.odl-root.odl-dark .odl-shop-panel .odl-row button{background:#050505!important;background-color:#050505!important;border-color:#292929!important}

.odl-root.odl-dark .odl-shop-panel article.odl-row{background:#101010!important;border:1px solid #292929!important;color:#ededed!important}
.odl-root.odl-dark .odl-drawer-stat{min-height:84px;padding:14px;border:1px solid #292929;border-radius:14px;background:#101010}
.odl-root.odl-dark .odl-drawer-stat p{margin:0 0 10px;color:#9a9a9a!important;font-size:12px}
.odl-root.odl-dark .odl-drawer-stat strong{color:#f5f5f5!important;font-size:15px;line-height:1.4}
.odl-root.odl-dark .odl-drawer-joined{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:13px 14px;border:1px solid #292929;border-radius:12px;background:#101010}
.odl-root.odl-dark .odl-drawer-joined span{color:#9a9a9a!important;font-size:12px}
.odl-root.odl-dark .odl-drawer-joined strong{color:#f5f5f5!important;font-size:13px}
.odl-root.odl-dark .odl-drawer-close{background:#151515!important;border:1px solid #303030!important;color:#aab3c2!important}
.odl-root.odl-dark .odl-drawer-close:hover{background:#202020!important;color:#fff!important}
.odl-root.odl-dark .odl-drawer-section{padding:16px;border:1px solid #292929;border-radius:14px;background:#101010}
.odl-root.odl-dark .odl-drawer-section h3{margin-top:0;color:#f5f5f5!important}
.odl-root.odl-dark .odl-shop-panel article.odl-row button{background:transparent!important;color:#f5f5f5!important}
.odl-root.odl-dark .odl-shop-panel article.odl-row .bg-slate-50{background:#151515!important}
.odl-root.odl-dark table tbody td:nth-child(1) p:first-child,
.odl-root.odl-dark table tbody td:nth-child(1) h3,
.odl-root.odl-dark section [class*="shop"] p:first-child{font-size:15px!important;font-weight:800!important;color:#f5f5f5!important}
.odl-root.odl-dark table tbody td:nth-child(1) p:last-child,
.odl-root.odl-dark table tbody td:nth-child(1) h3+p{font-size:12px!important;color:#a3a3a3!important}
.odl-root.odl-dark .odl-shop-menu{
  min-width:190px;
  background:#101010!important;
  border:1px solid #343434!important;
  border-radius:12px!important;
  box-shadow:0 18px 40px rgba(0,0,0,.55)!important;
  overflow:visible!important;
}
.odl-root.odl-dark .odl-shop-menu button{
  height:40px!important;
  background:transparent!important;
  color:#d4d4d4!important;
  border-radius:8px!important;
}
.odl-root.odl-dark .odl-shop-menu button:hover{background:#1a1a1a!important;color:#fff!important}
.odl-root.odl-dark .odl-shop-menu-danger{color:#f87171!important}
.odl-root.odl-dark [role="dialog"][aria-labelledby="drawer-title"]{
  background:#101010!important;
  border-left:1px solid #292929!important;
  color:#ededed!important;
}
.odl-root.odl-dark [role="dialog"] .bg-slate-50,
.odl-root.odl-dark [role="dialog"] .bg-slate-100{background:#151515!important;border-color:#292929!important}
.odl-root.odl-dark .odl-shop-panel{
  overflow:visible!important;
}
.odl-root.odl-dark .odl-shop-panel .hidden.overflow-x-auto{
  overflow-x:visible!important;
  overflow-y:visible!important;
}
.odl-root.odl-dark .odl-shop-menu{
  z-index:100!important;
  overflow:visible!important;
  transform:translateY(2px);
}
.odl-root.odl-dark [role="dialog"][aria-labelledby="drawer-title"] .odl-drawer-header,
.odl-root.odl-dark [role="dialog"][aria-labelledby="drawer-title"] .odl-drawer-avatar{
  background:#101010!important;
  color:#ededed!important;
  border-color:#292929!important;
}
.odl-root.odl-dark [role="dialog"][aria-labelledby="drawer-title"] .odl-drawer-header{
  background:#080808!important;
  border-bottom:1px solid #292929!important;
}
.odl-root.odl-dark [role="dialog"][aria-labelledby="drawer-title"] .odl-drawer-avatar{
  background:#151515!important;
  border:1px solid #292929!important;
  color:#ededed!important;
}
.odl-root.odl-dark [role="dialog"][aria-labelledby="drawer-title"] .odl-drawer-header + div,
.odl-root.odl-dark [role="dialog"][aria-labelledby="drawer-title"] .odl-drawer-header ~ div{
  background:#101010!important;
}
.odl-root.odl-dark [role="dialog"][aria-labelledby="drawer-title"] h2,
.odl-root.odl-dark [role="dialog"][aria-labelledby="drawer-title"] p{
  color:#ededed!important;
}
.odl-root.odl-dark [role="dialog"][aria-labelledby="drawer-title"]{
  background:#101010!important;
  border-color:#292929!important;
}
.odl-root.odl-dark [role="dialog"][aria-labelledby="drawer-title"] *,
.odl-root.odl-dark [role="dialog"][aria-labelledby="drawer-title"] *::before,
.odl-root.odl-dark [role="dialog"][aria-labelledby="drawer-title"] *::after{
  border-color:#292929!important;
}
.odl-root.odl-dark [role="dialog"][aria-labelledby="drawer-title"] .bg-white,
.odl-root.odl-dark [role="dialog"][aria-labelledby="drawer-title"] .bg-slate-50,
.odl-root.odl-dark [role="dialog"][aria-labelledby="drawer-title"] .bg-slate-100,
.odl-root.odl-dark [role="dialog"][aria-labelledby="drawer-title"] .odl-drawer-header,
.odl-root.odl-dark [role="dialog"][aria-labelledby="drawer-title"] .odl-drawer-avatar{
  background:#101010!important;
  color:#ededed!important;
}
.odl-root.odl-dark [role="dialog"][aria-labelledby="drawer-title"] h2,
.odl-root.odl-dark [role="dialog"][aria-labelledby="drawer-title"] p{
  color:#ededed!important;
}
.odl-root.odl-dark .odl-pop{
  background:#080808!important;
  border-right:1px solid #292929!important;
  color:#ededed!important;
  box-shadow:18px 0 50px rgba(0,0,0,.55)!important;
}
.odl-root.odl-dark .odl-pop>div,
.odl-root.odl-dark .odl-pop nav{background:#080808!important}
.odl-root.odl-dark .odl-pop button[aria-label],
.odl-root.odl-dark .odl-pop button[aria-current]{
  color:#ededed!important;
}
.odl-root.odl-dark .odl-pop button[aria-label="Close menu"],
.odl-root.odl-dark .odl-pop button[aria-label="Funga menyu"]{
  color:#050505!important;
  background:#101010!important;
  border:1px solid #292929!important;
}
.odl-root table tbody td:nth-child(1) p:first-child{
  font-size:15px!important;
  font-weight:800!important;
  line-height:1.25!important;
  color:#f5f5f5!important;
}
.odl-root table tbody td:nth-child(1) p:last-child{
  font-size:12px!important;
  color:#a3a3a3!important;
}
.odl-root .odl-overview-tools{display:none!important}
.odl-root .odl-avatar,
.odl-root .odl-drawer-avatar{
  display:none!important;
}
.odl-root .odl-account-avatar{display:none!important}
.odl-root .odl-account-button{gap:8px!important}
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
  let className = 'odl-status-active'
  let dot = 'bg-emerald-500'
  if (!shop.is_active) {
    type = 'disabled'
    className = 'odl-status-disabled'
    dot = 'bg-red-500'
  } else if (expiry.expired) {
    type = 'expired'
    className = 'odl-status-expired'
    dot = 'bg-red-500'
  } else if (expiry.days !== null && expiry.days <= 7) {
    type = 'expiring'
    className = 'odl-status-expiring'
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
  return <SkeletonLoader label="" size={16} inline />
}

function StatusBadge({ status }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${status.className}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${status.dot} ${status.type === 'active' ? 'odl-glow' : ''}`} />
      {status.label}
    </span>
  )
}

function PlanBadge({ plan, state, t }) {
  const paid = String(plan || '').toLowerCase() === 'paid'
  const expired = String(state || '') === 'expired'
  const label = paid ? t('plan_paid') : expired ? t('plan_expired') : t('plan_trial')
  const cls = paid ? 'odl-plan-paid' : expired ? 'odl-plan-lapsed' : 'odl-plan-trial'
  return <span className={`odl-plan-badge ${cls}`}>{label}</span>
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
function MiniBars({ data, labelFor, unit, loadingText }) {
  const [hover, setHover] = useState(null)

  if (!data || data.length === 0) {
    return <div className="flex h-40 items-center justify-center"><SkeletonLoader label={loadingText} size={30} variant="chart" /></div>
  }

  const max = Math.max(1, ...data.map((d) => d.value))
  const shown = hover ?? data.length - 1
  const total = data.reduce((s, d) => s + d.value, 0)
  const width = 600
  const height = 220
  const padding = { left: 18, right: 18, top: 22, bottom: 32 }
  const chartWidth = width - padding.left - padding.right
  const chartHeight = height - padding.top - padding.bottom
  const points = data.map((d, i) => {
    const x = padding.left + (data.length === 1 ? chartWidth / 2 : (i / (data.length - 1)) * chartWidth)
    const y = padding.top + chartHeight - (d.value / max) * chartHeight
    return { x, y, ...d }
  })
  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
  const areaPath = `${linePath} L ${points.at(-1).x} ${padding.top + chartHeight} L ${points[0].x} ${padding.top + chartHeight} Z`
  const active = points[shown]
  const gradientId = `odl-chart-${unit.replace(/[^a-z0-9]/gi, '')}`
  const isOrders = unit.toLowerCase().includes('oda') || unit.toLowerCase().includes('order')

  return (
    <div className="p-5">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <p className="text-3xl font-bold tracking-tight">{data[shown].value}</p>
          <p className="text-xs text-slate-500">{unit} · {labelFor(data[shown])}</p>
        </div>
        <p className="text-xs font-semibold text-slate-400">Σ {total}</p>
      </div>
      <div className="relative h-44" onMouseLeave={() => setHover(null)}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-full w-full overflow-visible"
          role="img"
          aria-label={`${unit} chart`}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isOrders ? '#638df8' : '#a78bfa'} stopOpacity=".36" />
              <stop offset="100%" stopColor={isOrders ? '#638df8' : '#a78bfa'} stopOpacity=".03" />
            </linearGradient>
          </defs>
          {[0, 1, 2, 3].map((tick) => {
            const y = padding.top + (tick / 3) * chartHeight
            return (
              <line
                key={tick}
                x1={padding.left}
                y1={y}
                x2={width - padding.right}
                y2={y}
                stroke="#26364e"
                strokeDasharray="4 6"
                strokeWidth="1"
              />
            )
          })}
          <path d={areaPath} fill={`url(#${gradientId})`} />
          <path
            d={linePath}
            fill="none"
            stroke={isOrders ? '#638df8' : '#a78bfa'}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {points.map((point, i) => (
            <circle
              key={point.date}
              cx={point.x}
              cy={point.y}
              r={i === shown ? 6 : 3}
              fill={i === shown ? (isOrders ? '#638df8' : '#a78bfa') : '#cbd5e1'}
              stroke="#111d30"
              strokeWidth="3"
              tabIndex="0"
              aria-label={`${labelFor(point)}: ${point.value} ${unit}`}
              onMouseEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
              onClick={() => setHover(i)}
            />
          ))}
          {points.map((point, i) => (
            i % Math.ceil(points.length / 6) === 0 || i === points.length - 1
              ? (
                <text
                  key={`label-${point.date}`}
                  x={point.x}
                  y={height - 8}
                  fill="#7f8fa6"
                  fontSize="10"
                  textAnchor={i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'middle'}
                >
                  {labelFor(point)}
                </text>
              )
              : null
          ))}
        </svg>
        {active && (
          <div
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-lg border px-2.5 py-1.5 text-xs font-bold shadow-lg"
            style={{
              left: `${(active.x / width) * 100}%`,
              top: `${(active.y / height) * 100}%`,
              borderColor: '#26364e',
              background: '#17243a',
              color: '#edf4ff',
            }}
          >
            {active.value} {unit}
          </div>
        )}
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

function ActionButton({ children, onClick, disabled, loading, variant = 'secondary', submit = false }) {
  return (
    <button type={submit ? 'submit' : 'button'} onClick={onClick} disabled={disabled || loading} className={`${btnBase} ${btnVariants[variant]}`}>
      {loading && <Spinner />}
      {children}
    </button>
  )
}

function Panel({ title, subtitle, action, children, className = '' }) {
  return (
    <section className={`overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm ${className}`}>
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

function Sidebar({ view, onSelect, notifCount, onClose, onLogo, onToggleCollapse, collapsed, t, adminEmail, onSignOut }) {
  const [accountOpen, setAccountOpen] = useState(false)
  const accountRef = useRef(null)

  useEffect(() => {
    if (!accountOpen) return
    function closeAccount(event) {
      if (accountRef.current && !accountRef.current.contains(event.target)) setAccountOpen(false)
    }
    function closeOnEscape(event) {
      if (event.key === 'Escape') setAccountOpen(false)
    }
    document.addEventListener('pointerdown', closeAccount)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeAccount)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [accountOpen])

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 shrink-0 items-center gap-3 border-b border-slate-100 px-5">
        <button
          type="button"
          onClick={onLogo}
          aria-label="OdaLink"
          className="odl-tap flex h-9 w-9 items-center justify-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          style={{ background: 'transparent' }}
        >
          <Image src="/odalink-logo.png" alt="" width={36} height={37} style={{ width: '36px', height: '37px', objectFit: 'contain' }} />
        </button>
        <div className="odl-sidebar-label">
          <p className="text-sm font-bold leading-none text-slate-900">OdaLink</p>
          <p className="mt-1 text-[11px] text-slate-400">Admin</p>
        </div>
        {onToggleCollapse && (
          <button type="button" onClick={onToggleCollapse} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} className="odl-sidebar-toggle ml-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800">
            {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
          </button>
        )}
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
              title={item.label || t(`nav_${item.id}`)}
              onClick={() => onSelect(item)}
              aria-current={active ? 'page' : undefined}
              className={`odl-tap flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                active ? 'bg-emerald-50 text-emerald-700' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon size={18} />
              <span className="odl-nav-label truncate">{item.label || t(`nav_${item.id}`)}</span>
              {item.id === 'notifications' && notifCount > 0 && (
                <span className="odl-nav-badge ml-auto rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-bold text-white">{notifCount}</span>
              )}
            </button>
          )
        })}
      </nav>

      <div ref={accountRef} className="odl-account relative shrink-0 border-t border-slate-100 p-3">
        {accountOpen && (
          <div className="odl-account-menu absolute bottom-[calc(100%-8px)] left-3 right-3 z-50 mb-2 overflow-hidden rounded-xl border p-1.5 shadow-2xl">
            <button type="button" onClick={() => { setAccountOpen(false); onSelect('settings') }} className="odl-account-item">
              <Settings size={15} />
              {t('nav_settings')}
            </button>
            <button type="button" onClick={onSignOut} className="odl-account-item odl-account-signout">
              <LogOut size={15} />
              {t('t_out')}
            </button>
          </div>
        )}
        <button type="button" aria-expanded={accountOpen} onClick={() => setAccountOpen((open) => !open)} className="odl-account-button flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left">
          <span className="odl-account-label min-w-0 flex-1">
            <span className="block truncate text-xs font-bold">{adminEmail || 'Admin'}</span>
            <span className="mt-0.5 block text-[10px] text-slate-400">Account</span>
          </span>
          <MoreHorizontal size={16} className="odl-account-label" />
        </button>
      </div>
    </div>
  )
}

function ShopActions({ shop, busy, onToggle, onAction, onPay, onOpen, onDelete, t }) {
  const locked = !!busy
  const is = (key) => busy?.id === shop.id && busy.key === key
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)

  useEffect(() => {
    if (!menuOpen) return
    function closeMenu(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) setMenuOpen(false)
    }
    function closeOnEscape(event) {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('pointerdown', closeMenu)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeMenu)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [menuOpen])

  return (
    <div ref={menuRef} className="relative flex flex-wrap items-center gap-1.5">
      <button type="button" aria-label="Shop actions" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)} className="odl-shop-menu-button flex h-10 w-10 items-center justify-center rounded-lg border border-slate-600 text-slate-300 hover:bg-slate-800">
        <MoreHorizontal size={18} />
      </button>
      {menuOpen && (
        <div className="odl-shop-menu absolute right-0 bottom-full z-[100] mb-2 w-44 overflow-hidden rounded-xl border border-slate-600 p-1.5 shadow-2xl">
          {onOpen && (
            <button type="button" onClick={() => { setMenuOpen(false); onOpen(shop) }} className="odl-shop-menu-item">
              <Eye size={15} />
              {t('a_view')}
            </button>
          )}
          <button type="button" disabled={locked} onClick={() => { setMenuOpen(false); onToggle(shop) }} className={shop.is_active ? 'odl-shop-menu-danger' : 'odl-shop-menu-primary'}>
            <Power size={15} />
            {shop.is_active ? t('a_disable') : t('a_enable')}
          </button>
          <button type="button" disabled={locked} onClick={() => { setMenuOpen(false); onAction(shop.id, { action: 'extend_30' }) }} className="odl-shop-menu-item">
            {is('extend_30') ? <Spinner /> : <Plus size={15} />}
            {t('a_plus')}
          </button>
          <button type="button" disabled={locked} onClick={() => { setMenuOpen(false); onPay(shop) }} className="odl-shop-menu-primary">
            {is('set_plan') ? <Spinner /> : <CreditCard size={15} />}
            {t('a_paid')}
          </button>
          {onDelete && (
            <button type="button" disabled={locked} onClick={() => { setMenuOpen(false); onDelete(shop) }} className="odl-shop-menu-danger">
              <Trash2 size={15} />
              {t('a_delete')}
            </button>
          )}
        </div>
      )}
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
  const [shopPage, setShopPage] = useState(1)
  const [confirmShop, setConfirmShop] = useState(null)
  const [deleteShopTarget, setDeleteShopTarget] = useState(null)
  const [deleteConfirmText, setDeleteConfirmText] = useState('')
  const [toast, setToast] = useState(null)
  const [confetti, setConfetti] = useState([])
  const [quipIndex] = useState(() => Math.floor(Math.random() * 5))

  const [templates, setTemplates] = useState(DEFAULT_TEMPLATES.sw)
  const [reminderScope, setReminderScope] = useState('due')
  const [audience, setAudience] = useState('all')
  const [activitySearch, setActivitySearch] = useState('')
  const [activityFilter, setActivityFilter] = useState('all')

  // Drawer ya duka
  const [drawerId, setDrawerId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailTick, setDetailTick] = useState(0)
  const [noteText, setNoteText] = useState('')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    if (typeof window === 'undefined') return true
    try {
      return window.localStorage.getItem('odalink_admin_sidebar') !== 'expanded'
    } catch {
      return true
    }
  })
  const [readAlerts, setReadAlerts] = useState(() => {
    if (typeof window === 'undefined') return []
    try {
      const saved = JSON.parse(window.localStorage.getItem(READ_ALERTS_KEY) || '[]')
      return Array.isArray(saved) ? saved : []
    } catch {
      return []
    }
  })
  const [quickLinks, setQuickLinks] = useState(() => {
    if (typeof window === 'undefined') return LINKS
    try {
      const saved = JSON.parse(window.localStorage.getItem(QUICK_LINKS_KEY) || 'null')
      return Array.isArray(saved) ? saved : LINKS
    } catch {
      return LINKS
    }
  })
  const [linkEditor, setLinkEditor] = useState(null)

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
  const rootClass = `odl-root odl-dark min-h-screen bg-slate-50 text-slate-900 ${sidebarCollapsed ? 'odl-sidebar-collapsed' : 'odl-sidebar-expanded'}`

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
    const timer = window.setTimeout(() => {
      void load()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [load])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadExtra()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [loadExtra])

  // Mipangilio iliyohifadhiwa kwenye browser
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const savedLang = localStorage.getItem(LANG_KEY)
        if (savedLang === 'sw' || savedLang === 'en') setLang(savedLang)

        try { localStorage.setItem(THEME_KEY, 'dark') } catch {}

        const savedGoal = Number(localStorage.getItem(GOAL_KEY))
        if (savedGoal > 0) setGoal(savedGoal)

        setBackupAt(localStorage.getItem(BACKUP_KEY))
      } catch {
        // hifadhi ya browser imezuiwa
      }

      supabase.auth.getSession().then(({ data }) => {
        setAdminEmail(data.session?.user?.email || '')
      })
    }, 0)

    return () => window.clearTimeout(timer)
  }, [])

  // Templates ni za kila lugha
  useEffect(() => {
    document.documentElement.lang = lang
    const timer = window.setTimeout(() => {
      try {
        const saved = JSON.parse(localStorage.getItem(`${TEMPLATE_KEY}_${lang}`) || 'null')
        setTemplates({ ...DEFAULT_TEMPLATES[lang], ...(saved && typeof saved === 'object' ? saved : {}) })
      } catch {
        setTemplates(DEFAULT_TEMPLATES[lang])
      }
    }, 0)
    return () => window.clearTimeout(timer)
  }, [lang])

  // Maelezo ya duka linapofunguliwa kwenye drawer
  useEffect(() => {
    if (!drawerId) {
      const timer = window.setTimeout(() => setDetail(null), 0)
      return () => window.clearTimeout(timer)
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
    if (!confirmShop && !deleteShopTarget && !menuOpen && !drawerId && !payShop) return

    if (confirmShop) cancelRef.current?.focus()

    function onKey(event) {
      if (event.key !== 'Escape') return
      if (deleteShopTarget) setDeleteShopTarget(null)
      else if (payShop) setPayShop(null)
      else if (confirmShop) setConfirmShop(null)
      else if (drawerId) setDrawerId(null)
      else setMenuOpen(false)
    }

    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [confirmShop, deleteShopTarget, menuOpen, drawerId, payShop])

  function changeLang(code) {
    setLang(code)
    try {
      localStorage.setItem(LANG_KEY, code)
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
    if (sidebarCollapsed) {
      setSidebarCollapsed(false)
      try {
        window.localStorage.setItem('odalink_admin_sidebar', 'expanded')
      } catch {}
      return
    }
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
        } else if (payload.action === 'delete_shop') {
          notify('success', t('toast_deleted'))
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

  function openDeleteShop(shop) {
    setDeleteShopTarget(shop)
    setDeleteConfirmText('')
  }

  async function confirmDeleteShop() {
    if (!deleteShopTarget) return
    if (deleteConfirmText.trim() !== shopName(deleteShopTarget)) return
    const id = deleteShopTarget.id
    setDeleteShopTarget(null)
    setDeleteConfirmText('')
    const ok = await act(id, { action: 'delete_shop' })
    if (ok && drawerId === id) setDrawerId(null)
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

  function selectView(itemOrId) {
    const item = typeof itemOrId === 'string' ? { id: itemOrId } : itemOrId
    if (item.href) {
      setMenuOpen(false)
      router.push(item.href)
      return
    }
    setView(item.id)
    setMenuOpen(false)
    window.scrollTo({ top: 0 })
  }

  function openShop(shop) {
    setDrawerId(shop.id)
  }

  function openNotification(notification) {
    setReadAlerts((previous) => {
      if (previous.includes(notification.id)) return previous
      const next = [...previous, notification.id]
      try {
        window.localStorage.setItem(READ_ALERTS_KEY, JSON.stringify(next))
      } catch {}
      return next
    })
    setDrawerId(notification.shop.id)
  }

  function markAllNotificationsRead() {
    const allIds = buildNotifications(list, now, t, lang).map((notification) => notification.id)
    setReadAlerts((previous) => {
      const next = Array.from(new Set([...previous, ...allIds]))
      try {
        window.localStorage.setItem(READ_ALERTS_KEY, JSON.stringify(next))
      } catch {}
      return next
    })
  }

  function saveQuickLink(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name') || '').trim()
    const url = String(form.get('url') || '').trim()
    const description = String(form.get('description') || '').trim()
    if (!name || !url) return

    setQuickLinks((previous) => {
      const next = linkEditor
        ? previous.map((link) => link.url === linkEditor.originalUrl
          ? { ...link, name, url, desc: description }
          : link)
        : [...previous, { id: `custom-${Date.now()}`, name, url, desc: description }]
      try {
        window.localStorage.setItem(QUICK_LINKS_KEY, JSON.stringify(next))
      } catch {}
      return next
    })
    setLinkEditor(null)
  }

  function deleteQuickLink(id) {
    setQuickLinks((previous) => {
      const next = previous.filter((link) => (link.id || link.url) !== id)
      try {
        window.localStorage.setItem(QUICK_LINKS_KEY, JSON.stringify(next))
      } catch {}
      return next
    })
  }

  const list = shops.map((shop) => {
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
  })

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

  const notifications = useMemo(
    () => buildNotifications(list, now, t, lang).filter((notification) => !readAlerts.includes(notification.id)),
    [list, now, t, lang, readAlerts]
  )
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

  const shopPageSize = 10
  const shopPageCount = Math.max(1, Math.ceil(filteredShops.length / shopPageSize))
  const currentShopPage = Math.min(shopPage, shopPageCount)
  const visibleShops = filteredShops.slice((currentShopPage - 1) * shopPageSize, currentShopPage * shopPageSize)

  const filters = [
    { id: 'all', count: stats.total },
    { id: 'active', count: stats.active },
    { id: 'expiring', count: stats.expiring },
    { id: 'expired', count: stats.expired },
    { id: 'disabled', count: stats.disabled },
  ]

  const topShops = useMemo(
    () => [...list].sort((a, b) => (b.orders_count || 0) - (a.orders_count || 0)).slice(0, 5),
    [list]
  )
  const filteredAudit = useMemo(() => {
    const query = activitySearch.trim().toLowerCase()
    return extra.audit.filter((entry) => {
      const matchesSearch =
        !query ||
        [entry.shop_name, entry.admin_email, entry.action].some((value) =>
          String(value || '').toLowerCase().includes(query)
        )
      const matchesFilter = activityFilter === 'all' || entry.action === activityFilter
      return matchesSearch && matchesFilter
    })
  }, [extra.audit, activitySearch, activityFilter])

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
    if (entry.action === 'add_note') return t('act_note')
    if (entry.action === 'delete_shop') return t('act_delete')
    if (entry.action === 'review_order_payment') {
      const key = d.decision === 'approve' ? 'act_review_approve' : 'act_review_reject'
      return t(key, { order: String(d.order_id || '').slice(0, 8) })
    }
    return entry.action
  }

  const auditIcon = (action) => (action === 'set_plan' ? CreditCard : action === 'extend_30' ? Plus : action === 'add_note' ? StickyNote : action === 'review_order_payment' ? CheckCircle2 : action === 'delete_shop' ? Trash2 : Power)

  const hour = new Date(now).getHours()
  const greeting = t(hour < 12 ? 'g_morning' : hour < 17 ? 'g_afternoon' : hour < 21 ? 'g_evening' : 'g_night')

  if (loading) {
    return (
      <div className={rootClass}>
        <style>{CSS}</style>
        <div className="mx-auto flex min-h-[70vh] max-w-5xl items-center justify-center p-6">
          <SkeletonLoader label={lang === 'sw' ? 'Inapakia...' : 'Loading...'} size={42} />
        </div>
      </div>
    )
  }

  const audienceOptions = ['all', 'active', 'expiring', 'expired', 'disabled']

  return (
    <div className={`${rootClass} lg:pl-64`}>
      <style>{CSS}</style>

      {/* Sidebar ya desktop */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden border-r border-slate-200 lg:block">
        <Sidebar
          view={view}
          onSelect={selectView}
          notifCount={urgentCount}
          onLogo={onLogo}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((collapsed) => {
            const next = !collapsed
            try {
              window.localStorage.setItem('odalink_admin_sidebar', next ? 'collapsed' : 'expanded')
            } catch {}
            return next
          })}
          t={t}
          adminEmail={adminEmail}
          onSignOut={signOut}
        />
      </aside>

      {/* Drawer ya simu (menyu) */}
      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-950/40" onClick={() => setMenuOpen(false)} />
          <aside className="odl-pop absolute inset-y-0 left-0 w-72 max-w-[85%] shadow-2xl">
            <Sidebar view={view} onSelect={selectView} notifCount={urgentCount} onClose={() => setMenuOpen(false)} onLogo={onLogo} t={t} adminEmail={adminEmail} onSignOut={signOut} />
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
          <button
            type="button"
            aria-label={t('lang_label')}
            title={lang === 'en' ? 'Switch to Kiswahili' : 'Badilisha kwenda English'}
            onClick={() => changeLang(lang === 'en' ? 'sw' : 'en')}
            className="odl-language-toggle odl-tap min-h-9 min-w-11 rounded-lg border px-3 text-xs font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            {lang === 'en' ? 'EN' : 'SW'}
          </button>

          <button type="button" onClick={refreshAll} aria-label={t('refresh')} className="odl-tap flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500">
            {refreshing ? <SkeletonLoader label="" size={19} inline className="icon-only" /> : <RefreshCw size={19} />}
          </button>

          <button type="button" onClick={() => selectView('notifications')} aria-label={t('bell_label', { n: notifications.length })} className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-slate-600 text-slate-300 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
            <span className={urgentCount > 0 ? 'odl-ring flex' : 'flex'}>
              <Bell size={20} />
            </span>
            {notifications.length > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                {notifications.length}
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

              <div className="odl-overview-tools grid gap-6 lg:grid-cols-2">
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
                      <span className={`flex h-11 w-11 items-center justify-center rounded-xl text-xl ${backupStale ? '⚠️' : '✅'}`} aria-hidden="true">
                        {backupStale ? '⚠️' : '✅'}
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
                    <div className="flex items-center gap-2">
                      {notifications.length > 0 && (
                        <button type="button" onClick={markAllNotificationsRead} className="rounded-lg border border-slate-600 px-3 py-2 text-xs font-semibold text-slate-300 hover:border-slate-500 hover:bg-slate-800">
                          {t('n_mark_all')}
                        </button>
                      )}
                      <button type="button" onClick={() => selectView('notifications')} className="rounded-lg border border-slate-600 px-3 py-2 text-xs font-semibold text-blue-300 hover:border-slate-500 hover:bg-slate-800">
                        {t('o_all')}
                      </button>
                    </div>
                  }
                >
                  {notifications.length === 0 ? (
                    <EmptyState emoji="✨" title={t('o_ok_t')} text={t('o_ok_x')} />
                  ) : (
                    <ul className="divide-y divide-slate-100">
                      {notifications.slice(0, 5).map((n, i) => (
                        <li key={n.id} className="odl-item" style={stagger(i)}>
                          <button type="button" onClick={() => openNotification(n)} className="flex w-full items-start gap-3 px-5 py-3 text-left hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500">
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
              className="odl-shop-panel"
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
                    onChange={(e) => { setSearch(e.target.value); setShopPage(1) }}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-10 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />
                  {search && (
                    <button type="button" onClick={() => { setSearch(''); setShopPage(1) }} aria-label={t('s_clear')} className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200">
                      <X size={16} />
                    </button>
                  )}
                </div>

                <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
                  {filters.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => { setActiveFilter(f.id); setShopPage(1) }}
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
                  onClear={list.length === 0 ? undefined : () => { setSearch(''); setActiveFilter('all'); setShopPage(1) }}
                  clearLabel={t('s_clearf')}
                />
              ) : (
                <>
                  {/* Kadi za simu */}
                  <div className="divide-y divide-slate-100 md:hidden">
                    {visibleShops.map((shop, i) => (
                      <article key={shop.id} className="odl-item odl-row space-y-3 p-4" style={stagger(i)}>
                        <button type="button" onClick={() => openShop(shop)} className="flex w-full items-start justify-between gap-3 text-left">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <h3 className="truncate font-bold text-slate-900">{shopName(shop)}</h3>
                              <span className="shrink-0 text-slate-400">›</span>
                            </div>
                            <p className="truncate text-xs text-slate-500">{shop.owner_email || '-'}</p>
                            <p className="truncate text-xs text-slate-400">{shop.phone || '-'}</p>
                          </div>
                          <StatusBadge status={shop.status} />
                        </button>
                        <div className="flex flex-wrap items-center gap-2">
                          <PlanBadge plan={shop.plan} state={shop.subscription_state} t={t} />
                          <HealthBadge health={shop.health} t={t} />
                          <span className="text-xs text-slate-400">{lastText(shop)}</span>
                        </div>
                        <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                          <div><p className="text-slate-400">{t('m_orders')}</p><p className="mt-1 text-sm font-bold text-slate-900">{shop.orders_count}</p></div>
                          <div><p className="text-slate-400">{t('m_expiry')}</p><p className="mt-1 text-sm font-bold text-slate-900">{shop.dateText}</p></div>
                          <div><p className="text-slate-400">{t('th_status')}</p><p className={`mt-1 text-sm font-bold ${shop.expiry.expired ? 'text-red-600' : shop.status.type === 'expiring' ? 'text-amber-600' : 'text-emerald-700'}`}>{shop.expiry.label}</p></div>
                        </div>
                        <ShopActions shop={shop} busy={busy} onToggle={toggleActive} onAction={act} onPay={openPay} onOpen={openShop} onDelete={openDeleteShop} t={t} />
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
                        {visibleShops.map((shop, i) => (
                          <tr key={shop.id} className="odl-item odl-row cursor-pointer hover:bg-slate-50/70" style={stagger(i)} onClick={() => openShop(shop)}>
                            <td className="px-4 py-4">
                              <div className="flex items-center gap-3 text-left">
                                <div>
                                  <p className="whitespace-nowrap text-sm font-semibold">{shopName(shop)}</p>
                                  <p className="mt-0.5 whitespace-nowrap text-xs text-slate-400">/{shop.slug} • {t(`h_${shop.health}`)}</p>
                                </div>
                              </div>
                            </td>
                            <td className="max-w-52 px-4 py-4">
                              <p className="truncate text-xs font-medium text-slate-700">{shop.owner_email || '-'}</p>
                              <p className="mt-0.5 text-xs text-slate-400">{shop.phone || '-'}</p>
                            </td>
                            <td className="px-4 py-4">
                              <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">{shop.orders_count}</span>
                            </td>
                            <td className="px-4 py-4"><PlanBadge plan={shop.plan} state={shop.subscription_state} t={t} /></td>
                            <td className="px-4 py-4">
                              <p className={`whitespace-nowrap text-xs font-semibold ${shop.expiry.expired ? 'text-red-600' : shop.status.type === 'expiring' ? 'text-amber-600' : 'text-slate-700'}`}>
                                {shop.dateText}
                              </p>
                              <p className="mt-0.5 whitespace-nowrap text-[11px] text-slate-400">{shop.expiry.label}</p>
                            </td>
                            <td className="px-4 py-4"><StatusBadge status={shop.status} /></td>
                            <td className="px-4 py-4" onClick={(e) => e.stopPropagation()}>
                              <ShopActions shop={shop} busy={busy} onToggle={toggleActive} onAction={act} onPay={openPay} onOpen={openShop} onDelete={openDeleteShop} t={t} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {shopPageCount > 1 && (
                    <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3">
                      <p className="text-xs text-slate-400">{currentShopPage} / {shopPageCount}</p>
                      <div className="flex gap-2">
                        <button type="button" disabled={currentShopPage <= 1} onClick={() => setShopPage((page) => Math.max(1, page - 1))} className="odl-tap h-9 rounded-lg border border-slate-600 px-3 text-xs font-semibold disabled:opacity-40">←</button>
                        <button type="button" disabled={currentShopPage >= shopPageCount} onClick={() => setShopPage((page) => Math.min(shopPageCount, page + 1))} className="odl-tap h-9 rounded-lg border border-slate-600 px-3 text-xs font-semibold disabled:opacity-40">→</button>
                      </div>
                    </div>
                  )}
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
                  <div className="flex flex-wrap gap-2">
                    <ActionButton onClick={() => router.push('/dashboard/admin/subscription-payments')}>
                      Subscription payments
                    </ActionButton>
                    <ActionButton onClick={exportPayments} disabled={extra.payments.length === 0}>
                      <Download size={14} />
                      {t('s_export')}
                    </ActionButton>
                  </div>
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
            <Panel
              title={t('n_title')}
              subtitle={t('n_sub')}
              action={
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" onClick={() => selectView('reminders')} className="odl-tap rounded-lg border border-slate-600 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800">
                    {t('nav_reminders')}
                  </button>
                  <button type="button" onClick={() => selectView('broadcast')} className="odl-tap rounded-lg border border-slate-600 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800">
                    {t('nav_broadcast')}
                  </button>
                  {notifications.length > 0 && (
                    <button type="button" onClick={markAllNotificationsRead} className="rounded-lg border border-slate-600 px-3 py-2 text-xs font-semibold text-slate-300 hover:border-slate-500 hover:bg-slate-800">
                      {t('n_mark_all')}
                    </button>
                  )}
                </div>
              }
            >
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
                        <ActionButton onClick={() => openNotification(n)}>{t('n_view')}</ActionButton>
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
            <Panel
              title={t('av_title')}
              subtitle={t('av_sub')}
              action={
                <button type="button" onClick={async () => {
                  const rows = [['Date','Admin','Action','Shop','Details'], ...filteredAudit.map((entry) => [
                    fmtDateTime(entry.created_at, lang),
                    entry.admin_email || '',
                    entry.action || '',
                    entry.shop_name || '',
                    JSON.stringify(entry.details || {}),
                  ])]
                  const esc = (value) => `"${String(value ?? '').replaceAll('"','""')}"`
                  const csv = '\uFEFF' + rows.map((row) => row.map(esc).join(',')).join('\r\n')
                  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
                  const a = document.createElement('a')
                  a.href = url
                  a.download = 'admin-activity.csv'
                  document.body.appendChild(a)
                  a.click()
                  a.remove()
                  URL.revokeObjectURL(url)
                  notify('success', t('toast_csv'))
                }} className="odl-tap inline-flex h-10 items-center gap-2 rounded-lg border border-slate-600 px-3 text-xs font-semibold text-slate-300">
                  <Download size={14} />
                  CSV
                </button>
              }
            >
              <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row">
                <input
                  type="search"
                  value={activitySearch}
                  onChange={(event) => setActivitySearch(event.target.value)}
                  placeholder={lang === 'sw' ? 'Tafuta shop au admin...' : 'Search shop or admin...'}
                  className="h-10 min-w-0 flex-1 rounded-lg border border-slate-600 px-3 text-sm"
                />
                <select
                  value={activityFilter}
                  onChange={(event) => setActivityFilter(event.target.value)}
                  className="h-10 rounded-lg border border-slate-600 px-3 text-sm"
                >
                  <option value="all">{lang === 'sw' ? 'Vitendo vyote' : 'All actions'}</option>
                  <option value="set_active">Enable / Disable</option>
                  <option value="set_plan">Payment</option>
                  <option value="extend_30">+30 days</option>
                  <option value="add_note">Note</option>
                  <option value="review_order_payment">Payment review</option>
                  <option value="delete_shop">{t('a_delete')}</option>
                </select>
              </div>
              {filteredAudit.length === 0 ? (
                <EmptyState emoji="📜" title={t('av_none_t')} text={t('av_none_x')} />
              ) : (
                <ul className="divide-y divide-slate-100">
                  {filteredAudit.map((entry, i) => {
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
            <>
              <Panel
                title={t('nav_links')}
                subtitle={lang === 'sw' ? 'Tovuti na zana muhimu za kuendesha OdaLink.' : 'Important websites and tools for running OdaLink.'}
                action={
                  <ActionButton variant="primary" onClick={() => setLinkEditor({ originalUrl: null, name: '', url: '', description: '' })}>
                    <Plus size={14} />
                    {lang === 'sw' ? 'Ongeza link' : 'Add link'}
                  </ActionButton>
                }
              >
                {quickLinks.length === 0 ? (
                  <EmptyState emoji="🔗" title={lang === 'sw' ? 'Hakuna links' : 'No links'} text={lang === 'sw' ? 'Ongeza link ya kwanza.' : 'Add your first link.'} />
                ) : (
                  <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
                    {quickLinks.map((link, i) => (
                      <div key={link.id || link.url} style={stagger(i)} data-quick-link className="odl-item odl-lift odl-link-card group relative rounded-xl p-4">
                        <a href={link.url} target="_blank" rel="noopener noreferrer" className="flex min-h-24 items-start gap-3 pr-24 focus-visible:outline-none">
                          <div className="min-w-0 flex-1">
                            <p className="font-bold">{link.name}</p>
                            <p className="mt-1 text-xs leading-5 text-slate-500">{link.desc && link.desc.startsWith('l_') ? t(link.desc) : (link.desc || link.url)}</p>
                          </div>
                        </a>
                        <div className="absolute right-3 top-3 flex items-center gap-2">
                          <button type="button" title={lang === 'sw' ? 'Hariri link' : 'Edit link'} aria-label={lang === 'sw' ? 'Hariri link' : 'Edit link'} onClick={() => setLinkEditor({ originalUrl: link.url, name: link.name, url: link.url, description: link.desc && !link.desc.startsWith('l_') ? link.desc : '' })} className="odl-link-action odl-link-edit flex items-center justify-center rounded-lg">
                            <Pencil size={14} />
                          </button>
                          <button type="button" title={lang === 'sw' ? 'Futa link' : 'Delete link'} aria-label={lang === 'sw' ? 'Futa link' : 'Delete link'} onClick={() => deleteQuickLink(link.id || link.url)} className="odl-link-action odl-link-delete flex items-center justify-center rounded-lg">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Panel>

              {linkEditor && (
                <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
                  <button type="button" aria-label={lang === 'sw' ? 'Funga' : 'Close'} className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm" onClick={() => setLinkEditor(null)} />
                  <form onSubmit={saveQuickLink} className="odl-link-editor relative w-full max-w-md rounded-2xl border p-5 shadow-2xl">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h2 className="text-xl font-extrabold tracking-tight">{linkEditor.originalUrl ? (lang === 'sw' ? 'Hariri link' : 'Edit link') : (lang === 'sw' ? 'Ongeza link' : 'Add link')}</h2>
                        <p className="mt-1 text-xs text-slate-400">{lang === 'sw' ? 'Weka jina, URL na maelezo mafupi.' : 'Set a name, URL and short description.'}</p>
                      </div>
                      <button type="button" aria-label={lang === 'sw' ? 'Funga' : 'Close'} onClick={() => setLinkEditor(null)} className="odl-link-modal-close flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">
                        <X size={18} />
                      </button>
                    </div>
                    <div className="mt-5 space-y-4">
                      <label className="block">
                        <span className="odl-field-label mb-1.5 block text-xs font-bold">{lang === 'sw' ? 'Jina la link' : 'Link name'}</span>
                        <input name="name" defaultValue={linkEditor.name} required placeholder={lang === 'sw' ? 'Mfano: Supabase' : 'Example: Supabase'} className={`odl-link-field ${inputClass}`} />
                      </label>
                      <label className="block">
                        <span className="odl-field-label mb-1.5 block text-xs font-bold">URL</span>
                        <input name="url" defaultValue={linkEditor.url} required type="url" placeholder="https://example.com" className={`odl-link-field ${inputClass}`} />
                      </label>
                      <label className="block">
                        <span className="odl-field-label mb-1.5 block text-xs font-bold">{lang === 'sw' ? 'Maelezo' : 'Description'} <span className="font-normal opacity-70">({lang === 'sw' ? 'si lazima' : 'optional'})</span></span>
                        <input name="description" defaultValue={linkEditor.description} placeholder={lang === 'sw' ? 'Mfano: Database na Authentication' : 'Example: Database and Authentication'} className={`odl-link-field ${inputClass}`} />
                      </label>
                    </div>
                    <div className="mt-6 grid grid-cols-2 gap-3">
                      <ActionButton onClick={() => setLinkEditor(null)}>{lang === 'sw' ? 'Ghairi' : 'Cancel'}</ActionButton>
                      <ActionButton variant="primary" submit>{lang === 'sw' ? 'Hifadhi' : 'Save'}</ActionButton>
                    </div>
                  </form>
                </div>
              )}
            </>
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
            <div className="odl-drawer-header flex items-start gap-3 border-b border-slate-100 p-5">
              <div className="min-w-0 flex-1">
                <h2 id="drawer-title" className="truncate text-lg font-bold">{shopName(drawerShop)}</h2>
                <p className="truncate text-xs text-slate-500">{drawerShop.owner_email || '-'} · {drawerShop.phone || '-'}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <StatusBadge status={drawerShop.status} />
                  <HealthBadge health={drawerShop.health} t={t} />
                </div>
              </div>
              <button type="button" onClick={() => setDrawerId(null)} aria-label={t('d_close')} className="odl-drawer-close flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500">
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-5">
              <div className="grid grid-cols-2 gap-3">
                <div className="odl-drawer-stat">
                  <p>{t('d_products')}</p>
                  <strong>{detailLoading && !detail ? t('d_loading') : detail?.productsCount ?? 0}</strong>
                </div>
                <div className="odl-drawer-stat">
                  <p>{t('d_plan')}</p>
                  <strong>
                    {(drawerShop.subscription_state === 'active' ? t('plan_paid') : drawerShop.subscription_state === 'expired' ? t('plan_expired') : t('plan_trial'))}
                    {' • '}
                    {drawerShop.expiry.label}
                  </strong>
                </div>
              </div>
              <div className="odl-drawer-joined">
                <span>{t('d_joined')}</span>
                <strong>{fmtDate(drawerShop.created_at, lang)}</strong>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <ShopActions shop={drawerShop} busy={busy} onToggle={toggleActive} onAction={act} onPay={openPay} onDelete={openDeleteShop} t={t} />
                {waLink(drawerShop.phone, '') && (
                  <a href={waLink(drawerShop.phone, '')} target="_blank" rel="noopener noreferrer" className={`${btnBase} ${btnVariants.secondary}`}>
                    <Send size={14} />
                    {t('d_wa')}
                  </a>
                )}
              </div>

              <section className="odl-drawer-section">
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
                  <div className="mt-3"><SkeletonLoader label={t('d_loading')} size={18} inline /></div>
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

              <section className="odl-drawer-section">
                <h3 className="mb-2 text-sm font-bold">{t('d_pay')}</h3>
                {(detail?.payments || []).length === 0 ? (
                  <p className="text-xs text-slate-400">{t('d_no_pay')}</p>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {detail.payments.map((p) => (
                      <li key={p.id} className="flex items-center justify-between gap-3 py-2 text-xs">
                        <div className="min-w-0">
                          <p className="font-semibold">{fmtDateTime(p.paid_at || p.created_at, lang)}</p>
                          <p className="truncate text-slate-400">
                            {p.source === 'subscription' ? 'Subscription' : t(`pm_${p.method}`)}
                            {p.reference ? ` • ${p.reference}` : ''}
                          </p>
                        </div>
                        <p className="shrink-0 font-bold text-emerald-700">{fmtMoney(p.amount)}</p>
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

      {/* Modal ya kufuta duka kabisa */}
      {deleteShopTarget && (
        <div
          className="fixed inset-0 z-[55] flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setDeleteShopTarget(null)
          }}
        >
          <div role="alertdialog" aria-modal="true" aria-labelledby="delete-shop-title" aria-describedby="delete-shop-description" className="odl-pop w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <Trash2 size={23} />
            </div>
            <h2 id="delete-shop-title" className="mt-5 text-xl font-bold">{t('m_del_t')}</h2>
            <p id="delete-shop-description" className="mt-2 text-sm leading-6 text-slate-500">{t('m_del_d', { name: shopName(deleteShopTarget) })}</p>
            <label className="mt-5 block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-600">{t('m_del_confirm', { name: shopName(deleteShopTarget) })}</span>
              <input autoFocus value={deleteConfirmText} onChange={(e) => setDeleteConfirmText(e.target.value)} placeholder={shopName(deleteShopTarget)} className={inputClass} />
            </label>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setDeleteShopTarget(null)} className="odl-tap min-h-11 rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-600 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500">
                {t('m_cancel')}
              </button>
              <button type="button" disabled={!!busy || deleteConfirmText.trim() !== shopName(deleteShopTarget)} onClick={confirmDeleteShop} className="odl-tap inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 disabled:opacity-50">
                {busy?.key === 'delete_shop' && <Spinner />}
                {t('m_yes_del')}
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















