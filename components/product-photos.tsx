'use client'

import { useRef, useState } from 'react'
import { useDict } from '@/components/locale-provider'
import { PhotoViewer } from '@/components/photo-viewer'

/** Фото работы: листаются пальцем, миниатюры переключают, нажатие раскрывает на весь экран. */
export function ProductPhotos({ photos, title, children }: { photos: { id: number; url: string }[]; title: string; children?: React.ReactNode }) {
  const dict = useDict()
  const strip = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState(0)
  const [open, setOpen] = useState<number | null>(null)

  const show = (index: number) => {
    const el = strip.current
    el?.scrollTo({ left: index * el.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }

  return (
    <div>
      <div className="relative overflow-hidden rounded-4xl bg-sand">
        {photos.length > 0 ? (
          <div
            ref={strip}
            onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
            className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]"
          >
            {photos.map((photo, index) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => setOpen(index)}
                aria-label={`${dict.gallery.open} ${index + 1}`}
                className="aspect-4/3 w-full shrink-0 cursor-zoom-in snap-center -outline-offset-4!"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo.url} alt={title} loading={index ? 'lazy' : 'eager'} className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        ) : (
          <div className="grid aspect-4/3 place-items-center text-text-muted">{dict.common.noPhoto}</div>
        )}
        <div className="absolute right-3 top-3">{children}</div>
        {photos.length > 1 && (
          <span className="glass num pointer-events-none absolute! bottom-3 right-3 rounded-full! px-3 py-1 text-[0.9375rem] font-semibold">
            {at + 1} / {photos.length}
          </span>
        )}
      </div>

      {photos.length > 1 && (
        <div className="rail mt-3 px-1">
          {photos.map((photo, index) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => show(index)}
              aria-label={`${dict.gallery.open} ${index + 1}`}
              aria-current={index === at || undefined}
              className={`press h-16 w-20 overflow-hidden rounded-2xl hover:scale-105 sm:h-20 sm:w-26 ${index === at ? 'ring-2 ring-link ring-offset-2 ring-offset-cream' : 'opacity-65 hover:opacity-100'}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.url} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
      <PhotoViewer photos={photos.map((p) => ({ url: p.url, title }))} index={open} onMove={setOpen} onClose={() => setOpen(null)} />
    </div>
  )
}
