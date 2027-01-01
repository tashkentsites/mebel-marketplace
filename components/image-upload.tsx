'use client'

import { useEffect, useState } from 'react'

const MAX_MB = 5

/**
 * Логотип мастерской. Выбранный файл сразу видно, а загружается он
 * на сервер вместе с формой — как и фото работ.
 */
export function ImageUpload({
  value,
  onChange,
  label,
  name = 'logo_file',
  shape = 'square',
}: {
  value: string | null
  onChange: (url: string | null) => void
  label: string
  name?: string
  shape?: 'square' | 'wide'
}) {
  const [preview, setPreview] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview)
    }
  }, [preview])

  const shown = preview ?? value

  return (
    <div>
      <span className="label">{label}</span>

      <div className="flex items-start gap-4">
        <div
          className={`shrink-0 overflow-hidden rounded-3xl bg-sand ${
            shape === 'wide' ? 'h-24 w-40' : 'size-24'
          }`}
        >
          {shown ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shown} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-[0.9375rem] text-text-muted">
              Пусто
            </div>
          )}
        </div>

        <div className="flex flex-col items-start gap-2">
          <label className="btn btn-glass cursor-pointer">
            {shown ? 'Заменить фото' : 'Загрузить фото'}
            <input
              type="file"
              name={name}
              accept="image/*"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0]
                setError(null)
                if (!file) return

                if (file.size > MAX_MB * 1024 * 1024) {
                  setError(`Файл больше ${MAX_MB} МБ`)
                  event.target.value = ''
                  return
                }

                if (preview) URL.revokeObjectURL(preview)
                setPreview(URL.createObjectURL(file))
              }}
            />
          </label>

          {value && !preview && (
            <button
              type="button"
              onClick={() => onChange(null)}
              className="btn btn-danger btn-sm"
            >
              Удалить
            </button>
          )}

          <span className="text-[0.9375rem] text-text-muted">
            JPG или PNG, до {MAX_MB} МБ.
            {preview && ' Загрузится при нажатии «Сохранить».'}
          </span>
        </div>
      </div>

      {error && <p role="alert" className="note note-error mt-2">{error}</p>}
    </div>
  )
}
