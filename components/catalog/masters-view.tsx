'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useOptimistic, useState, useTransition } from 'react'
import { CompanyCard } from '@/components/company-card'
import { useDict } from '@/components/locale-provider'
import { EmptyState } from '@/components/ui/states'
import { IconSearch } from '@/components/ui-icons'
import { DISTRICTS, WORK_TYPES } from '@/lib/constants'
import { districtIn } from '@/lib/i18n'
import type { Company } from '@/lib/types'

export type MastersParams = { work_type?: string; district?: string }

function href(params: MastersParams) {
  const query = new URLSearchParams(Object.entries(params).filter(([, v]) => Boolean(v)) as [string, string][]).toString()
  return query ? `/companies?${query}` : '/companies'
}

/** Список мастеров: что делают и район отбирает сервер, имя ищется сразу по набранному. */
export function MastersView({
  companies,
  params: initial,
  texts: t,
}: {
  companies: Company[]
  params: MastersParams
  texts: Record<'search' | 'allWork' | 'anyDistrict' | 'district' | 'empty' | 'emptyAction' | 'notFound' | 'notFoundText' | 'reset', string>
}) {
  const dict = useDict()
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [params, setParams] = useOptimistic(initial)
  const [q, setQ] = useState('')

  const go = (next: MastersParams) =>
    startTransition(() => {
      setParams(next)
      router.replace(href(next), { scroll: false })
    })

  const word = q.trim().toLowerCase()
  const shown = word ? companies.filter((c) => `${c.name} ${c.description ?? ''}`.toLowerCase().includes(word)) : companies
  const filtered = Boolean(word || params.work_type || params.district)
  const tab = (value: string | undefined, label: string) => {
    const next = { ...params, work_type: value }
    return (
      <Link
        key={label}
        href={href(next)}
        prefetch={false}
        aria-current={params.work_type === value || undefined}
        className="chip"
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey) return
          e.preventDefault()
          go(next)
        }}
      >
        {label}
      </Link>
    )
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <label className="glass flex w-full items-center rounded-full! sm:w-72">
          <IconSearch className="ml-5 size-5 shrink-0 text-text-muted" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.search}
            aria-label={t.search}
            className="min-h-12 min-w-0 flex-1 rounded-full bg-transparent px-3 outline-none placeholder:text-text-muted"
          />
        </label>
        <select
          value={params.district ?? ''}
          aria-label={t.district}
          onChange={(e) => go({ ...params, district: e.target.value || undefined })}
          className="field field-round w-auto! max-sm:w-full!"
        >
          <option value="">{t.anyDistrict}</option>
          {DISTRICTS.map((d) => <option key={d} value={d}>{districtIn(dict, d)}</option>)}
        </select>
        <div className="flex flex-wrap gap-2">
          {tab(undefined, t.allWork)}
          {Object.keys(WORK_TYPES).map((v) => tab(v, dict.workTypes[v as keyof typeof WORK_TYPES]))}
        </div>
      </div>

      <div aria-busy={pending} className={`mt-7 transition-opacity duration-200 ${pending ? 'opacity-45' : ''}`}>
        {shown.length > 0 ? (
          <div className="grid gap-3 sm:gap-4 lg:grid-cols-2">
            {shown.map((company) => <CompanyCard key={company.id} company={company} />)}
          </div>
        ) : filtered ? (
          <EmptyState title={t.notFound} text={t.notFoundText}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setQ('')
                go({})
              }}
            >
              {t.reset}
            </button>
          </EmptyState>
        ) : (
          <EmptyState title={t.empty}>
            <Link href="/dashboard" prefetch={false} className="btn btn-primary">{t.emptyAction}</Link>
          </EmptyState>
        )}
      </div>
    </>
  )
}
