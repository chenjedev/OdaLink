'use client'

import { useEffect, useRef, useState } from 'react'

export default function OtpInput({
  value,
  onChange,
  onComplete,
  length = 6,
  disabled = false,
  hasError = false,
}) {
  const inputRef = useRef(null)
  const [focused, setFocused] = useState(false)

  // Refocus after a failed verify (input is re-enabled)
  useEffect(() => {
    if (!disabled) inputRef.current?.focus()
  }, [disabled])

  function handleChange(event) {
    const digits = event.currentTarget.value
      .replace(/\D/g, '')
      .slice(0, length)

    onChange(digits)

    if (digits.length === length) {
      onComplete?.(digits)
    }
  }

  return (
    <div className="otp-wrap" onClick={() => inputRef.current?.focus()}>
      {Array.from({ length }).map((_, i) => {
        const active =
          focused &&
          (i === value.length ||
            (value.length === length && i === length - 1))

        return (
          <div
            key={i}
            className={
              'otp-box' +
              (active ? ' otp-box-active' : '') +
              (hasError ? ' otp-box-error' : '')
            }
          >
            {value[i] ?? ''}
          </div>
        )
      })}

      <input
        ref={inputRef}
        className="otp-hidden-input"
        autoFocus
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]*"
        aria-label="Verification code"
        value={value}
        onChange={handleChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        disabled={disabled}
      />
    </div>
  )
}
