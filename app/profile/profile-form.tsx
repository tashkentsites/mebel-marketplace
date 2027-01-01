'use client'

import { formatPhone } from '@/lib/constants'
import { useActionState } from 'react'
import { saveProfile, type ProfileState } from './actions'

const EMPTY: ProfileState = {}

export function ProfileForm({
  fullName,
  phone,
}: {
  fullName: string
  phone: string
}) {
  const [state, action, pending] = useActionState(saveProfile, EMPTY)

  return (
    <form action={action} className="surface p-5 sm:p-7">
      <label className="block">
        <span className="label">Имя</span>
        <input
          name="full_name"
          defaultValue={fullName}
          required
          maxLength={60}
          className="field"
        />
        <span className="hint">
          Это имя видят люди, с которыми вы общаетесь на площадке
        </span>
      </label>

      <label className="mt-5 block">
        <span className="label">Телефон</span>
        <input
          name="phone"
          type="tel"
          defaultValue={formatPhone(phone)}
          inputMode="tel"
          className="field"
        />
      </label>

      {state.error && (
        <p className="note note-error mt-5">
          {state.error}
        </p>
      )}
      {state.message && (
        <p className="note note-done mt-5">
          {state.message}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        aria-busy={pending || undefined}
        className="btn btn-primary btn-lg mt-6 max-sm:w-full"
      >
        Сохранить
      </button>
    </form>
  )
}
