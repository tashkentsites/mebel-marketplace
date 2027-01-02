'use client'

import { useState } from 'react'
import { useDict } from '@/components/locale-provider'
import type { PriceUnit } from '@/lib/attributes'
import { PhotoViewer } from '@/components/photo-viewer'

export type Work = {
  url: string
  title: string
  productId: number
  price: number | null
  priceFrom: boolean
  priceUnit?: PriceUnit
}

/**
 * Витрина работ мастера. Страница мастерской — это его визитка, которую он
 * сам кидает клиентам в Telegram, поэтому фотографии крупные и без рамок.
 */
export function WorksGallery({ works }: { works: Work[] }) {
  const dict = useDict()
  const [open, setOpen] = useState<number | null>(null)
  if (works.length === 0) return null

  return (
    <>
      <div className={`grid gap-2 sm:gap-3 ${works.length < 3 ? 'sm:grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'}`}>
        {works.map((work, index) => (
          <button
            key={`${work.productId}-${work.url}`}
            type="button"
            onClick={() => setOpen(index)}
            aria-label={`${dict.gallery.open}: ${work.title}`}
            className={`press group relative overflow-hidden rounded-3xl bg-sand ${
              // Первая работа крупнее остальных: взгляд цепляется за неё
              index === 0 && works.length > 2 ? 'col-span-2 row-span-2' : ''
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={work.url}
              alt={work.title}
              loading={index < 4 ? 'eager' : 'lazy'}
              className={`h-full w-full object-cover transition-[scale] duration-500 ease-ios group-hover:scale-[1.035] ${works.length < 3 ? 'aspect-4/3' : 'aspect-square'}`}
            />
          </button>
        ))}
      </div>
      <PhotoViewer photos={works} index={open} onMove={setOpen} onClose={() => setOpen(null)} />
    </>
  )
}
