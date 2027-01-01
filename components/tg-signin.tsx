'use client'

import { useActionState } from 'react'
import { signIn, type AuthState } from '@/app/auth/actions'
import { OAuthButtons } from '@/components/oauth-buttons'
import { PasswordInput } from '@/components/password-input'
import { TgOpenOutside } from '@/components/tg-open-outside'

const EMPTY: AuthState = {}

/**
 * Вход в мини-приложение. Именно вход, не регистрация.
 *
 * Регистрация — дело большого сайта: там мастер заводит мастерскую,
 * грузит фото работ, указывает район. В окошке Telegram это не помещается,
 * а начатая и брошенная на полпути регистрация хуже, чем её отсутствие.
 * Поэтому здесь только две двери: войти через Google или по почте,
 * а зарегистрироваться — ссылкой на сайт, которая откроется браузером.
 */
export function TgSignIn() {
  const [state, action, pending] = useActionState(signIn, EMPTY)

  return (
    <div className="surface p-6">
      <OAuthButtons next="/tg" solo />

      <div className="my-5 flex items-center gap-3 text-text-muted">
        <span className="h-px flex-1 bg-line" />
        или по почте
        <span className="h-px flex-1 bg-line" />
      </div>

      <form action={action} className="space-y-4">
        <input type="hidden" name="next" value="/tg" />

        <label className="block">
          <span className="label">Почта</span>
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            className="field"
          />
        </label>

        <label className="block">
          <span className="label">Пароль</span>
          <PasswordInput className="field" />
        </label>

        {state.error && (
          <p className="note note-error">
            {state.error}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          aria-busy={pending || undefined}
          className="btn btn-primary btn-lg w-full"
        >
          Войти
        </button>
      </form>

      <p className="mt-6 text-center text-text-muted">
        Ещё нет мастерской?{' '}
        <TgOpenOutside path="/auth" className="link inline-flex min-h-11 items-center">Зарегистрируйтесь на сайте</TgOpenOutside>
      </p>
    </div>
  )
}
