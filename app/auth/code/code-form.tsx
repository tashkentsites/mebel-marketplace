'use client'

import Link from 'next/link'
import { useActionState, useEffect, useRef, useState } from 'react'
import { AuthFrame } from '@/components/auth-frame'
import { sendCode, verifyCode, type CodeState } from './actions'

const EMPTY: CodeState = {}
const CELLS = 6

/** Шаг 1 — куда слать код */
function RequestStep({
  role,
  action,
  pending,
  state,
}: {
  role: string
  action: (formData: FormData) => void
  pending: boolean
  state: CodeState
}) {
  return (
    <form action={action}>
      <input type="hidden" name="role" value={role} />

      <label className="label" htmlFor="code-email">Почта</label>
      <input
        name="email"
        type="email"
        required
        defaultValue={state.email ?? ''}
        id="code-email"
        autoComplete="email"
        className="field"
      />

      {state.error && (
        <p role="alert" className="note note-error mt-4">{state.error}</p>
      )}

      <button
        type="submit"
        disabled={pending}
        aria-busy={pending || undefined}
        className="btn btn-primary btn-lg mt-5 w-full"
      >
        Прислать код
      </button>
    </form>
  )
}

/** Шаг 2 — ячейки кода */
function VerifyStep({
  email,
  action,
  pending,
  state,
}: {
  email: string
  action: (formData: FormData) => void
  pending: boolean
  state: CodeState
}) {
  const [digits, setDigits] = useState<string[]>(Array(CELLS).fill(''))
  const [seconds, setSeconds] = useState(30)
  const inputs = useRef<(HTMLInputElement | null)[]>([])

  useEffect(() => {
    inputs.current[0]?.focus()
  }, [])

  useEffect(() => {
    if (seconds <= 0) return
    const timer = setTimeout(() => setSeconds((s) => s - 1), 1000)
    return () => clearTimeout(timer)
  }, [seconds])

  function setDigit(index: number, value: string) {
    const clean = value.replace(/\D/g, '')
    const next = [...digits]

    if (clean.length > 1) {
      // вставили код целиком — разложим по ячейкам
      clean.split('').slice(0, CELLS).forEach((char, i) => {
        next[i] = char
      })
      setDigits(next)
      inputs.current[Math.min(clean.length, CELLS - 1)]?.focus()
      return
    }

    next[index] = clean
    setDigits(next)
    if (clean && index < CELLS - 1) inputs.current[index + 1]?.focus()
  }

  function onKeyDown(index: number, event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      inputs.current[index - 1]?.focus()
    }
  }

  const code = digits.join('')

  return (
    <form action={action}>
      <input type="hidden" name="email" value={email} />
      <input type="hidden" name="code" value={code} />

      <div className="grid grid-cols-6 gap-2">
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(el) => {
              inputs.current[index] = el
            }}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={CELLS}
            value={digit}
            aria-label={`Цифра ${index + 1}`}
            onChange={(e) => setDigit(index, e.target.value)}
            onKeyDown={(e) => onKeyDown(index, e)}
            className="field num min-w-0 px-0! text-center text-2xl! font-semibold sm:min-h-15"
          />
        ))}
      </div>

      {state.error && (
        <p role="alert" className="note note-error mt-4">{state.error}</p>
      )}

      <button
        type="submit"
        disabled={pending || code.length < 4}
        aria-busy={pending || undefined}
        className="btn btn-primary btn-lg mt-5 w-full"
      >
        Подтвердить код
      </button>

      <div className="mt-4 flex min-h-11 items-center justify-center">
        {seconds > 0 ? (
            <span className="text-text-muted">
              Отправить снова через <span className="num text-text">{seconds} с</span>
            </span>

        ) : (
          // Обычная ссылка: страница откроется заново и спросит почту
          <a href="/auth/code" className="link">
            Отправить код заново
          </a>
        )}
      </div>
    </form>
  )
}

export function CodeForm({ role }: { role: 'seller' | 'buyer' }) {
  const [sendState, sendAction, sending] = useActionState(sendCode, EMPTY)
  const [verifyState, verifyAction, verifying] = useActionState(verifyCode, EMPTY)

  const sent = sendState.sent || verifyState.sent
  const email = verifyState.email ?? sendState.email ?? ''

  return (
    <AuthFrame
      title={sent ? 'Код из письма' : 'Вход по коду'}
      text={sent ? <>Отправили на <b className="text-text">{email}</b></> : 'Пришлём шесть цифр на почту, пароль не нужен'}
      picture="office"
    >
      <div className="surface p-5 sm:p-7">
        {sent ? (
          <VerifyStep email={email} action={verifyAction} pending={verifying} state={verifyState} />
        ) : (
          <RequestStep role={role} action={sendAction} pending={sending} state={sendState} />
        )}
      </div>
      <p className="mt-5 text-center">
        <Link href="/auth" className="link inline-flex min-h-11 items-center">Войти с паролем</Link>
      </p>
    </AuthFrame>
  )
}
