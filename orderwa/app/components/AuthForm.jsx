'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft,
  Mail,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  LoaderCircle,
} from 'lucide-react'
import { supabase } from '../../lib/supabase'
import OtpInput from './OtpInput'

const cleanEmail = (email) => email.trim().toLowerCase()

const googleButtonStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 10,
  width: '100%',
  padding: '12px 16px',
  border: '1px solid #d1d5db',
  borderRadius: 12,
  background: '#fff',
  color: '#111827',
  fontSize: 15,
  fontWeight: 600,
  cursor: 'pointer',
}

const dividerStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  margin: '16px 0',
  color: '#94a3b8',
  fontSize: 13,
}

const dividerLineStyle = {
  flex: 1,
  height: 1,
  background: '#e2e8f0',
}

function GoogleLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  )
}

// mode: 'email' = hatua ya 1 (weka email), 'verify' = hatua ya 2 (weka code)
export default function AuthForm({ lang = 'en' }) {
  const router = useRouter()

  const [mode, setMode] = useState('email')
  const [language] = useState(lang === 'sw' ? 'sw' : 'en')

  const [email, setEmail] = useState('')
  const [feedback, setFeedback] = useState('')
  const [feedbackType, setFeedbackType] = useState('error')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // OTP verification
  const [otp, setOtp] = useState('')
  const [pendingEmail, setPendingEmail] = useState('')
  const [cooldown, setCooldown] = useState(0)
  const verifyingRef = useRef(false)

  // Hesabu sekunde za "Resend code"
  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(timer)
  }, [cooldown])

  const t = (en, sw) => (language === 'sw' ? sw : en)

  const emailIsValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  const otpIsValid = otp.length === 6
  const canSubmit = mode === 'verify' ? otpIsValid : emailIsValid

  function showError(message) {
    setFeedbackType('error')
    setFeedback(message)
  }

  function showSuccess(message) {
    setFeedbackType('success')
    setFeedback(message)
  }

  function friendlyError(message) {
    if (/rate limit|too many requests|too many attempts/i.test(message)) {
      return t(
        'Too many attempts. Please wait a few minutes and try again.',
        'Umejaribu mara nyingi. Subiri dakika chache kisha ujaribu tena.'
      )
    }

    if (/expired|invalid|otp|token/i.test(message)) {
      return t(
        'The code is wrong or has expired. Request a new one.',
        'Namba si sahihi au muda wake umeisha. Omba mpya.'
      )
    }

    return t(
      'Something went wrong. Please try again.',
      'Kuna hitilafu imetokea. Tafadhali jaribu tena.'
    )
  }

  async function handleGoogle() {
    if (isSubmitting) return

    setFeedback('')
    setIsSubmitting(true)

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/dashboard`,
        },
      })

      if (error) {
        showError(friendlyError(error.message))
        setIsSubmitting(false)
      }
    } catch (error) {
      console.error('Google sign-in error:', error)
      showError(
        t(
          'Unable to start Google sign-in. Check your connection and try again.',
          'Imeshindikana kuanza kuingia na Google. Kagua intaneti kisha ujaribu tena.'
        )
      )
      setIsSubmitting(false)
    }
  }

  // Hatua 1: tuma code kwenye email.
  // shouldCreateUser: true => email mpya inafungua akaunti, ya zamani inaingia.
  async function sendCode(targetEmail) {
    const { error } = await supabase.auth.signInWithOtp({
      email: targetEmail,
      options: { shouldCreateUser: true },
    })

    if (error) {
      showError(friendlyError(error.message))
      return false
    }

    return true
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (isSubmitting) return

    // Kwenye hatua ya code, Enter inathibitisha code
    if (mode === 'verify') {
      if (otp.length === 6) verifyCode(otp.trim())
      return
    }

    setFeedback('')

    if (!canSubmit) {
      showError(
        t(
          'Please enter a valid email.',
          'Tafadhali weka barua pepe sahihi.'
        )
      )
      return
    }

    setIsSubmitting(true)

    try {
      const target = cleanEmail(email)
      const ok = await sendCode(target)

      if (ok) {
        setPendingEmail(target)
        setOtp('')
        setCooldown(60)
        setMode('verify')
        showSuccess(
          t(
            'We sent a code to your email. Enter it below.',
            'Tumetuma namba kwenye email yako. Iweke hapa chini.'
          )
        )
      }
    } catch (error) {
      console.error('Authentication error:', error)
      showError(
        t(
          'Unable to complete your request. Check your connection and try again.',
          'Imeshindikana kukamilisha ombi lako. Kagua intaneti kisha ujaribu tena.'
        )
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  // Hatua 2: thibitisha code. Inaitwa moja kwa moja tarakimu ya 6 ikitimia.
  async function verifyCode(token) {
    if (verifyingRef.current || !pendingEmail) return

    verifyingRef.current = true
    setIsSubmitting(true)
    setFeedback('')

    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: pendingEmail,
        token,
        type: 'email',
      })

      if (error) {
        showError(friendlyError(error.message))
        setOtp('')
        return
      }

      if (!data.session) {
        showError(
          t(
            'Verification did not complete. Try again.',
            'Uthibitisho haujakamilika. Jaribu tena.'
          )
        )
        setOtp('')
        return
      }

      // Admin? Mpeleke /admin. Vinginevyo /dashboard.
      // Ukaguzi ukishindikana, rudi /dashboard (usimzuie user wa kawaida kuingia).
      const { data: adminRow, error: adminError } = await supabase
        .from('admins')
        .select('user_id')
        .eq('user_id', data.user.id)
        .maybeSingle()

      if (adminError) console.error('Admin check error:', adminError)

            console.log('ADMIN CHECK', { userId: data.user.id, adminRow, adminError })

      router.replace(adminRow ? '/admin' : '/dashboard')
      router.refresh()
    } catch (error) {
      console.error('Verify error:', error)
      showError(
        t(
          'Unable to verify. Check your connection and try again.',
          'Imeshindikana kuthibitisha. Kagua intaneti kisha ujaribu tena.'
        )
      )
    } finally {
      verifyingRef.current = false
      setIsSubmitting(false)
    }
  }

  async function handleResend() {
    if (cooldown > 0 || isSubmitting || !pendingEmail) return

    setFeedback('')
    setIsSubmitting(true)

    try {
      const ok = await sendCode(pendingEmail)

      if (ok) {
        setCooldown(60)
        setOtp('')
        showSuccess(t('A new code has been sent.', 'Namba mpya imetumwa.'))
      }
    } catch {
      showError(
        t(
          'Could not resend. Try again.',
          'Imeshindikana kutuma tena. Jaribu tena.'
        )
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  function goBackToEmail() {
    setMode('email')
    setFeedback('')
    setOtp('')
  }

  const title =
    mode === 'verify'
      ? t('Confirm your email', 'Thibitisha email yako')
      : t('Continue to OdaLink', 'Endelea na OdaLink')

  const description =
    mode === 'verify'
      ? t(
          'Enter the code sent to your email.',
          'Weka namba iliyotumwa kwenye email yako.'
        )
      : t(
          'Enter your email and we will send you a code. No password needed.',
          'Weka email yako, tutakutumia namba. Hakuna nenosiri.'
        )

  return (
    <section className="auth-card" aria-labelledby="auth-title">
      <div className="auth-card-topline">
        <span className="auth-card-icon" aria-hidden="true">
          {mode === 'verify' ? <ShieldCheck /> : <Mail />}
        </span>

        <span className="auth-card-label">ODALINK SELLER ACCOUNT</span>
      </div>

      <h1 id="auth-title" className="auth-title">
        {title}
      </h1>

      <p className="auth-description">{description}</p>

      {mode === 'email' && (
        <>
          <button
            type="button"
            style={googleButtonStyle}
            onClick={handleGoogle}
            disabled={isSubmitting}
          >
            <GoogleLogo />
            {t('Continue with Google', 'Endelea na Google')}
          </button>

          <div style={dividerStyle} aria-hidden="true">
            <span style={dividerLineStyle} />
            {t('or use email', 'au tumia email')}
            <span style={dividerLineStyle} />
          </div>
        </>
      )}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {mode === 'email' && (
          <div className="auth-field-grid auth-field-grid-single">
            <div className="auth-field auth-field-wide">
              <label className="auth-label" htmlFor="auth-email">
                <Mail aria-hidden="true" />
                {t('Email', 'Barua Pepe')}
              </label>

              <input
                className="auth-input"
                id="auth-email"
                name="email"
                type="email"
                autoComplete="email"
                inputMode="email"
                placeholder="eg. johndoe@gmail.com"
                value={email}
                onChange={(event) => {
                  setEmail(event.currentTarget.value)
                  setFeedback('')
                }}
                required
              />
            </div>
          </div>
        )}

        {mode === 'verify' && (
          <div className="auth-field-grid auth-field-grid-single">
            <div className="auth-field auth-field-wide">
              <label className="auth-label">
                <ShieldCheck aria-hidden="true" />
                {t('Code from your email', 'Namba kutoka kwenye email yako')}
              </label>

              <OtpInput
                value={otp}
                onChange={(v) => {
                  setOtp(v)
                  setFeedback('')
                }}
                onComplete={verifyCode}
                disabled={isSubmitting}
                hasError={feedbackType === 'error' && !!feedback}
              />

              <p className="auth-helper">
                {t('Sent to', 'Imetumwa kwa')} {pendingEmail}
              </p>
            </div>

            <div className="auth-form-utility">
              <button
                className="auth-text-button"
                type="button"
                onClick={handleResend}
                disabled={cooldown > 0 || isSubmitting}
              >
                {cooldown > 0
                  ? t(
                      `Resend code in ${cooldown}s`,
                      `Tuma tena baada ya sekunde ${cooldown}`
                    )
                  : t('Resend code', 'Tuma namba tena')}
              </button>
            </div>
          </div>
        )}

        <button
          className="auth-submit"
          type="submit"
          disabled={!canSubmit || isSubmitting}
        >
          {isSubmitting ? (
            <>
              <LoaderCircle className="auth-spinner" aria-hidden="true" />
              {mode === 'verify'
                ? t('Verifying...', 'Inathibitisha...')
                : t('Sending code...', 'Inatuma namba...')}
            </>
          ) : mode === 'verify' ? (
            t('Verify', 'Thibitisha')
          ) : (
            t('Send code', 'Tuma namba')
          )}
        </button>

        {feedback && (
          <p
            className={
              feedbackType === 'error'
                ? 'auth-feedback'
                : 'auth-feedback auth-feedback-success'
            }
            role="status"
            aria-live="polite"
          >
            {feedbackType === 'error' ? (
              <AlertCircle aria-hidden="true" />
            ) : (
              <CheckCircle2 aria-hidden="true" />
            )}
            {feedback}
          </p>
        )}
      </form>

      {mode === 'verify' && (
        <button
          className="auth-back-button"
          type="button"
          onClick={goBackToEmail}
        >
          <ArrowLeft aria-hidden="true" />
          {t('Use a different email', 'Tumia email nyingine')}
        </button>
      )}

      {mode === 'email' && (
        <p
          className="auth-helper"
          style={{ textAlign: 'center', marginTop: 16 }}
        >
          {t(
            'By continuing with OdaLink, you accept our',
            'Kwa kuendelea na OdaLink, unakubali'
          )}{' '}
          <Link href="/terms" style={{ textDecoration: 'underline' }}>
            {t('Terms', 'Masharti')}
          </Link>{' '}
          {t('and', 'na')}{' '}
          <Link href="/privacy" style={{ textDecoration: 'underline' }}>
            {t('Privacy Policy', 'Sera ya Faragha')}
          </Link>
          .
        </p>
      )}
    </section>
  )
}
