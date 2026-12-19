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
