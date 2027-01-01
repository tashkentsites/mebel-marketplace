'use client'

import Link from 'next/link'
import { useOptimistic, useState, useTransition } from 'react'
import { IconButton } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/states'
import { toast, toastUndo } from '@/components/ui/toast'
import { IconEdit, IconEye, IconEyeOff, IconTrash } from '@/components/ui-icons'
import { formatPrice, PRODUCT_TYPES } from '@/lib/constants'
import type { Product, ProductImage } from '@/lib/types'
import { deleteProduct, toggleProductStatus } from './actions'

export type WorkRow = Product & { product_images: ProductImage[] }

/*
 * «На проверке» — это не «скрыто»: мастер должен видеть, что работа не
 * потерялась, иначе он будет заводить её снова и снова.
 */
function state(p: WorkRow) {
  if (p.status === 'active') return { label: 'В каталоге', badge: 'badge-done' }
  if (p.status === 'pending') return { label: 'На проверке', badge: 'badge-process' }
  if (p.status === 'draft') return { label: 'Черновик', badge: '' }
  if (p.moderation_verdict === 'reject') return { label: 'Не пропущено', badge: 'badge-error' }
  return { label: 'Скрыто', badge: '' }
}

const form = (fields: Record<string, string | number>) => {
  const data = new FormData()
  for (const [k, v] of Object.entries(fields)) data.set(k, String(v))
  return data
}

export function WorksList({ products: saved }: { products: WorkRow[] }) {
  const [, startTransition] = useTransition()
  const [products, setStatus] = useOptimistic(saved, (list, p: { id: number; status: WorkRow['status'] }) =>
    list.map((x) => (x.id === p.id ? { ...x, status: p.status } : x)),
  )
  const [gone, setGone] = useState<number[]>([])
  const shown = products.filter((p) => !gone.includes(p.id))

  function toggle(p: WorkRow) {
    const next = p.status === 'active' ? 'hidden' : 'active'
    startTransition(async () => {
      setStatus({ id: p.id, status: next })
      await toggleProductStatus(form({ id: p.id, next_status: next }))
      toast(next === 'hidden' ? 'Работа спрятана из каталога' : 'Отправили в каталог', { tone: 'done' })
    })
  }

  function remove(p: WorkRow) {
    setGone((g) => [...g, p.id])
    toastUndo(`«${p.title}» удалена`, {
      undo: () => setGone((g) => g.filter((id) => id !== p.id)),
      commit: () => deleteProduct(form({ id: p.id })),
    })
  }

  if (shown.length === 0) {
    return (
      <EmptyState title="Добавьте первую работу" text="Фото, цена и пара слов о материале. С фото вас находят чаще.">
        <Link href="/dashboard/products/new" prefetch={false} className="btn btn-primary">Добавить мебель</Link>
      </EmptyState>
    )
  }

  return (
    <div className="surface rows overflow-hidden">
      {shown.map((product) => {
        const cover = [...(product.product_images ?? [])].sort((a, b) => a.sort_order - b.sort_order)[0]
        const { label, badge } = state(product)
        return (
          <div key={product.id} className="row row-hover relative flex-wrap">
            <div className="size-18 shrink-0 overflow-hidden rounded-2xl bg-sand">
              {cover ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={cover.url} alt="" loading="lazy" className="h-full w-full object-cover" />
              ) : (
                <div className="grid h-full place-items-center text-center text-sm text-text-muted">Нет фото</div>
              )}
            </div>

            <div className="min-w-0 flex-1 basis-44 max-sm:basis-[calc(100%-5.5rem)]">
              <Link href={`/dashboard/products/${product.id}`} prefetch={false} className="line-clamp-2 font-semibold text-text after:absolute after:inset-0">
                {product.title}
              </Link>
              <div className="num text-[0.9375rem] text-text-muted">
                {[product.type && PRODUCT_TYPES[product.type], formatPrice(product.price, product.price_from, product.attributes?.price_unit)].filter(Boolean).join(', ')}
              </div>
              {/* Почему работа не в каталоге: словами, прямо здесь */}
              {product.moderation_reason && product.status !== 'active' && (
                <p className={`mt-1 text-[0.9375rem] ${product.moderation_verdict === 'reject' ? 'text-status-error' : 'text-status-process'}`}>
                  {product.moderation_reason}
                </p>
              )}
            </div>

            <span className={`badge max-sm:ml-[5.4rem] ${badge}`}>{label}</span>

            <div className="relative z-10 ml-auto flex items-center">
              <Link href={`/dashboard/products/${product.id}`} prefetch={false} aria-label="Изменить" data-tip="Изменить" className="btn btn-quiet btn-icon"><IconEdit /></Link>
              {/* Пока работу не проверили, показать её всё равно нельзя */}
              {product.status !== 'pending' && (
                <IconButton look="quiet" label={product.status === 'active' ? 'Спрятать' : 'Показать'} onClick={() => toggle(product)}>
                  {product.status === 'active' ? <IconEyeOff /> : <IconEye />}
                </IconButton>
              )}
              <IconButton look="quiet" label="Удалить" onClick={() => remove(product)}><IconTrash /></IconButton>
            </div>
          </div>
        )
      })}
    </div>
  )
}
