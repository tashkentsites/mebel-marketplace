'use client'

import Link from 'next/link'
import { useActionState } from 'react'
import { requestReset, setNewPassword, type ResetState } from './actions'
import { PasswordInput } from '@/components/password-input'

const EMPTY: ResetState = {}

function Notice({ state }: { state: ResetState }) {
  if (state.error) return <p role="alert" className="note note-error mt-4">{state.error}</p>
  if (state.message) return <p role="status" className="note note-done mt-4">{state.message}</p>
  return null
}

/** Шаг 1: попросить письмо со ссылкой. */
export function RequestResetForm() {
  const [state, action, pending] = useActionState(requestReset, EMPTY)

  return (
    <form action={action} className="surface p-5 sm:p-7">
      <label className="block">
        <span className="label">Почта, на которую регистрировались</span>
        <input
          name="email"
          type="email"
          required
          placeholder="mebel@mail.uz"
          className="field"
        />
      </label>

      <Notice state={state} />

      <button
        type="submit"
        disabled={pending}
        aria-busy={pending || undefined}
        className="btn btn-primary btn-lg mt-6 w-full"
      >
        Прислать ссылку
      </button>

      <p className="mt-3 text-center">
        <Link href="/auth" className="link inline-flex min-h-11 items-center">
          Войти с паролем
        </Link>
      </p>
    </form>
  )
}

/** Шаг 2: задать новый пароль после перехода по ссылке из письма. */
export function NewPasswordForm() {
  const [state, action, pending] = useActionState(setNewPassword, EMPTY)

  if (state.message) {
    return (
      <div className="surface p-5 sm:p-7 text-center">
        <p>{state.message}</p>
        <Link
          href="/auth"
          className="btn btn-primary mt-6"
        >
          Войти
        </Link>
      </div>
    )
  }

  return (
    <form action={action} className="surface p-5 sm:p-7">
      <label className="block">
        <span className="label">Новый пароль</span>
        <PasswordInput
          autoComplete="new-password"
          className="field"
        />
      </label>

      <label className="mt-4 block">
        <span className="label">Ещё раз</span>
        <PasswordInput
          name="repeat"
          autoComplete="new-password"
          className="field"
        />
      </label>

      <Notice state={state} />

      <button
        type="submit"
        disabled={pending}
        aria-busy={pending || undefined}
        className="btn btn-primary btn-lg mt-6 w-full"
      >
        Сохранить пароль
      </button>
    </form>
  )
}
