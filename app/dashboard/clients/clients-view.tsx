'use client'

import Link from 'next/link'
import { useMemo, useRef, useState } from 'react'
import { IconPhone, IconSearch } from '@/components/ui-icons'
import { EmptyState, ScreenTitle } from '@/components/ui/states'
import { toast } from '@/components/ui/toast'
import { formatPhone, telHref } from '@/lib/constants'
import { ORDER_SOURCES } from '@/lib/orders'
import { useHotkeys } from '@/lib/use-hotkeys'
import { useStored } from '@/lib/use-stored'

export type ClientRow = { id: number; full_name: string; phone: string | null; source: string | null; created_at: string; orders: { id: number; status: string }[] }
type Sort = 'new' | 'name' | 'orders'
const SORTS: Record<Sort, string> = { new: 'Сначала новые', name: 'По имени', orders: 'Больше заказов' }
const FIRST: Sort = 'new'

/** База клиентов: ищется на ходу по имени и любому куску номера. */
export function ClientsView({ clients, start }: { clients: ClientRow[]; start: string }) {
  const [q, setQ] = useState(start)
  const [sort, setSort] = useStored<Sort>('mebel:clients-sort', FIRST)
  const search = useRef<HTMLInputElement>(null)
  useHotkeys({ Slash: () => search.current?.focus() })

  const shown = useMemo(() => {
    const word = q.trim().toLowerCase()
    const digits = word.replace(/\D/g, '')
    const list = clients.filter((c) => !word || c.full_name?.toLowerCase().includes(word) || (digits.length > 2 && (c.phone ?? '').includes(digits)))
    if (sort === 'name') return list.toSorted((a, b) => (a.full_name ?? '').localeCompare(b.full_name ?? '', 'ru'))
    if (sort === 'orders') return list.toSorted((a, b) => (b.orders?.length ?? 0) - (a.orders?.length ?? 0))
    return list
  }, [clients, q, sort])

  return (
    <>
      <ScreenTitle title="Клиенты" text="Все, кто оставлял заявку или кого вы записали сами. Базу видите только вы." />

      {clients.length === 0 ? (
        <EmptyState title="Клиентов пока нет" text="Они появятся сами с первой заявкой. Или запишите того, кто уже звонил.">
          <Link href="/dashboard/orders?new=1" prefetch={false} className="btn btn-primary">Записать заказ</Link>
        </EmptyState>
      ) : (
        <>
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <label className="glass flex min-w-0 flex-1 items-center rounded-full! max-sm:basis-full sm:max-w-88">
              <IconSearch className="ml-4 size-5 shrink-0 text-text-muted" />
              <input
                ref={search}
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Имя или часть номера"
                aria-label="Поиск по клиентам"
                className="min-h-11 min-w-0 flex-1 rounded-full bg-transparent px-3 outline-none placeholder:text-text-muted"
              />
            </label>
            <select value={sort} aria-label="Порядок" onChange={(e) => setSort(e.target.value as Sort)} className="field field-round min-h-11! w-auto! pr-10!">
              {(Object.keys(SORTS) as Sort[]).map((k) => <option key={k} value={k}>{SORTS[k]}</option>)}
            </select>
            <span aria-live="polite" className="num text-text-muted max-sm:hidden">{shown.length} из {clients.length}</span>
          </div>

          {shown.length === 0 ? (
            <EmptyState title="Никого не нашли" text="Попробуйте часть имени или три цифры номера подряд.">
              <button type="button" className="btn btn-glass" onClick={() => setQ('')}>Показать всех</button>
            </EmptyState>
          ) : (
            <div className="surface rows overflow-hidden">
              {shown.map((client) => {
                const count = client.orders?.length ?? 0
                return (
                  <div key={client.id} className="row row-hover">
                    <span className="avatar max-sm:hidden" aria-hidden>{client.full_name?.charAt(0) ?? '?'}</span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold text-text">{client.full_name ?? 'Без имени'}</div>
                      <div className="text-[0.9375rem] text-text-muted">
                        {ORDER_SOURCES[client.source as keyof typeof ORDER_SOURCES] ?? client.source ?? 'Источник не указан'}
                      </div>
                    </div>
                    {client.phone && (
                      <button
                        type="button"
                        className="num min-h-11 rounded-full text-left text-text-muted hover:text-link max-sm:hidden"
                        data-tip="Скопировать"
                        onClick={async () => {
                          await navigator.clipboard.writeText(`+${client.phone!.replace(/\D/g, '')}`)
                          toast('Номер скопирован', { tone: 'done' })
                        }}
                      >
                        {formatPhone(client.phone)}
                      </button>
                    )}
                    <div className="w-28 text-right max-sm:w-auto">
                      {count > 0 ? (
                        <Link href={`/dashboard/orders?open=${client.orders.at(-1)!.id}`} prefetch={false} className="link num inline-flex min-h-11 items-center">
                          Заказов: {count}
                        </Link>
                      ) : (
                        <span className="text-text-muted">Без заказов</span>
                      )}
                    </div>
                    {client.phone && (
                      <a href={telHref(client.phone)} aria-label={`Позвонить: ${formatPhone(client.phone)}`} className="btn btn-glass btn-icon"><IconPhone /></a>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </>
      )}
    </>
  )
}
