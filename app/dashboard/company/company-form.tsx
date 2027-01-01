'use client'

import { useActionState, useState } from 'react'
import { ImageUpload } from '@/components/image-upload'
import { formatPhone, DISTRICTS, WORK_TYPES } from '@/lib/constants'
import type { Company } from '@/lib/types'
import { AiDescription } from './ai-description'
import { saveCompany, type FormState } from './actions'

const EMPTY: FormState = {}

export function CompanyForm({
  company,
  /** Телефон из регистрации — подставляем в новую мастерскую, чтобы не вводить дважды */
  suggestedPhone = null,
}: {
  company: Company | null
  suggestedPhone?: string | null
}) {
  const [state, action, pending] = useActionState(saveCompany, EMPTY)
  const [logo, setLogo] = useState<string | null>(company?.logo_url ?? null)
  const [name, setName] = useState(company?.name ?? '')
  const [workType, setWorkType] = useState<string>(company?.work_type ?? 'both')
  const [description, setDescription] = useState(company?.description ?? '')

  return (
    <form action={action} className="surface space-y-6 p-5 sm:p-7">
      <input type="hidden" name="logo_url" value={logo ?? ''} />

      <ImageUpload value={logo} onChange={setLogo} label="Логотип мастерской" />

      <label className="block">
        <span className="label">Название мастерской</span>
        <input
          name="name"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Название вашей мастерской"
          className="field"
        />
      </label>

      <label className="block">
        <span className="label">Телефон для клиентов</span>
        <input
          name="phone_public"
          required
          type="tel"
          defaultValue={formatPhone(company?.phone_public ?? suggestedPhone ?? '')}
          placeholder="+998 90 123-45-67"
          className="field"
        />
        <span className="hint">
          Этот номер увидят покупатели, на него пойдут звонки
        </span>
      </label>

      <fieldset>
        <legend className="label">Чем занимаетесь</legend>
        <div className="flex flex-wrap gap-2">
          {Object.entries(WORK_TYPES).map(([value, label]) => (
            <label key={value} className="cursor-pointer">
              <input
                type="radio"
                name="work_type"
                value={value}
                checked={workType === value}
                onChange={() => setWorkType(value)}
                className="sr-only"
              />
              <span className="chip">
                {label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="block">
        <span className="label">О мастерской</span>
        <textarea
          id="company-description"
          name="description"
          rows={5}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Сколько лет работаете, что делаете лучше всего, какие материалы используете"
          className="field"
        />
      </label>

      {/* Писать о себе трудно — помощник соберёт текст из коротких ответов */}
      <AiDescription companyName={name} workType={workType} onUse={setDescription} />

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className="label">Район Ташкента</span>
          <select
            name="district"
            defaultValue={company?.district ?? ''}
            className="field"
          >
            <option value="">Не указан</option>
            {DISTRICTS.map((district) => (
              <option key={district} value={district}>
                {district}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="label">Адрес или ориентир</span>
          <input
            name="address"
            defaultValue={company?.address ?? ''}
            placeholder="Необязательно"
            className="field"
          />
        </label>

        <label className="block">
          <span className="label">Instagram</span>
          <input
            name="instagram"
            defaultValue={company?.instagram ?? ''}
            placeholder="username"
            className="field"
          />
        </label>

        <label className="block">
          <span className="label">Telegram</span>
          <input
            name="telegram"
            defaultValue={company?.telegram ?? ''}
            placeholder="username"
            className="field"
          />
        </label>
      </div>

      {state.error && (
        <p className="note note-error">
          {state.error}
        </p>
      )}
      {state.message && (
        <p className="note note-done">{state.message}</p>
      )}

      <button
        type="submit"
        disabled={pending}
        aria-busy={pending || undefined}
        className="btn btn-primary btn-lg max-sm:w-full"
      >
        {company ? 'Сохранить' : 'Создать мастерскую'}
      </button>
    </form>
  )
}
