'use client'

import Link from 'next/link'
import { useState, useTransition } from 'react'
import { setReviewHidden } from '@/app/admin/actions'
import { Stars } from '@/components/stars'
import { EmptyState } from '@/components/ui/states'
import { toast } from '@/components/ui/toast'
import { dateTime } from '@/lib/when'

export type AdminReview = {
  id: number
  rating: number
  text: string | null
  author_name: string | null
  status: string
  created_at: string
  companies: { id: number; name: string } | null
}
const FILTERS = [['', 'Все'], ['low', 'Три звезды и ниже'], ['hidden', 'Скрытые']] as const

/** Отзывы покупателей. Грубый или поддельный можно скрыть, потом вернуть. */
export function ReviewsList({ reviews, filters = true }: { reviews: AdminReview[]; filters?: boolean }) {
  const [changed, setChanged] = useState<Record<number, boolean>>({})
  const [filter, setFilter] = useState<string>('')
  const [, run] = useTransition()

  const hidden = (r: AdminReview) => changed[r.id] ?? r.status === 'hidden'
  const shown = reviews.filter((r) => (filter === 'low' ? r.rating <= 3 : filter !== 'hidden' || hidden(r)))

  function change(review: AdminReview, to: boolean, quiet = false) {
    setChanged((old) => ({ ...old, [review.id]: to }))
    run(async () => {
      const { error } = await setReviewHidden(review.id, to).catch(() => ({ error: 'Нет связи. Не сохранилось.' }))
      if (error) {
        setChanged((old) => ({ ...old, [review.id]: !to }))
        toast(error, { tone: 'error' })
      } else if (!quiet) {
        toast(to ? 'Отзыв скрыт' : 'Отзыв снова виден', { action: { label: 'Отменить', run: () => change(review, !to, true) } })
      }
    })
  }

  return (
    <>
      {filters && (
        <div className="rail mb-5 max-sm:-mx-4 max-sm:px-4">
          {FILTERS.map(([value, label]) => (
            <button key={value} type="button" className="chip" aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>
          ))}
        </div>
      )}
      {shown.length === 0 ? (
        <EmptyState title="Отзывов нет" text="Когда покупатель оценит мастера, отзыв появится здесь." />
      ) : (
        <ul className="surface rows">
          {shown.map((r) => (
            <li key={r.id} className="flex flex-wrap items-start gap-x-6 gap-y-3 p-5 sm:px-6">
              <div className={`min-w-0 flex-1 basis-72 ${hidden(r) ? 'opacity-60' : ''}`}>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <Stars value={r.rating} count={1} className="[&>span:last-child]:hidden" />
                  <span className="font-semibold text-text">{r.author_name ?? 'Покупатель'}</span>
                  {hidden(r) && <span className="badge badge-error">Скрыт</span>}
                </div>
                <p className="num text-[0.9375rem] text-text-muted">
                  {filters && r.companies && <><Link href={`/admin/company/${r.companies.id}`} prefetch={false} className="link">{r.companies.name}</Link>, </>}
                  {dateTime(r.created_at)}
                </p>
                <p className="mt-2 max-w-prose text-text [overflow-wrap:anywhere]">{r.text || <span className="text-text-muted">Без текста, только оценка.</span>}</p>
              </div>
              <button type="button" className="btn btn-glass btn-sm" onClick={() => change(r, !hidden(r))}>{hidden(r) ? 'Вернуть' : 'Скрыть'}</button>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
