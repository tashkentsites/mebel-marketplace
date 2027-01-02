'use client'

import Link from 'next/link'
import { useState, useTransition } from 'react'
import { decideProducts } from '@/app/admin/actions'
import { toast } from '@/components/ui/toast'
import type { PriceUnit } from '@/lib/attributes'
import { formatPrice } from '@/lib/constants'

export type WorkStatus = 'draft' | 'pending' | 'active' | 'hidden'
export type AdminWork = {
  id: number
  title: string
  price: number | null
  price_from: boolean
  price_unit?: PriceUnit
  status: WorkStatus
  views: number
  image: string | null
  company: { id: number; name: string } | null
}

export const WORK_STATUS: Record<WorkStatus, { label: string; badge: string }> = {
  active: { label: 'В каталоге', badge: 'badge-done' },
  pending: { label: 'На проверке', badge: 'badge-process' },
  hidden: { label: 'Скрыта', badge: 'badge-error' },
  draft: { label: 'Черновик', badge: '' },
}

/** Работы карточками. Скрыть и вернуть можно тут же, страница не перезагружается. */
export function WorksGrid({ works, showCompany = true }: { works: AdminWork[]; showCompany?: boolean }) {
  const [changed, setChanged] = useState<Record<number, WorkStatus>>({})
  const [, run] = useTransition()

  function change(work: AdminWork, from: WorkStatus, to: 'active' | 'hidden', quiet = false) {
    setChanged((old) => ({ ...old, [work.id]: to }))
    run(async () => {
      const { error } = await decideProducts([work.id], to).catch(() => ({ error: 'Нет связи. Не сохранилось.' }))
      if (error) {
        setChanged((old) => ({ ...old, [work.id]: from }))
        toast(error, { tone: 'error' })
      } else if (!quiet) {
        toast(to === 'hidden' ? `Скрыта: ${work.title}` : `Снова в каталоге: ${work.title}`, {
          action: { label: 'Отменить', run: () => change(work, to, from === 'active' ? 'active' : 'hidden', true) },
        })
      }
    })
  }

  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 2xl:grid-cols-4">
      {works.map((work) => {
        const status = changed[work.id] ?? work.status
        const state = WORK_STATUS[status]
        return (
          <li key={work.id} className="surface flex flex-col overflow-hidden">
            <div className={`relative aspect-4/3 bg-sand ${status === 'active' ? '' : 'opacity-60'}`}>
              {work.image
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={work.image} alt="" loading="lazy" className="size-full object-cover" />
                : <div className="flex size-full items-center justify-center text-text-muted">Без фото</div>}
            </div>
            <div className="flex flex-1 flex-col p-3.5 sm:p-4">
              <div><span className={`badge ${state.badge}`}>{state.label}</span></div>
              <h3 className="mt-2 line-clamp-2 font-semibold text-text [overflow-wrap:anywhere]">
                {status === 'active' ? <Link href={`/product/${work.id}`} prefetch={false} className="hover:text-link">{work.title}</Link> : work.title}
              </h3>
              {showCompany && work.company && (
                <Link href={`/admin/company/${work.company.id}`} prefetch={false} className="link block truncate py-1">{work.company.name}</Link>
              )}
              <p className="num mb-3 text-[0.9375rem] text-text-muted">
                {formatPrice(work.price, work.price_from, work.price_unit)}
                <span className="block">Просмотров: {work.views.toLocaleString('ru-RU')}</span>
              </p>
              <div className="mt-auto">
                {status === 'active' && <button type="button" className="btn btn-glass btn-sm w-full" onClick={() => change(work, status, 'hidden')}>Скрыть</button>}
                {status === 'hidden' && <button type="button" className="btn btn-primary btn-sm w-full" onClick={() => change(work, status, 'active')}>В каталог</button>}
                {status === 'pending' && <Link href="/admin/approvals?tab=works" prefetch={false} className="btn btn-primary btn-sm w-full">Проверить</Link>}
              </div>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
