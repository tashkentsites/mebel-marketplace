'use client'

import Link from 'next/link'
import { useMemo, useRef, useState } from 'react'
import { deleteUser, setUserBlocked } from '@/app/admin/actions'
import { IconSearch } from '@/components/ui-icons'
import { ConfirmForm } from '@/components/ui/confirm'
import { EmptyState, ScreenTitle } from '@/components/ui/states'
import { formatPhone } from '@/lib/constants'
import { useHotkeys } from '@/lib/use-hotkeys'

export type UserRow = {
  id: string
  email: string | null
  name: string | null
  phone: string | null
  role: string
  created: string
  lastSeen: string | null
  blocked: boolean
  isMe: boolean
  company: { id: number; name: string; orders: number; clients: number } | null
}
const ROLE: Record<string, string> = { admin: 'Администратор', seller: 'Мастер', buyer: 'Покупатель' }
const FILTERS = [['', 'Все'], ['seller', 'Мастера'], ['buyer', 'Покупатели'], ['blocked', 'Заблокированные']] as const
const STEP = 100

/** Все аккаунты. Поиск на ходу по имени, почте, номеру и мастерской. */
export function UsersView({ users, start }: { users: UserRow[]; start: string }) {
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<string>(FILTERS.some(([v]) => v === start) ? start : '')
  const [limit, setLimit] = useState(STEP)
  const search = useRef<HTMLInputElement>(null)
  useHotkeys({ Slash: () => search.current?.focus() })

  const shown = useMemo(() => {
    const word = q.trim().toLowerCase()
    const digits = word.replace(/\D/g, '')
    return users.filter((u) => (filter === 'blocked' ? u.blocked : !filter || u.role === filter)
      && (!word
        || `${u.name ?? ''} ${u.email ?? ''} ${u.company?.name ?? ''}`.toLowerCase().includes(word)
        || (digits.length > 2 && (u.phone ?? '').includes(digits))))
  }, [users, q, filter])

  return (
    <>
      <ScreenTitle title="Аккаунты" text="Блокировка закрывает вход, вернуть доступ можно всегда. Удаление стирает человека вместе с мастерской." />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <label className="glass flex min-w-0 flex-1 items-center rounded-full! max-sm:basis-full sm:max-w-88">
          <IconSearch className="ml-4 size-5 shrink-0 text-text-muted" />
          <input
            ref={search}
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Имя, почта, номер, мастерская"
            aria-label="Поиск по аккаунтам"
            className="min-h-11 min-w-0 flex-1 rounded-full bg-transparent px-3 outline-none placeholder:text-text-muted"
          />
        </label>
        <div className="rail max-sm:-mx-4 max-sm:px-4">
          {FILTERS.map(([value, label]) => (
            <button key={value} type="button" className="chip" aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>
          ))}
        </div>
        <span aria-live="polite" className="num text-text-muted max-sm:hidden">{shown.length} из {users.length}</span>
      </div>

      {shown.length === 0 ? (
        <EmptyState title="Никого не нашли" text="Попробуйте часть имени или почты.">
          <button type="button" className="btn btn-glass" onClick={() => { setQ(''); setFilter('') }}>Показать всех</button>
        </EmptyState>
      ) : (
        <ul className="surface rows overflow-hidden">
          {shown.slice(0, limit).map((u) => {
            const name = u.name ?? u.email ?? 'Без имени'
            return (
              <li key={u.id} className="row row-hover flex-wrap">
                <span aria-hidden className="avatar max-sm:hidden">{name.charAt(0).toUpperCase()}</span>
                <div className="min-w-0 flex-1 basis-60">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="font-semibold text-text">{name}</span>
                    <span className={`badge ${u.role === 'buyer' ? '' : 'badge-accent'}`}>{ROLE[u.role] ?? u.role}</span>
                    {u.blocked && <span className="badge badge-error">Заблокирован</span>}
                  </div>
                  <div className="num text-[0.9375rem] text-text-muted [overflow-wrap:anywhere]">
                    {[u.email, u.phone && formatPhone(u.phone)].filter(Boolean).join(', ')}
                  </div>
                </div>
                <div className="min-w-0 basis-48 text-[0.9375rem] text-text-muted max-sm:basis-full">
                  {u.company && (
                    <div>
                      <Link href={`/admin/company/${u.company.id}`} prefetch={false} className="link">{u.company.name}</Link>, заявок {u.company.orders}
                    </div>
                  )}
                  <div>{u.lastSeen ? `Последний вход ${u.lastSeen}` : `Создан ${u.created}, входов не было`}</div>
                </div>
                {u.isMe || u.role === 'admin' ? (
                  <span className="text-text-muted">{u.isMe ? 'Это вы' : 'Защищён от удаления'}</span>
                ) : (
                  <div className="flex gap-2">
                    <ConfirmForm
                      action={setUserBlocked}
                      fields={{ user_id: u.id, blocked: u.blocked ? '0' : '1' }}
                      trigger={u.blocked ? 'Вернуть доступ' : 'Заблокировать'}
                      triggerClass="btn btn-glass btn-sm"
                      title={u.blocked ? 'Вернуть доступ?' : 'Заблокировать?'}
                      text={u.blocked ? `${name} снова сможет войти.` : `${name} не сможет войти. Мастерская и заказы останутся на месте, доступ можно вернуть.`}
                      confirm={u.blocked ? 'Вернуть доступ' : 'Заблокировать'}
                    />
                    <ConfirmForm
                      action={deleteUser}
                      fields={{ user_id: u.id }}
                      trigger="Удалить"
                      size="sm"
                      title="Удалить аккаунт?"
                      text={`${name}. Вместе с аккаунтом исчезнут мастерская, работы, заявки и клиенты. Вернуть это будет нельзя.`}
                      confirm="Удалить навсегда"
                      pendingLabel="Удаляем…"
                    />
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
      {shown.length > limit && (
        <div className="mt-4 text-center"><button type="button" className="btn btn-glass" onClick={() => setLimit(limit + STEP)}>Показать ещё</button></div>
      )}
    </>
  )
}
