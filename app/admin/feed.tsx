'use client'

import Link from 'next/link'
import { useState } from 'react'
import { IconNews, IconPhone, IconPhotos, IconRequests, IconStore, IconUser } from '@/components/ui-icons'
import { StarShape } from '@/components/stars'
import type { FeedEvent, FeedKind, Side } from '@/lib/admin-feed'
import { waiting } from '@/lib/when'

const ICON: Record<FeedKind, React.ReactNode> = {
  shop: <IconStore />,
  work: <IconPhotos />,
  call: <IconPhone />,
  review: <StarShape className="size-5 text-star" />,
  ticket: <IconRequests />,
  person: <IconUser />,
}
const SIDES: [Side | '', string][] = [['', 'Всё'], ['master', 'Мастера'], ['buyer', 'Покупатели']]
const SHORT = 8

const ago = (iso: string, now: number) => {
  const text = waiting(iso, now)
  return text === 'только что' ? text : `${text} назад`
}

/** Лента площадки: кто пришёл, что добавили, кому хотят позвонить. */
export function Feed({ events, now }: { events: FeedEvent[]; now: number }) {
  const [side, setSide] = useState<Side | ''>('')
  const [all, setAll] = useState(false)
  const shown = events.filter((e) => !side || e.side === side)

  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="display text-2xl text-text">Что нового</h2>
        <div className="segmented">
          {SIDES.map(([value, label]) => (
            <button key={value} type="button" aria-pressed={side === value} onClick={() => setSide(value)} className="px-3.5!">{label}</button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="surface flex items-center gap-3 px-6 py-8 text-text-muted"><IconNews className="size-5 shrink-0" />Пока тихо. Новые события появятся здесь сами.</p>
      ) : (
        <ul className="surface rows overflow-hidden">
          {shown.slice(0, all ? undefined : SHORT).map((e) => (
            <li key={e.key}>
              <Link href={e.href} prefetch={false} className="row row-hover">
                <span aria-hidden className="avatar">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {e.image ? <img src={e.image} alt="" loading="lazy" /> : ICON[e.kind]}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-text">{e.title}</span>
                  {e.note && <span className="block truncate text-text-muted">{e.note}</span>}
                  <time dateTime={e.at} className="num block text-[0.9375rem] text-text-muted">{ago(e.at, now)}</time>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {shown.length > SHORT && (
        <button type="button" className="btn btn-quiet mt-2" onClick={() => setAll(!all)}>{all ? 'Свернуть' : 'Показать ещё'}</button>
      )}
    </section>
  )
}
