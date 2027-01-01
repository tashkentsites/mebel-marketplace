'use client'

import Link from 'next/link'
import { useMemo, useRef, useState } from 'react'
import { IconChevron, IconSearch } from '@/components/ui-icons'
import { EmptyState } from '@/components/ui/states'
import { companyProblems } from '@/lib/admin-signals'
import { COMPANY_STATUS } from '@/lib/company-status'
import { formatPhone, WORK_TYPES } from '@/lib/constants'
import { useHotkeys } from '@/lib/use-hotkeys'
import { useStored } from '@/lib/use-stored'

export type CompanyStats = {
  company_id: number
  name: string
  slug: string | null
  status: string
  district: string | null
  work_type: keyof typeof WORK_TYPES | null
  phone_public: string | null
  created_at: string
  views_count: number
  products_count: number
  clients_count: number
  orders_count: number
  new_orders: number
  done_orders: number
  /** Бот не подключён: мастер узнаёт о заявках, только когда сам зайдёт на сайт */
  no_bot?: boolean
}

type Column = 'views_count' | 'products_count' | 'clients_count' | 'orders_count'
type Sort = Column | 'created_at' | 'name'
const COLUMNS: [Column, string][] = [
  ['views_count', 'Просмотры'],
  ['products_count', 'Работы'],
  ['clients_count', 'Клиенты'],
  ['orders_count', 'Заявки'],
]
/** Отбор «Нужна помощь»: мастерские, у которых что-то мешает заказам */
const HELP = 'help'
const FIRST: Sort = 'created_at'

/** Все мастерские: поиск и отбор на ходу, нажатие на столбец меняет порядок. */
export function CompaniesView({ companies, logos, start }: { companies: CompanyStats[]; logos: Record<number, string>; start: string }) {
  const [q, setQ] = useState('')
  const [status, setStatus] = useState(start in COMPANY_STATUS || start === HELP ? start : '')
  const [sort, setSort] = useStored<Sort>('mebel:companies-sort', FIRST)
  const search = useRef<HTMLInputElement>(null)
  useHotkeys({ Slash: () => search.current?.focus() })

  const shown = useMemo(() => {
    const word = q.trim().toLowerCase()
    const digits = word.replace(/\D/g, '')
    return companies
      .filter((c) => (!status || (status === HELP ? companyProblems(c).length > 0 : c.status === status))
        && (!word || `${c.name} ${c.district ?? ''}`.toLowerCase().includes(word) || (digits.length > 2 && (c.phone_public ?? '').includes(digits))))
      .toSorted((a, b) => {
        if (sort === 'name') return a.name.localeCompare(b.name, 'ru')
        if (sort === 'created_at') return b.created_at.localeCompare(a.created_at)
        return b[sort] - a[sort]
      })
  }, [companies, q, status, sort])

  if (companies.length === 0) {
    return <EmptyState title="Мастерских пока нет" text="Первая появится здесь, как только мастер заполнит свою страницу." />
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <label className="glass flex min-w-0 flex-1 items-center rounded-full! max-sm:basis-full sm:max-w-88">
          <IconSearch className="ml-4 size-5 shrink-0 text-text-muted" />
          <input
            ref={search}
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Название, район или номер"
            aria-label="Поиск по мастерским"
            className="min-h-11 min-w-0 flex-1 rounded-full bg-transparent px-3 outline-none placeholder:text-text-muted"
          />
        </label>
        <div className="rail max-sm:-mx-4 max-sm:px-4">
          <button type="button" className="chip" aria-pressed={!status} onClick={() => setStatus('')}>Все</button>
          <button type="button" className="chip" aria-pressed={status === HELP} onClick={() => setStatus(HELP)}>Нужна помощь</button>
          {Object.entries(COMPANY_STATUS).map(([value, { label }]) => (
            <button key={value} type="button" className="chip" aria-pressed={status === value} onClick={() => setStatus(value)}>{label}</button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <EmptyState title="Ничего не нашли" text="Попробуйте часть названия или другой отбор.">
          <button type="button" className="btn btn-glass" onClick={() => { setQ(''); setStatus('') }}>Показать все</button>
        </EmptyState>
      ) : (
        <div className="surface overflow-hidden">
          <table className="stack-table w-full text-left">
            <thead className="text-text-muted">
              <tr className="border-b border-line">
                <Head id="name" sort={sort} onSort={setSort} className="pl-6">Мастерская</Head>
                <th scope="col" className="px-3 font-normal">Состояние</th>
                <Head id="created_at" sort={sort} onSort={setSort}>Пришла</Head>
                {COLUMNS.map(([id, label]) => <Head key={id} id={id} sort={sort} onSort={setSort} right>{label}</Head>)}
              </tr>
            </thead>
            <tbody>
              {shown.map((c) => {
                const state = COMPANY_STATUS[c.status]
                const problems = companyProblems(c)
                return (
                  <tr key={c.company_id} className="row-hover relative border-b border-line last:border-0">
                    <td className="px-3 py-3.5 lg:pl-6">
                      <div className="flex items-center gap-3.5">
                        <span aria-hidden className="avatar">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          {logos[c.company_id] ? <img src={logos[c.company_id]} alt="" loading="lazy" /> : c.name.charAt(0)}
                        </span>
                        <div className="min-w-0">
                          <Link href={`/admin/company/${c.company_id}`} prefetch={false} className="font-semibold text-text after:absolute after:inset-0">{c.name}</Link>
                          <div className="text-[0.9375rem] text-text-muted">
                            {[c.work_type && WORK_TYPES[c.work_type], c.district].filter(Boolean).join(', ')}
                            {c.phone_public && <span className="num block whitespace-nowrap">{formatPhone(c.phone_public)}</span>}
                          </div>
                          {problems.length > 0 && <div className="text-[0.9375rem] text-status-process first-letter:uppercase">{problems.join(', ')}</div>}
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3.5"><span className={`badge ${state?.badge ?? ''}`}>{state?.label ?? c.status}</span></td>
                    <td data-label="Пришла" className="num max-lg:hidden! whitespace-nowrap px-3 py-3.5">{new Date(c.created_at).toLocaleDateString('ru-RU', { timeZone: 'Asia/Tashkent' })}</td>
                    {COLUMNS.map(([id, label]) => (
                      <td key={id} data-label={label} className="num px-3 py-3.5 text-right last:pr-6">
                        <span>
                          {c[id].toLocaleString('ru-RU')}
                        </span>
                      </td>
                    ))}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

function Head({ id, sort, onSort, right, className = '', children }: {
  id: Sort
  sort: Sort
  onSort: (sort: Sort) => void
  right?: boolean
  className?: string
  children: React.ReactNode
}) {
  const active = sort === id
  return (
    <th scope="col" aria-sort={active ? (id === 'name' ? 'ascending' : 'descending') : undefined} className={`px-3 font-normal last:pr-6 ${right ? 'text-right' : ''} ${className}`}>
      <button type="button" onClick={() => onSort(id)} className={`press inline-flex min-h-12 items-center gap-1 whitespace-nowrap hover:text-text ${active ? 'font-semibold text-text' : ''}`}>
        {children}
        <IconChevron className={`size-4 rotate-90 ${active ? '' : 'invisible'}`} />
      </button>
    </th>
  )
}
