'use client'

import { useEffect, useState } from 'react'
import { IconChevron, IconPhotos, IconTrash } from '@/components/ui-icons'

const MAX_MB = 5

type Batch = { id: number; previews: string[]; names: string[] }

/**
 * Выбор фотографий работы.
 *
 * Важно: файлы никуда не перекладываются программно — каждая партия живёт
 * в своём поле формы и уходит на сервер как есть. Раньше выбор собирался
 * в один список через DataTransfer, а его не умеет Safari на айфоне:
 * выбор ломался молча, и фото не доходили.
 */
export function PhotoPicker({
  saved,
  onChangeSaved,
}: {
  saved: string[]
  onChangeSaved: (urls: string[]) => void
}) {
  const [batches, setBatches] = useState<Batch[]>([])
  const [slots, setSlots] = useState<number[]>([0])
  const [error, setError] = useState<string | null>(null)

  // Ссылки на предпросмотр держат файлы в памяти — отпускаем их за собой
  useEffect(() => {
    return () => batches.forEach((b) => b.previews.forEach(URL.revokeObjectURL))
  }, [batches])

  function pick(slotId: number, files: FileList) {
    setError(null)

    const accepted: File[] = []

    for (const file of Array.from(files)) {
      const looksLikeImage =
        file.type.startsWith('image/') || /\.(jpe?g|png|webp|heic|heif)$/i.test(file.name)

      if (!looksLikeImage) {
        setError(`«${file.name}» не похож на фотографию`)
        continue
      }
      if (file.size > MAX_MB * 1024 * 1024) {
        setError(`«${file.name}» больше ${MAX_MB} МБ, выберите фото полегче`)
        continue
      }

      accepted.push(file)
    }

    if (accepted.length === 0) return

    setBatches((current) => [
      ...current.filter((b) => b.id !== slotId),
      {
        id: slotId,
        previews: accepted.map((file) => URL.createObjectURL(file)),
        names: accepted.map((file) => file.name),
      },
    ])

    // Даём следующее пустое поле — чтобы можно было добавить ещё
    setSlots((current) => (current.includes(slotId + 1) ? current : [...current, slotId + 1]))
  }

  function dropBatch(slotId: number) {
    setBatches((current) => {
      current.find((b) => b.id === slotId)?.previews.forEach(URL.revokeObjectURL)
      return current.filter((b) => b.id !== slotId)
    })
    // Убираем и само поле: вместе с ним из формы уйдут выбранные в нём файлы
    setSlots((current) => current.filter((id) => id !== slotId))
  }

  function moveSaved(index: number, direction: -1 | 1) {
    const next = [...saved]
    const target = index + direction
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    onChangeSaved(next)
  }

  const pickedCount = batches.reduce((sum, b) => sum + b.previews.length, 0)

  return (
    <div>
      <span className="label">Фото работы</span>

      {(saved.length > 0 || pickedCount > 0) && (
        <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {saved.map((url, index) => (
            <div key={url} className="surface relative overflow-hidden">
              <div className="aspect-square overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="" className="h-full w-full object-cover" />
              </div>

              {index === 0 && (
                <span className="badge badge-solid absolute left-2 top-2">
                  Обложка
                </span>
              )}

              <div className="flex justify-between p-1">
                <button
                  type="button"
                  onClick={() => moveSaved(index, -1)}
                  disabled={index === 0}
                  aria-label="Левее"
                  className="btn btn-quiet btn-icon"
                >
                  <IconChevron className="size-5 rotate-180" />
                </button>
                <button
                  type="button"
                  onClick={() => onChangeSaved(saved.filter((u) => u !== url))}
                  aria-label="Удалить фото"
                  className="btn btn-quiet btn-icon"
                >
                  <IconTrash />
                </button>
                <button
                  type="button"
                  onClick={() => moveSaved(index, 1)}
                  disabled={index === saved.length - 1}
                  aria-label="Правее"
                  className="btn btn-quiet btn-icon"
                >
                  <IconChevron className="size-5" />
                </button>
              </div>
            </div>
          ))}

          {batches.map((batch) =>
            batch.previews.map((preview, index) => (
              <div
                key={preview}
                className="surface relative overflow-hidden"
              >
                <div className="aspect-square overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={preview} alt="" className="h-full w-full object-cover" />
                </div>

                <span className="badge badge-solid absolute left-2 top-2">
                  Новое
                </span>

                {index === 0 && (
                  <button
                    type="button"
                    onClick={() => dropBatch(batch.id)}
                    className="btn btn-quiet btn-sm m-1 w-[calc(100%-0.5rem)]"
                  >
                    Убрать
                  </button>
                )}
              </div>
            )),
          )}
        </div>
      )}

      {/*
        Каждое поле — своя партия фото. Подпись к полю открывает выбор
        в любом браузере, в отличие от кнопки с искусственным нажатием.
      */}
      {slots.map((slotId) => {
        const filled = batches.some((b) => b.id === slotId)

        return (
          <label
            key={slotId}
            className={`btn btn-glass cursor-pointer ${filled ? 'hidden!' : ''}`}
          >
            <IconPhotos className="size-5" />
            {saved.length > 0 || pickedCount > 0 ? 'Добавить ещё' : 'Добавить фото'}
            <input
              type="file"
              name="photos"
              accept="image/*"
              multiple
              className="sr-only"
              onChange={(event) => {
                if (event.target.files?.length) pick(slotId, event.target.files)
              }}
            />
          </label>
        )
      })}

      <p className="hint">
        Каждое фото до {MAX_MB} МБ. Первое станет обложкой в каталоге.
        {pickedCount > 0 && ' Новые загрузятся, когда нажмёте «Сохранить».'}
      </p>

      {error && <p role="alert" className="note note-error mt-2">{error}</p>}
    </div>
  )
}
