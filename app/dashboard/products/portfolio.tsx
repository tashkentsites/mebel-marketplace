'use client'

import { useActionState } from 'react'
import { useFormStatus } from 'react-dom'
import { PhotoPicker } from '@/components/photo-picker'
import { SubmitButton } from '@/components/submit-button'
import { IconClose } from '@/components/ui-icons'
import { addPortfolioPhotos, removePortfolioPhoto, type PortfolioState } from './portfolio-actions'

const EMPTY: PortfolioState = {}

export type PortfolioPhoto = { id: number; url: string }

function RemovePhoto() {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={pending} aria-busy={pending || undefined} aria-label="Убрать фото" className="btn btn-light btn-icon">
      <IconClose />
    </button>
  )
}

/**
 * Портфолио на странице работ: витрина того, что мастер уже сделал.
 * Не товары — просто фотографии, чтобы человек увидел уровень работы.
 */
export function Portfolio({ photos }: { photos: PortfolioPhoto[] }) {
  const [state, action] = useActionState(addPortfolioPhotos, EMPTY)

  return (
    <section className="mt-12">
      <h2 className="display text-3xl text-text">Портфолио</h2>
      <p className="mt-2 max-w-2xl text-text-muted">
        До 12 фото готовой мебели, их видят первыми на вашей странице. Снимайте дома у клиента: такие фото работают лучше, чем из цеха.
      </p>

      {photos.length > 0 && (
        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3 xl:grid-cols-6">
          {photos.map((photo) => (
            <div key={photo.id} className="relative overflow-hidden rounded-3xl bg-sand">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.url} alt="" loading="lazy" className="aspect-square h-full w-full object-cover" />
              <form action={removePortfolioPhoto} className="absolute right-2 top-2">
                <input type="hidden" name="id" value={photo.id} />
                <RemovePhoto />
              </form>
            </div>
          ))}
        </div>
      )}

      {photos.length < 12 ? (
        <form action={action} className="mt-5">
          <PhotoPicker saved={[]} onChangeSaved={() => {}} />

          {state.error && (
            <p className="note note-error mt-3">
              {state.error}
            </p>
          )}
          {state.message && (
            <p className="note note-done mt-3">
              {state.message}
            </p>
          )}

          <SubmitButton
            pendingLabel="Загружаем…"
            className="btn btn-primary mt-4"
          >
            Загрузить в портфолио
          </SubmitButton>
        </form>
      ) : (
        <p className="mt-5 text-text-muted">
          Загружены все 12 фото. Чтобы добавить новое, уберите одно из прежних.
        </p>
      )}
    </section>
  )
}
