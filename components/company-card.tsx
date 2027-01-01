'use client'

import Link from 'next/link'
import { useDict } from '@/components/locale-provider'
import { Stars } from '@/components/stars'
import { districtIn } from '@/lib/i18n'
import type { Company } from '@/lib/types'

/** Карточка мебельщика в списке мастеров. */
export function CompanyCard({ company }: { company: Company }) {
  const dict = useDict()
  const facts = [
    company.work_type && dict.workTypes[company.work_type],
    company.district && districtIn(dict, company.district),
  ].filter(Boolean)

  return (
    <Link href={`/company/${company.slug ?? company.id}`} prefetch={false} className="drop surface flex gap-4 p-5 sm:p-6">
      <span className="avatar display size-18 rounded-3xl! text-3xl">
        {company.logo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={company.logo_url} alt="" loading="lazy" />
        ) : (
          company.name.charAt(0)
        )}
      </span>

      <span className="min-w-0 flex-1">
        <span className="display block text-2xl text-text">{company.name}</span>
        <span className="mt-1 block text-text-muted">{facts.join(', ')}</span>
        {company.rating_count > 0 && (
          <Stars value={Number(company.rating_avg)} count={company.rating_count} className="mt-1.5" />
        )}
        {company.description && <span className="mt-2.5 line-clamp-2 text-text">{company.description}</span>}
      </span>
    </Link>
  )
}
