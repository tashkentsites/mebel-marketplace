'use client'

import Link from 'next/link'
import { useActionState, useState } from 'react'
import { useDict } from '@/components/locale-provider'
import { completeProfile, type WelcomeState } from './actions'

const EMPTY: WelcomeState = {}

export function WelcomeForm({
  suggestedName,
  role: initialRole,
}: {
  suggestedName: string
  role: 'seller' | 'buyer'
}) {
  const dict = useDict()
  const [state, action, pending] = useActionState(completeProfile, EMPTY)
  const [role, setRole] = useState<'seller' | 'buyer'>(initialRole)

  return (
    <form
      action={action}
      className="surface p-5 sm:p-7"
    >
      <label className="block">
        <span className="label">{dict.welcome.name}</span>
        <input
          name="full_name"
          defaultValue={suggestedName}
          required
          maxLength={60}
          autoFocus
          className="field"
        />
        <span className="hint">
          {dict.welcome.nameHint}
        </span>
      </label>

      <label className="mt-5 block">
        <span className="label">{dict.welcome.phone}</span>
        <input
          name="phone"
          type="tel"
          required
          inputMode="tel"
          className="field"
        />
        <span className="hint">
          {role === 'seller' ? dict.welcome.phoneHintSeller : dict.welcome.phoneHintBuyer}
        </span>
      </label>

      {/* Через Google не понять, мастер человек или покупатель — спрашиваем прямо */}
      <div className="mt-6">
        <span className="label">{dict.welcome.role}</span>
        <input type="hidden" name="role" value={role} />
        <div className="segmented flex">
          {(
            [
              ['buyer', dict.welcome.roleBuyer],
              ['seller', dict.welcome.roleSeller],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={role === value}
              onClick={() => setRole(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/*
        Согласие спрашиваем и здесь. Через Google аккаунт создаётся
        одним нажатием, формы регистрации человек не видит — и галочку
        поставить ему негде. Этот экран первый, где он вообще
        что-то заполняет, значит согласию место тут.
      */}
      <label className="mt-6 well flex cursor-pointer items-start gap-3 p-4">
        <input
          type="checkbox"
          name="terms"
          required
          className="check mt-0.5"
        />
        <span className="text-text">
          {dict.auth.terms}{' '}
          <Link
            href="/terms"
            target="_blank"
            className="link"
          >
            {dict.auth.termsLink}
          </Link>{' '}
          {dict.auth.termsAnd}{' '}
          <Link
            href="/privacy"
            target="_blank"
            className="link"
          >
            {dict.auth.privacyLink}
          </Link>
        </span>
      </label>

      {state.error && (
        <p className="note note-error mt-5">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        aria-busy={pending || undefined}
        className="btn btn-primary btn-lg mt-6 w-full"
      >
        {dict.welcome.submit}
      </button>
    </form>
  )
}
