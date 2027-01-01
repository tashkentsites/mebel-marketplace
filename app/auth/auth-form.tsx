'use client'

import Link from 'next/link'
import { useActionState, useState } from 'react'
import { useDict } from '@/components/locale-provider'
import { OAuthButtons } from '@/components/oauth-buttons'
import { PasswordInput } from '@/components/password-input'
import { signIn, signUp, type AuthState } from './actions'

const EMPTY: AuthState = {}

function Field({
  label,
  name,
  type = 'text',
  placeholder,
  hint,
  autoComplete,
}: {
  label: string
  name: string
  type?: string
  placeholder?: string
  hint?: string
  autoComplete?: string
}) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {type === 'password' ? (
        <PasswordInput
          name={name}
          autoComplete={autoComplete ?? 'current-password'}
          className="field"
        />
      ) : (
        <input
          name={name}
          type={type}
          required
          placeholder={placeholder}
          autoComplete={autoComplete ?? (name === 'email' ? 'email' : 'on')}
          className="field"
        />
      )}
      {hint && <span className="hint">{hint}</span>}
    </label>
  )
}

export function AuthForm({
  next,
  role = 'seller',
  compact = false,
}: {
  next: string
  role?: 'seller' | 'buyer'
  /** Внутри Telegram: без тени и без ссылок, уводящих из мини-приложения. */
  compact?: boolean
}) {
  const dict = useDict()
  const [mode, setMode] = useState<'in' | 'up'>(role === 'buyer' ? 'up' : 'in')
  const [signInState, signInAction, signingIn] = useActionState(signIn, EMPTY)
  const [signUpState, signUpAction, signingUp] = useActionState(signUp, EMPTY)

  const isLogin = mode === 'in'
  const state = isLogin ? signInState : signUpState
  const pending = isLogin ? signingIn : signingUp

  return (
    <div className={compact ? 'surface p-5' : 'surface p-5 sm:p-7'}>
      <div role="tablist" className="segmented mb-6 flex">
        {(
          [
            ['in', dict.auth.signIn],
            ['up', dict.auth.signUp],
          ] as const
        ).map(([value, label]) => (
          <button key={value} type="button" role="tab" aria-selected={mode === value} onClick={() => setMode(value)}>
            {label}
          </button>
        ))}
      </div>

      {isLogin ? (
        <form action={signInAction} className="space-y-5">
          <input type="hidden" name="next" value={next} />
          <Field label={dict.auth.email} name="email" type="email" placeholder="" />
          <Field label={dict.auth.password} name="password" type="password" placeholder="" />

          {state.error && (
            <p role="alert" className="note note-error">
              {state.error}
            </p>
          )}

          <button type="submit" disabled={pending} aria-busy={pending || undefined} className="btn btn-primary btn-lg w-full">
            {dict.auth.doSignIn}
          </button>

          {/* Эти ссылки уводят на страницы большого сайта — внутри Telegram прячем */}
          {!compact && (
            <div className="flex flex-wrap items-center justify-between gap-x-4">
              <Link href="/auth/code" className="link inline-flex min-h-11 items-center">
                {dict.auth.codeLogin}
              </Link>
              <Link href="/auth/reset" className="link inline-flex min-h-11 items-center">
                {dict.auth.forgot}
              </Link>
            </div>
          )}
        </form>
      ) : (
        <form action={signUpAction} className="space-y-5">
          <input type="hidden" name="role" value={role} />

          <Field label={dict.auth.name} name="full_name" placeholder="" />
          <Field
            label={dict.auth.phone}
            name="phone"
            type="tel"
            placeholder=""
            hint={
              role === 'buyer' ? dict.auth.phoneHintBuyer : dict.auth.phoneHintSeller
            }
          />
          <Field label={dict.auth.email} name="email" type="email" placeholder="" />
          <Field
            label={dict.auth.password}
            name="password"
            type="password"
            placeholder=""
            autoComplete="new-password"
          />

          {/*
            Согласие — отдельной галочкой, которую человек ставит сам.
            Мелкая строчка «регистрируясь, вы соглашаетесь» юридически
            слабее: по ней не видно, что человек вообще её заметил.
            Ссылки открываются в новой вкладке, чтобы заполненная форма
            не потерялась, пока он читает условия.
          */}
          <label className="well flex cursor-pointer items-start gap-3 p-4">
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
            <p role="alert" className="note note-error">
              {state.error}
            </p>
          )}
          {state.message && (
            <p role="status" className="note note-done">
              {state.message}
            </p>
          )}

          <button type="submit" disabled={pending} aria-busy={pending || undefined} className="btn btn-primary btn-lg w-full">
            {dict.auth.createAccount}
          </button>

          <p className="text-center text-text-muted">
            {role === 'buyer' ? dict.auth.freeBuyer : dict.auth.freeSeller}
          </p>
        </form>
      )}

      <div className="mt-7">
        <OAuthButtons next={next} />
      </div>
    </div>
  )
}
