import { MastersView, type MastersParams as SearchParams } from '@/components/catalog/masters-view'
import { PUBLIC_COMPANY_FIELDS, WORK_TYPES } from '@/lib/constants'
import { getDictionary } from '@/lib/locale'
import { createClient } from '@/lib/supabase/server'
import type { Company } from '@/lib/types'

export const revalidate = 300

export const metadata = {
  title: 'Мебельные мастера и фабрики Ташкента',
  description:
    'Все мебельщики города в одном списке: кто делает готовую мебель, кто на заказ. Фильтр по районам, прямые телефоны.',
}

async function getCompanies(params: SearchParams) {
  try {
    const supabase = await createClient()
    let query = supabase.from('companies').select(PUBLIC_COMPANY_FIELDS).eq('status', 'active')

    if (params.work_type && params.work_type in WORK_TYPES) {
      // «Готовая и на заказ» подходит под оба запроса.
      query =
        params.work_type === 'both'
          ? query.eq('work_type', 'both')
          : query.in('work_type', [params.work_type, 'both'])
    }

    if (params.district) query = query.eq('district', params.district)

    const { data } = await query
      .order('boosted_until', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false })
      .limit(100)

    return (data ?? []) as Company[]
  } catch {
    return [] as Company[]
  }
}

export default async function CompaniesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const params = await searchParams
  const dict = await getDictionary()
  const companies = await getCompanies(params)
  const t = dict.companies

  return (
    <div className="page py-8 sm:py-12">
      <h1 className="display text-5xl text-text sm:text-6xl">{t.title}</h1>
      <p className="mb-7 mt-4 max-w-xl text-lg text-text-muted">{t.lead}</p>
      <MastersView
        companies={companies}
        params={params}
        texts={{
          search: t.search,
          allWork: t.allWork,
          anyDistrict: dict.catalog.anyDistrict,
          district: dict.catalog.district,
          empty: t.empty,
          emptyAction: t.emptyAction,
          notFound: t.notFound,
          notFoundText: t.notFoundText,
          reset: dict.catalog.reset,
        }}
      />
    </div>
  )
}
