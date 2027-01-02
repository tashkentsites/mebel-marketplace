'use client'

import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { useDict } from '@/components/locale-provider'
import { IconChevron, IconClose } from '@/components/ui-icons'
import type { PriceUnit } from '@/lib/attributes'
import { priceIn } from '@/lib/i18n'

export type ViewerPhoto = { url: string; title: string; price?: number | null; priceFrom?: boolean; priceUnit?: PriceUnit; productId?: number }

/** Просмотр фото на весь экран: стрелки, Esc, листание пальцем. */
export function PhotoViewer({
  photos,
  index,
  onMove,
  onClose,
}: {
  photos: ViewerPhoto[]
  index: number | null
  onMove: (index: number) => void
  onClose: () => void
}) {
  const dict = useDict()
  const ref = useRef<HTMLDialogElement>(null)
  const touch = useRef<number | null>(null)
  const open = index !== null
  const current = open ? photos[index] : null
  const move = (step: number) => open && onMove((index + step + photos.length) % photos.length)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-label={current?.title}
      onClose={onClose}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') move(1)
        if (e.key === 'ArrowLeft') move(-1)
      }}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-[#0b0f1a]/90 text-white backdrop:bg-transparent"
    >
      {current && (
        <div
          className="animate-page flex h-full flex-col"
          onTouchStart={(e) => {
            touch.current = e.touches[0].clientX
          }}
          onTouchEnd={(e) => {
            if (touch.current === null) return
            const delta = e.changedTouches[0].clientX - touch.current
            if (Math.abs(delta) > 50) move(delta < 0 ? 1 : -1)
            touch.current = null
          }}
        >
          <div className="flex items-center justify-between p-4">
            <span className="num pl-2 text-white/75">{index! + 1} {dict.gallery.of} {photos.length}</span>
            <button type="button" aria-label={dict.gallery.close} onClick={onClose} className="btn btn-light btn-icon">
              <IconClose />
            </button>
          </div>

          <div className="flex min-h-0 flex-1 items-center justify-center px-4" onClick={onClose}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={current.url}
              src={current.url}
              alt={current.title}
              className="animate-page max-h-full max-w-full rounded-3xl object-contain"
              onClick={(e) => e.stopPropagation()}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <div className="min-w-0 pl-2">
              <div className="truncate font-semibold">{current.title}</div>
              {current.price != null && (
                <div className="num text-white/75">{priceIn(dict, current.price, current.priceFrom, current.priceUnit)}</div>
              )}
            </div>
            <div className="flex items-center gap-2">
              {photos.length > 1 && (
                <>
                  <button type="button" onClick={() => move(-1)} aria-label={dict.gallery.prev} className="btn btn-light btn-icon">
                    <IconChevron className="size-5 rotate-180" />
                  </button>
                  <button type="button" onClick={() => move(1)} aria-label={dict.gallery.next} className="btn btn-light btn-icon">
                    <IconChevron className="size-5" />
                  </button>
                </>
              )}
              {/* У фотографий портфолио карточки товара нет, и кнопки тоже */}
              {Boolean(current.productId) && (
                <Link href={`/product/${current.productId}`} prefetch={false} className="btn btn-primary">{dict.gallery.openWork}</Link>
              )}
            </div>
          </div>
        </div>
      )}
    </dialog>
  )
}
