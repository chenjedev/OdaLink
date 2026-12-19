'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  LayoutDashboard,
  Store,
  Bell,
  MessageSquare,
  Megaphone,
  Link2,
  Settings,
  Menu,
  X,
  Search,
  CheckCircle2,
  AlertCircle,
  Power,
  Plus,
  CreditCard,
  LoaderCircle,
  ShieldCheck,
  ShoppingBag,
  Activity,
  Clock3,
  LogOut,
  Copy,
  Send,
  ExternalLink,
  UserPlus,
  CalendarX2,
  PackageOpen,
  Sun,
  Moon,
} from 'lucide-react'
import { supabase } from '../../lib/supabase'

const DAY = 86400000
const TEMPLATE_KEY = 'odalink_admin_templates'
const LANG_KEY = 'odalink_admin_lang'
const THEME_KEY = 'odalink_admin_theme'
const AVATARS = ['🛍️', '👗', '👟', '🧵', '🏪', '👜', '🧢', '💄', '🧣', '👚']

/* ------------------------------------------------------------------ */
/* Tafsiri / Translations                                             */
/* ------------------------------------------------------------------ */
const I18N = {
  sw: {
    nav_overview: 'Muhtasari', nav_shops: 'Maduka', nav_notifications: 'Taarifa',
    nav_reminders: 'Reminder', nav_broadcast: 'Ujumbe kwa wote', nav_links: 'Links muhimu', nav_settings: 'Mipangilio',
    menu_open: 'Fungua menyu', menu_close: 'Funga menyu', menu_main: 'Menyu kuu',
    theme_toggle: 'Badilisha mwonekano (mwanga/giza)', lang_label: 'Lugha',
    bell_label: 'Taarifa: {n} zinazohitaji umakini',
    st_active: 'Hai', st_expiring: 'Inakaribia kuisha', st_expired: 'Muda umeisha', st_disabled: 'Imezimwa',
    exp_none: 'Hakuna tarehe', exp_bad: 'Tarehe haijulikani', exp_ago: 'Imeisha siku {n} zilizopita',
    exp_today: 'Inaisha leo', exp_left: 'Siku {n} zimebaki',
    g_morning: 'Habari za asubuhi', g_afternoon: 'Habari za mchana', g_evening: 'Habari za jioni', g_night: 'Usiku mwema',
    boss: 'Bosi',
    quips: [
      'Leo ni siku nzuri ya kuuza.',
      'Maduka yanakusubiri, mkuu.',
      'Kahawa kwanza, dashboard baadaye. ☕',
      'Oda hazijilipi zenyewe, ila tunajaribu.',
      'Tuko kazini, hatuko likizo.',
    ],
    hero_urgent: 'Una taarifa {n} zinazohitaji umakini 👀',
    hero_ok: 'Kila kitu kiko shwari ✨',
    c_shops: 'Maduka', c_shops_d: 'Yote yaliyosajiliwa', c_orders: 'Oda zote', c_orders_d: 'Zilizopokelewa',
    c_active: 'Maduka hai', c_active_d: 'Yanapokea oda', c_exp: 'Yanakaribia kuisha', c_exp_d: 'Ndani ya siku 7',
    o_attention: 'Yanayohitaji umakini', o_attention_s: 'Kutoka kwenye data ya sasa ya maduka', o_all: 'Ona zote',
    o_ok_t: 'Kila kitu kiko shwari', o_ok_x: 'Hakuna duka linalohitaji umakini. Kunywa chai ☕',
    o_top: 'Maduka yenye oda nyingi', o_top_s: 'Maduka 5 ya juu',
    o_noorders_t: 'Hakuna oda bado', o_noorders_x: 'Wauzaji wanaanza taratibu. Subiri kidogo...',
    s_title: 'Maduka yote', s_sub: '{a} kati ya {b}', s_search_l: 'Tafuta duka kwa jina, barua pepe au simu',
    s_search_p: 'Tafuta duka, email au simu...', s_clear: 'Futa utafutaji',
    f_all: 'Zote', f_active: 'Hai', f_expiring: 'Yanakaribia kuisha', f_expired: 'Yameisha', f_disabled: 'Yamezimwa',
    th_shop: 'Duka', th_owner: 'Mmiliki', th_orders: 'Oda', th_plan: 'Mpango', th_expiry: 'Muda wa huduma', th_status: 'Hali', th_actions: 'Hatua',
    m_orders: 'ODA', m_plan: 'MPANGO', m_expiry: 'MUDA',
    s_none_t: 'Hakuna maduka bado', s_none_x: 'Maduka yatakayojiunga yataonekana hapa.',
    s_nores_t: 'Hatukupata kitu', s_nores_x: 'Hata darubini haikuona. Jaribu neno au kichujio kingine.', s_clearf: 'Ondoa vichujio',
    a_disable: 'Zima', a_enable: 'Washa', a_plus: '+30 siku', a_paid: 'Paid',
    n_title: 'Taarifa', n_sub: 'Zinatengenezwa kutoka data ya maduka. Tatizo likitatuliwa, taarifa inaondoka yenyewe.',
    n_none_t: 'Kimya kabisa', n_none_x: 'Hakuna taarifa. Kila kitu kiko sawa.',
    n_expired: '{name}: muda umeisha', n_soon: '{name}: inakaribia kuisha', n_new: 'Duka jipya: {name}',
    n_new_x: 'Limejiunga {date}', n_idle: '{name}: hakuna oda bado',
    n_idle_x: 'Limekaa zaidi ya siku 7 bila oda. Huenda anahitaji msaada.',
    n_remind: 'Tuma reminder', n_view: 'Angalia duka',
    r_title: 'Reminder za mkono', r_sub: 'Bonyeza WhatsApp ili kufungua mazungumzo na ujumbe tayari umeandikwa. Unabonyeza Send mwenyewe.',
    r_due: 'Zinazohitaji', r_all: 'Maduka yote', r_none_t: 'Hakuna wa kukumbushwa', r_none_x: 'Wote wako sawa. Kazi nzuri! 🎉',
    r_nophone: 'Hana namba ya simu', r_send: 'Tuma WhatsApp', r_bad: 'Namba haijakamilika', r_copy: 'Nakili',
    r_tpl: 'Templates za ujumbe', r_tpl_s: 'Zinahifadhiwa kwenye browser hii. Tumia {jina}, {tarehe} na {siku}.',
    tpl_expiring: 'Muda unakaribia kuisha', tpl_expiring_h: 'Kwa maduka yanayokaribia kuisha muda',
    tpl_expired: 'Muda umeisha', tpl_expired_h: 'Kwa maduka ambayo muda wake umeisha',
    tpl_welcome: 'Karibu (duka jipya)', tpl_welcome_h: 'Kuwakaribisha wauzaji wapya', r_reset: 'Rejesha ya awali',
    r_auto: 'Reminder za kiotomatiki',
    r_auto_1: 'Bado hazijawashwa. Zinahitaji vitu viwili ambavyo havipo bado: kazi inayoendeshwa kila siku (Vercel Cron) na njia ya kutuma (barua pepe kupitia Resend, au WhatsApp Business API).',
    r_auto_2: 'Hatua inayofuata ni barua pepe kupitia Resend, kwa sababu tayari unaitumia kwa OTP. WhatsApp ya kiotomatiki inahitaji akaunti ya Business na idhini ya Meta.',
    b_compose: 'Andika ujumbe', b_compose_s: 'Tumia {jina} kuweka jina la duka kwa kila mpokeaji.',
    b_aud: 'Wapokeaji', b_all: 'Maduka yote', b_active: 'Yaliyo hai', b_expiring: 'Yanayokaribia kuisha',
    b_expired: 'Yaliyoisha muda', b_disabled: 'Yaliyozimwa', b_msg: 'Ujumbe',
    b_copy_n: 'Nakili namba zote', b_copy_m: 'Nakili ujumbe',
    b_warn: 'WhatsApp haikuruhusu kutuma ujumbe kwa watu wengi kwa mkupuo bila WhatsApp Business API. Kwa sasa bonyeza kitufe cha kila mpokeaji hapa chini, au tumia namba zilizonakiliwa kutengeneza WhatsApp Broadcast List.',
    b_rec: 'Wapokeaji ({n})', b_none_t: 'Hakuna wapokeaji', b_none_x: 'Hakuna duka linalolingana na kundi ulilochagua.', b_wa: 'WhatsApp',
    l_site: 'Tovuti yako ya OdaLink', l_supabase: 'Database, Auth na Storage', l_vercel: 'Deploys, logs na environment variables',
    l_github: 'Code ya OdaLink', l_resend: 'Barua pepe za OTP', l_spaceship: 'Domain na DNS', l_pesapal: 'Malipo ya mtandaoni (baadaye)',
    t_account: 'Akaunti', t_as: 'Umeingia kama', t_out: 'Toka', t_tpl: 'Templates', t_tpl_s: 'Rejesha ujumbe wote kwa maneno ya awali.',
    t_tpl_btn: 'Rejesha templates zote', t_about: 'Kuhusu mfumo',
    t_b1: 'Siku za majaribio kwa duka jipya: 30 (zinabadilishwa kwenye database).',
    t_b2: 'Kitufe cha "+30 siku" kinaongeza siku 30 kuanzia leo au kuanzia expiry ya sasa, kipi kikubwa.',
    t_b3: 'Kuzima duka kunabadilisha hali yake tu. Kuzuia oda za wateja kunahitaji hatua inayofuata kwenye ukurasa wa duka la umma.',
    t_hint: 'Bonyeza nembo mara 5 upate zawadi 🎁',
    m_en_t: 'Washa duka?', m_en_d: 'Una uhakika unataka kuwasha duka "{name}"?',
    m_dis_t: 'Zima duka?', m_dis_d: 'Duka "{name}" litawekwa kama limezimwa. Kuzuia oda za wateja bado hakujawashwa.',
    m_cancel: 'Ghairi', m_yes_en: 'Ndiyo, washa duka', m_yes_dis: 'Ndiyo, zima duka',
    x_load: 'Imeshindikana kupakia data. Jaribu tena.', x_net: 'Kagua intaneti kisha ujaribu tena.',
    x_act: 'Hatua imeshindikana. Jaribu tena.', x_close: 'Funga taarifa',
    toast_paid: 'Pesa imeingia! 💰 Duka sasa ni la kulipwa.', toast_extend: 'Siku 30 zaidi! Muuzaji atakushukuru 🙌',
    toast_enabled: 'Duka limeamka! ☀️', toast_disabled: 'Duka limelala usingizi 😴',
    toast_copied: 'Imenakiliwa 📋', toast_numbers: 'Namba zimenakiliwa 📋', toast_copy_fail: 'Imeshindikana kunakili. Jaribu kuchagua maandishi mwenyewe.',
    toast_reset: 'Templates zimerejeshwa ✅', toast_party: 'Umegundua siri! 🎉 Wewe ni Bosi wa kweli.',
    exp_word: 'siku',
  },
  en: {
    nav_overview: 'Overview', nav_shops: 'Shops', nav_notifications: 'Alerts',
    nav_reminders: 'Reminders', nav_broadcast: 'Message everyone', nav_links: 'Quick links', nav_settings: 'Settings',
    menu_open: 'Open menu', menu_close: 'Close menu', menu_main: 'Main menu',
    theme_toggle: 'Switch theme (light/dark)', lang_label: 'Language',
    bell_label: 'Alerts: {n} need attention',
    st_active: 'Active', st_expiring: 'Expiring soon', st_expired: 'Expired', st_disabled: 'Disabled',
    exp_none: 'No date', exp_bad: 'Unknown date', exp_ago: 'Expired {n} days ago',
    exp_today: 'Expires today', exp_left: '{n} days left',
    g_morning: 'Good morning', g_afternoon: 'Good afternoon', g_evening: 'Good evening', g_night: 'Good night',
    boss: 'Boss',
    quips: [
      "Today's a great day to sell.",
      'The shops are waiting for you, chief.',
      'Coffee first, dashboard later. ☕',
      "Orders don't pay for themselves, but we're trying.",
      "We're at work, not on holiday.",
    ],
    hero_urgent: '{n} alerts need your attention 👀',
    hero_ok: 'Everything looks smooth ✨',
    c_shops: 'Shops', c_shops_d: 'All registered', c_orders: 'Total orders', c_orders_d: 'Received so far',
    c_active: 'Active shops', c_active_d: 'Taking orders', c_exp: 'Expiring soon', c_exp_d: 'Within 7 days',
    o_attention: 'Needs attention', o_attention_s: 'From the current shop data', o_all: 'See all',
    o_ok_t: 'All smooth', o_ok_x: 'No shop needs attention. Have some tea ☕',
    o_top: 'Top shops by orders', o_top_s: 'Top 5 shops',
    o_noorders_t: 'No orders yet', o_noorders_x: 'Sellers are warming up. Hang tight...',
    s_title: 'All shops', s_sub: '{a} of {b}', s_search_l: 'Search shops by name, email or phone',
    s_search_p: 'Search shop, email or phone...', s_clear: 'Clear search',
    f_all: 'All', f_active: 'Active', f_expiring: 'Expiring soon', f_expired: 'Expired', f_disabled: 'Disabled',
    th_shop: 'Shop', th_owner: 'Owner', th_orders: 'Orders', th_plan: 'Plan', th_expiry: 'Service until', th_status: 'Status', th_actions: 'Actions',
    m_orders: 'ORDERS', m_plan: 'PLAN', m_expiry: 'EXPIRES',
    s_none_t: 'No shops yet', s_none_x: 'Shops that join will show up here.',
    s_nores_t: 'Found nothing', s_nores_x: "Even the magnifying glass came up empty. Try another word or filter.", s_clearf: 'Clear filters',
    a_disable: 'Disable', a_enable: 'Enable', a_plus: '+30 days', a_paid: 'Paid',
    n_title: 'Alerts', n_sub: 'Built from shop data. Once an issue is fixed, its alert disappears on its own.',
    n_none_t: 'Total silence', n_none_x: 'No alerts. Everything is fine.',
    n_expired: '{name}: expired', n_soon: '{name}: expiring soon', n_new: 'New shop: {name}',
    n_new_x: 'Joined {date}', n_idle: '{name}: no orders yet',
    n_idle_x: 'Over 7 days without an order. They may need help.',
    n_remind: 'Send reminder', n_view: 'View shop',
    r_title: 'Manual reminders', r_sub: 'Tap WhatsApp to open a chat with the message already written. You press Send yourself.',
    r_due: 'Need one', r_all: 'All shops', r_none_t: 'Nobody to remind', r_none_x: 'Everyone is fine. Nice work! 🎉',
    r_nophone: 'No phone number', r_send: 'Send on WhatsApp', r_bad: 'Incomplete number', r_copy: 'Copy',
    r_tpl: 'Message templates', r_tpl_s: 'Saved in this browser. Use {jina} (name), {tarehe} (date) and {siku} (days).',
    tpl_expiring: 'Expiring soon', tpl_expiring_h: 'For shops close to expiring',
    tpl_expired: 'Expired', tpl_expired_h: 'For shops whose time has run out',
    tpl_welcome: 'Welcome (new shop)', tpl_welcome_h: 'To welcome new sellers', r_reset: 'Restore default',
    r_auto: 'Automatic reminders',
    r_auto_1: "Not switched on yet. They need two things that don't exist yet: a job that runs daily (Vercel Cron) and a way to send (email via Resend, or the WhatsApp Business API).",
    r_auto_2: "The next step is email via Resend, since you already use it for OTP. Automatic WhatsApp needs a Business account and Meta's approval.",
    b_compose: 'Write a message', b_compose_s: 'Use {jina} to insert each recipient\'s shop name.',
    b_aud: 'Recipients', b_all: 'All shops', b_active: 'Active ones', b_expiring: 'Expiring soon',
    b_expired: 'Expired ones', b_disabled: 'Disabled ones', b_msg: 'Message',
    b_copy_n: 'Copy all numbers', b_copy_m: 'Copy message',
    b_warn: 'WhatsApp does not let you message many people at once without the WhatsApp Business API. For now, tap each recipient below, or use the copied numbers to build a WhatsApp Broadcast List.',
    b_rec: 'Recipients ({n})', b_none_t: 'No recipients', b_none_x: 'No shop matches the group you picked.', b_wa: 'WhatsApp',
    l_site: 'Your OdaLink website', l_supabase: 'Database, Auth and Storage', l_vercel: 'Deploys, logs and environment variables',
    l_github: 'OdaLink code', l_resend: 'OTP emails', l_spaceship: 'Domain and DNS', l_pesapal: 'Online payments (later)',
    t_account: 'Account', t_as: 'Signed in as', t_out: 'Sign out', t_tpl: 'Templates', t_tpl_s: 'Restore every message to its original wording.',
    t_tpl_btn: 'Restore all templates', t_about: 'About the system',
    t_b1: 'Trial days for a new shop: 30 (changed in the database).',
    t_b2: 'The "+30 days" button adds 30 days from today or from the current expiry, whichever is later.',
    t_b3: 'Disabling a shop only changes its status. Blocking customer orders needs the next step on the public shop page.',
    t_hint: 'Tap the logo 5 times for a surprise 🎁',
    m_en_t: 'Enable shop?', m_en_d: 'Are you sure you want to enable "{name}"?',
    m_dis_t: 'Disable shop?', m_dis_d: '"{name}" will be marked as disabled. Blocking customer orders is not switched on yet.',
    m_cancel: 'Cancel', m_yes_en: 'Yes, enable shop', m_yes_dis: 'Yes, disable shop',
    x_load: 'Could not load data. Please try again.', x_net: 'Check your internet and try again.',
    x_act: 'That did not work. Please try again.', x_close: 'Dismiss',
    toast_paid: 'Cha-ching! 💰 The shop is now on a paid plan.', toast_extend: '30 more days! The seller will love you 🙌',
    toast_enabled: 'The shop is awake! ☀️', toast_disabled: 'The shop is taking a nap 😴',
    toast_copied: 'Copied 📋', toast_numbers: 'Numbers copied 📋', toast_copy_fail: 'Could not copy. Try selecting the text yourself.',
    toast_reset: 'Templates restored ✅', toast_party: "You found the secret! 🎉 A true Boss.",
    exp_word: 'days',
  },
}

const DEFAULT_TEMPLATES = {
  sw: {
    expiring: 'Habari {jina}, muda wa huduma yako ya OdaLink unaisha {tarehe} ({siku}). Ili duka lako liendelee kupokea oda bila kikwazo, tafadhali tuandikie hapa upate maelekezo ya malipo. Asante!',
    expired: 'Habari {jina}, muda wa huduma yako ya OdaLink uliisha {tarehe}. Duka lako linaweza kusimama kupokea oda hadi ufanye malipo. Tuandikie hapa tukusaidie kuliwasha tena. Asante!',
    welcome: 'Karibu OdaLink, {jina}! Duka lako sasa liko tayari. Ukihitaji msaada wowote wa kuweka bidhaa au kupokea oda, tuandikie hapa wakati wowote.',
    broadcast: 'Habari {jina}, tuna taarifa mpya kutoka OdaLink: ',
  },
  en: {
    expiring: 'Hi {jina}, your OdaLink service ends on {tarehe} ({siku}). To keep your shop taking orders without interruption, please message us here for payment instructions. Thank you!',
    expired: 'Hi {jina}, your OdaLink service ended on {tarehe}. Your shop may stop taking orders until payment is made. Message us here and we will help you switch it back on. Thank you!',
    welcome: 'Welcome to OdaLink, {jina}! Your shop is ready. If you need any help adding products or receiving orders, message us here any time.',
    broadcast: 'Hi {jina}, we have news from OdaLink: ',
  },
}

const TEMPLATE_IDS = ['expiring', 'expired', 'welcome']

const NAV = [
  { id: 'overview', icon: LayoutDashboard },
  { id: 'shops', icon: Store },
  { id: 'notifications', icon: Bell },
  { id: 'reminders', icon: MessageSquare },
  { id: 'broadcast', icon: Megaphone },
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
/* CSS: dark mode (kwa kubadilisha rangi za Tailwind) + animations      */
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
.odl-dark .text-emerald-700,.odl-dark .text-emerald-600{color:#6ee7b7}
.odl-dark .text-red-700,.odl-dark .text-red-600{color:#fca5a5}
.odl-dark .text-amber-700,.odl-dark .text-amber-600,.odl-dark .text-amber-800{color:#fcd34d}
.odl-dark .text-blue-600{color:#93c5fd}.odl-dark .text-violet-600{color:#c4b5fd}
.odl-dark .bg-emerald-600 .text-emerald-600,.odl-dark .bg-emerald-600.text-white{color:#fff}
@keyframes odl-in{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@keyframes odl-pop{from{opacity:0;transform:scale(.9) rotate(-8deg)}to{opacity:1;transform:none}}
@keyframes odl-ring{0%,60%,100%{transform:rotate(0)}10%{transform:rotate(16deg)}20%{transform:rotate(-14deg)}30%{transform:rotate(10deg)}40%{transform:rotate(-8deg)}50%{transform:rotate(4deg)}}
@keyframes odl-bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
@keyframes odl-wave{0%,60%,100%{transform:rotate(0)}10%,30%{transform:rotate(16deg)}20%,40%{transform:rotate(-8deg)}50%{transform:rotate(10deg)}}
@keyframes odl-fall{from{transform:translateY(-8vh) rotate(0);opacity:1}to{transform:translateY(108vh) rotate(720deg);opacity:.9}}
@keyframes odl-glow{0%,100%{box-shadow:0 0 0 0 rgb(16 185 129 / .5)}50%{box-shadow:0 0 0 7px rgb(16 185 129 / 0)}}
@media (prefers-reduced-motion:no-preference){
.odl-view{animation:odl-in .35s ease both}
.odl-item{animation:odl-in .45s ease both}
.odl-pop{animation:odl-pop .25s ease-out both}
.odl-ring{animation:odl-ring 2.6s ease-in-out infinite;transform-origin:top center}
.odl-bounce{animation:odl-bounce 1.8s ease-in-out infinite}
.odl-wave{display:inline-block;animation:odl-wave 2.4s ease-in-out infinite;transform-origin:70% 70%}
.odl-glow{animation:odl-glow 2s ease-out infinite}
.odl-confetti{position:fixed;top:0;animation:odl-fall var(--d) linear var(--delay) forwards}
.odl-lift{transition:transform .2s ease,box-shadow .2s ease}
.odl-lift:hover{transform:translateY(-3px)}
.odl-tap{transition:transform .12s ease,background-color .15s ease}
.odl-tap:active{transform:scale(.95)}
.odl-avatar{transition:transform .25s ease}
.odl-row:hover .odl-avatar{transform:rotate(-10deg) scale(1.15)}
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

function fmtDate(value, lang) {
  if (!value) return '-'
  return new Date(value).toLocaleDateString(lang === 'sw' ? 'sw-TZ' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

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

function buildNotifications(shops, now, t) {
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
      list.push({ id: `new-${shop.id}`, severity: 'blue', icon: UserPlus, title: t('n_new', { name }), text: t('n_new_x', { date: fmtDate(shop.created_at, t('exp_word') === 'siku' ? 'sw' : 'en') }), shop, due: false })
    } else if (created && shop.is_active && shop.orders_count === 0 && now - created > 7 * DAY) {
      list.push({ id: `idle-${shop.id}`, severity: 'slate', icon: PackageOpen, title: t('n_idle', { name }), text: t('n_idle_x'), shop, due: false })
    }
  }

  const order = { red: 0, amber: 1, blue: 2, slate: 3 }
  return list.sort((a, b) => order[a.severity] - order[b.severity])
}

const SEVERITY = {
  red: 'bg-red-50 text-red-600',
  amber: 'bg-amber-50 text-amber-600',
  blue: 'bg-blue-50 text-blue-600',
  slate: 'bg-slate-100 text-slate-500',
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

function SummaryCard({ title, value, description, icon: Icon, color, delay }) {
  const colors = {
    emerald: 'bg-emerald-50 text-emerald-600',
    blue: 'bg-blue-50 text-blue-600',
    violet: 'bg-violet-50 text-violet-600',
    amber: 'bg-amber-50 text-amber-600',
  }
  return (
    <div className="odl-item odl-lift rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md" style={{ animationDelay: `${delay}ms` }}>
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${colors[color]}`}>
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
        <button type="button" onClick={onLogo} aria-label="OdaLink" className="odl-tap flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500">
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

function ShopActions({ shop, busy, onToggle, onAction, t }) {
  const locked = !!busy
  const is = (key) => busy?.id === shop.id && busy.key === key

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <ActionButton variant={shop.is_active ? 'danger' : 'primary'} disabled={locked} loading={is('set_active')} onClick={() => onToggle(shop)}>
        <Power size={14} />
        {shop.is_active ? t('a_disable') : t('a_enable')}
      </ActionButton>
      <ActionButton disabled={locked} loading={is('extend_30')} onClick={() => onAction(shop.id, { action: 'extend_30' })}>
        <Plus size={14} />
        {t('a_plus')}
      </ActionButton>
      <ActionButton variant="primary" disabled={locked || shop.plan === 'paid'} loading={is('set_plan')} onClick={() => onAction(shop.id, { action: 'set_plan', value: 'paid' })}>
        <CreditCard size={14} />
        {t('a_paid')}
      </ActionButton>
    </div>
  )
}

const stagger = (i) => ({ animationDelay: `${Math.min(i, 10) * 45}ms` })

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
  const [now, setNow] = useState(() => Date.now())
  const [loading, setLoading] = useState(true)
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

  useEffect(() => {
    load()
  }, [load])

  // Lugha na mwonekano vilivyohifadhiwa
  useEffect(() => {
    try {
      const savedLang = localStorage.getItem(LANG_KEY)
      if (savedLang === 'sw' || savedLang === 'en') setLang(savedLang)

      const savedTheme = localStorage.getItem(THEME_KEY)
      if (savedTheme === 'dark' || savedTheme === 'light') setTheme(savedTheme)
      else if (window.matchMedia('(prefers-color-scheme: dark)').matches) setTheme('dark')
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

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 4000)
    return () => clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    return () => clearTimeout(confettiTimer.current)
  }, [])

  useEffect(() => {
    if (!confirmShop && !menuOpen) return

    if (confirmShop) cancelRef.current?.focus()

    function onKey(event) {
      if (event.key !== 'Escape') return
      setConfirmShop(null)
      setMenuOpen(false)
    }

    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [confirmShop, menuOpen])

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

  async function act(id, payload) {
    if (busy) return
    setBusy({ id, key: payload.action })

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
        await load()

        if (payload.action === 'set_plan') {
          notify('success', t('toast_paid'))
          fireConfetti(false)
        } else if (payload.action === 'extend_30') {
          notify('success', t('toast_extend'))
        } else {
          notify('success', t(payload.value ? 'toast_enabled' : 'toast_disabled'))
        }
      }
    } catch {
      notify('error', t('x_net'))
    } finally {
      setBusy(null)
    }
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
    setSearch(shopName(shop))
    setActiveFilter('all')
    selectView('shops')
  }

  const list = useMemo(
    () =>
      shops.map((shop) => {
        const expiry = getExpiryInfo(shop.expires_at, now, t)
        return {
          ...shop,
          expiry,
          status: getStatus(shop, expiry, t),
          dateText: fmtDate(shop.expires_at, lang),
        }
      }),
    [shops, now, t, lang]
  )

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

  const notifications = useMemo(() => buildNotifications(list, now, t), [list, now, t])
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

  const textareaClass =
    'w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm leading-6 text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100'

  const audienceOptions = ['all', 'active', 'expiring', 'expired', 'disabled']

  return (
    <div className={`${rootClass} lg:pl-64`}>
      <style>{CSS}</style>

      {/* Sidebar ya desktop */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-200 lg:block">
        <Sidebar view={view} onSelect={selectView} notifCount={urgentCount} onLogo={onLogo} t={t} />
      </aside>

      {/* Drawer ya simu */}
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
              <section className="odl-item overflow-hidden rounded-3xl p-6 text-white shadow-sm sm:p-8" style={{ background: 'linear-gradient(135deg, #059669, #0d9488)' }}>
                <p className="text-2xl font-bold tracking-tight sm:text-3xl">
                  {greeting}, {t('boss')}! <span className="odl-wave" aria-hidden="true">👋</span>
                </p>
                <p className="mt-2 text-sm text-emerald-50 sm:text-base">{t('quips')[quipIndex]}</p>
                <p className="mt-4 inline-flex rounded-full bg-white/20 px-3 py-1.5 text-xs font-semibold backdrop-blur">
                  {urgentCount > 0 ? t('hero_urgent', { n: urgentCount }) : t('hero_ok')}
                </p>
              </section>

              <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                <SummaryCard title={t('c_shops')} value={stats.total} description={t('c_shops_d')} icon={Store} color="emerald" delay={0} />
                <SummaryCard title={t('c_orders')} value={stats.orders} description={t('c_orders_d')} icon={ShoppingBag} color="blue" delay={60} />
                <SummaryCard title={t('c_active')} value={stats.active} description={t('c_active_d')} icon={Activity} color="violet" delay={120} />
                <SummaryCard title={t('c_exp')} value={stats.expiring} description={t('c_exp_d')} icon={Clock3} color="amber" delay={180} />
              </section>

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
                        <li key={n.id} className="odl-item flex items-start gap-3 px-5 py-3" style={stagger(i)}>
                          <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${SEVERITY[n.severity]}`}>
                            <n.icon size={17} />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">{n.title}</p>
                            <p className="text-xs text-slate-500">{n.text}</p>
                          </div>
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
                        <li key={shop.id} className="odl-item odl-row flex items-center gap-3 px-5 py-3" style={stagger(index)}>
                          <span className="odl-avatar flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-lg" aria-hidden="true">
                            {avatarFor(shop.id)}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold">{shopName(shop)}</p>
                            <p className="truncate text-xs text-slate-500">{shop.owner_email || '-'}</p>
                          </div>
                          <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-sm font-bold">{shop.orders_count}</span>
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
            <Panel title={t('s_title')} subtitle={t('s_sub', { a: filteredShops.length, b: list.length })}>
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
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="odl-avatar flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-xl" aria-hidden="true">
                              {avatarFor(shop.id)}
                            </span>
                            <div className="min-w-0">
                              <h3 className="truncate font-bold">{shopName(shop)}</h3>
                              <p className="truncate text-xs text-slate-500">{shop.owner_email || '-'}</p>
                              <p className="text-xs text-slate-400">{shop.phone || '-'}</p>
                            </div>
                          </div>
                          <StatusBadge status={shop.status} />
                        </div>
                        <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-xs">
                          <div><p className="text-slate-400">{t('m_orders')}</p><p className="mt-1 font-bold">{shop.orders_count}</p></div>
                          <div><p className="text-slate-400">{t('m_plan')}</p><p className="mt-1 font-bold">{shop.plan}</p></div>
                          <div><p className="text-slate-400">{t('m_expiry')}</p><p className="mt-1 font-bold">{shop.dateText}</p></div>
                        </div>
                        <p className="text-xs text-slate-500">{shop.expiry.label}</p>
                        <ShopActions shop={shop} busy={busy} onToggle={toggleActive} onAction={act} t={t} />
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
                              <div className="flex items-center gap-3">
                                <span className="odl-avatar flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-lg" aria-hidden="true">
                                  {avatarFor(shop.id)}
                                </span>
                                <div>
                                  <p className="whitespace-nowrap text-sm font-semibold">{shopName(shop)}</p>
                                  <p className="mt-0.5 text-xs text-slate-400">/{shop.slug}</p>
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
                            <td className="px-4 py-4 text-xs font-semibold text-slate-700">{shop.plan}</td>
                            <td className="px-4 py-4">
                              <p className={`whitespace-nowrap text-xs font-semibold ${shop.expiry.expired ? 'text-red-600' : shop.status.type === 'expiring' ? 'text-amber-600' : 'text-slate-700'}`}>
                                {shop.dateText}
                              </p>
                              <p className="mt-0.5 whitespace-nowrap text-[11px] text-slate-400">{shop.expiry.label}</p>
                            </td>
                            <td className="px-4 py-4"><StatusBadge status={shop.status} /></td>
                            <td className="px-4 py-4">
                              <ShopActions shop={shop} busy={busy} onToggle={toggleActive} onAction={act} t={t} />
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

      {/* Modal ya uthibitisho */}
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
