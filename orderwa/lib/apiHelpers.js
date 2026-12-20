const buckets = (globalThis.__odalinkRateLimitBuckets ??= new Map())

export function getClientIp(request) {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0].trim()
  return request.headers.get('x-real-ip') || 'unknown'
}

export function rateLimit(key, limit, windowMs) {
  const now = Date.now()

  if (buckets.size > 5000) {
    for (const [bucketKey, bucket] of buckets.entries()) {
      if (bucket.resetAt <= now) buckets.delete(bucketKey)
    }
  }

  const current = buckets.get(key)
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return { ok: true, remaining: limit - 1, retryAfter: 0 }
  }

  current.count += 1
  if (current.count > limit) {
    return {
      ok: false,
      remaining: 0,
      retryAfter: Math.ceil((current.resetAt - now) / 1000),
    }
  }

  return {
    ok: true,
    remaining: limit - current.count,
    retryAfter: 0,
  }
}

export function errorResponse(message, status = 400, retryAfter = 0) {
  const headers = retryAfter > 0 ? { 'Retry-After': String(retryAfter) } : undefined
  return Response.json({ error: message }, { status, headers })
}

export function isUuid(value) {
  return typeof value === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
}

export function isOrderId(value) {
  return typeof value === 'string' && /^\d{1,20}$/.test(value)
}
