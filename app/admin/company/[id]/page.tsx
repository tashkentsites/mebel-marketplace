import Link from 'next/link'
import { notFound } from 'next/navigation'
import { setCompanyStatus } from '@/app/admin/actions'
import { formatPhone, formatPrice, telHref, WORK_TYPES } from '@/lib/constants'
import { ORDER_STATUSES } from '@/lib/orders'
import { requireAdmin } from '@/lib/session'
import { ShareRows } from '@/components/share-rows'
import { IconBack } from '@/components/ui-icons'
import { COMPANY_STATUS } from '@/lib/company-status'
import { WorksGrid } from '@/app/admin/works/works-grid'
import { ReviewsList, type AdminReview } from '@/app/admin/reviews/reviews-list'
import { toWorks, WORK_FIELDS } from '@/lib/admin-works'
import { BlockCompany } from './block-company'
import { SubmitButton } from '@/components/submit-button'

export const metadata = { title: 'Мастерская' }

type Detail = {
  company_id: number
  name: string
  slug: string | null
  status: string
  district: string | null
  address: string | null
  work_type: keyof typeof WORK_TYPES | null
  phone_public: string | null
  instagram: string | null
  telegram: string | null
  description: string | null
  logo_url: string | null
  moderation_note: string | null
  created_at: string
  views_count: number
  owner_email: string | null
  products_total: number
  products_active: number
  clients_count: number
  orders_total: number
  orders_new: number
  orders_contacted: number
  orders_measure: number
  orders_progress: number
  orders_done: number
  orders_cancelled: number
  revenue_done: number
}

export default async function AdminCompanyPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  if (!/^\d+$/.test(id)) notFound()

  const { supabase } = await requireAdmin()
  const weekStart = new Date(new Date().getTime() - 6 * 864e5).toISOString().slice(0, 10)
  const [{ data }, worksResult, reviewsResult, callsResult] = await Promise.all([
    supabase.rpc('admin_company_detail', { p_id: Number(id) }),
    supabase.from('products').select(WORK_FIELDS).eq('company_id', Number(id)).order('created_at', { ascending: false }).limit(8),
    supabase
      .from('reviews')
      .select('id, rating, text, author_name, status, created_at, companies (id, name)')
      .eq('company_id', Number(id))
      .order('created_at', { ascending: false })
      .limit(5),
    supabase.from('contact_views').select('visitor', { count: 'exact', head: true }).eq('company_id', Number(id)).gte('day', weekStart),
  ])
  const company = (data?.[0] ?? null) as Detail | null

  if (!company) notFound()

  const works = toWorks(worksResult.data)
  const reviews = (reviewsResult.data ?? []) as unknown as AdminReview[]

  const funnel = [
    ['new', company.orders_new],
    ['contacted', company.orders_contacted],
    ['measurement', company.orders_measure],
    ['in_progress', company.orders_progress],
    ['done', company.orders_done],
    ['cancelled', company.orders_cancelled],
  ] as const

  const state = COMPANY_STATUS[company.status]
  const fields = { id: company.company_id, back: `/admin/company/${company.company_id}` }
  const figures: [string, string][] = [
    ['Просмотров страницы', company.views_count.toLocaleString('ru-RU')],
    ['Открыли номер за неделю', (callsResult.count ?? 0).toLocaleString('ru-RU')],
    ['Клиентов', company.clients_count.toLocaleString('ru-RU')],
    ['Заявок', company.orders_total.toLocaleString('ru-RU')],
    ['Работ в каталоге', `${company.products_active} из ${company.products_total}`],
  ]

  return (
    <>
      <Link href="/admin/companies" prefetch={false} className="link mb-2 inline-flex min-h-11 items-center gap-1"><IconBack className="size-5" />Все мастерские</Link>

      <header className="mb-6 flex flex-wrap items-start gap-x-5 gap-y-4">
        <div className="avatar size-20 overflow-hidden text-3xl">
          {company.logo_url
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={company.logo_url} alt="" className="size-full object-cover" />
            : company.name.charAt(0)}
        </div>
        <div className="min-w-0 flex-1 basis-64">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <h1 className="display text-4xl text-text">{company.name}</h1>
            <span className={`badge ${state?.badge ?? ''}`}>{state?.label ?? company.status}</span>
          </div>
          <p className="mt-1 text-text-muted">
            {[company.work_type && WORK_TYPES[company.work_type], company.district && `${company.district} район`, `на площадке с ${new Date(company.created_at).toLocaleDateString('ru-RU', { timeZone: 'Asia/Tashkent' })}`].filter(Boolean).join(', ')}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-x-5">
            {company.phone_public && <a href={telHref(company.phone_public)} className="link num inline-flex min-h-11 items-center">{formatPhone(company.phone_public)}</a>}
            {company.owner_email && <a href={`mailto:${company.owner_email}`} className="link inline-flex min-h-11 items-center">{company.owner_email}</a>}
            {company.instagram && <a href={`https://instagram.com/${company.instagram}`} target="_blank" rel="noopener noreferrer" className="link inline-flex min-h-11 items-center">Instagram</a>}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {company.status === 'active' && (
            <>
              <Link href={`/company/${company.slug ?? company.company_id}`} prefetch={false} className="btn btn-glass">Открыть страницу</Link>
              <BlockCompany id={company.company_id} name={company.name} />
            </>
          )}
          {company.status === 'blocked' && (
            <form action={setCompanyStatus}>
              <input type="hidden" name="id" value={fields.id} />
              <input type="hidden" name="back" value={fields.back} />
              <input type="hidden" name="status" value="pending" />
              <SubmitButton className="btn btn-glass">Вернуть на проверку</SubmitButton>
            </form>
          )}
          {company.status !== 'active' && (
            <form action={setCompanyStatus}>
              <input type="hidden" name="id" value={fields.id} />
              <input type="hidden" name="back" value={fields.back} />
              <input type="hidden" name="status" value="active" />
              <SubmitButton className="btn btn-primary">Одобрить</SubmitButton>
            </form>
          )}
        </div>
      </header>

      {company.moderation_note && <p className="note note-process mb-6"><b>Причина отказа:</b> {company.moderation_note}</p>}
      {company.description && <p className="mb-6 max-w-prose text-text-muted">{company.description}</p>}

      <dl className="surface grid grid-cols-2 overflow-hidden lg:grid-cols-5">
        {figures.map(([label, value]) => (
          <div key={label} className="max-lg:last:col-span-2 flex flex-col-reverse justify-end border-b border-r border-line/60 p-5">
            <dt className="mt-1 text-[0.9375rem] text-text-muted">{label}</dt>
            <dd className="display num text-4xl text-text">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="hint">Контакты клиентов видит только мастер, здесь лишь их число.</p>

      <section className="mt-8">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="display text-2xl text-text">Последние работы</h2>
          {company.products_total > works.length && <Link href={`/admin/works?company=${company.company_id}`} prefetch={false} className="link inline-flex min-h-11 items-center">Все работы: {company.products_total}</Link>}
        </div>
        {works.length === 0
          ? <p className="surface px-6 py-8 text-text-muted">Мастер ещё ничего не добавил. Позвоните и помогите с первой работой: без фото страницу почти не открывают.</p>
          : <WorksGrid works={works} showCompany={false} />}
      </section>

      <section className="mt-8 max-w-3xl">
        <h2 className="display mb-3 text-2xl text-text">Как идут заявки</h2>
        {company.orders_total === 0 ? (
          <p className="surface px-6 py-8 text-text-muted">Заявок пока не было.</p>
        ) : (
          <div className="surface p-5 pt-1 sm:px-6">
            <ShareRows rows={funnel.map(([status, value]) => ({ label: ORDER_STATUSES[status], value }))} total={company.orders_total} />
            {company.revenue_done > 0 && (
              <p className="mt-5 border-t border-line pt-4 text-text-muted">
                Завершено заказов на <strong className="num text-text">{formatPrice(company.revenue_done)}</strong>
              </p>
            )}
          </div>
        )}
      </section>

      {reviews.length > 0 && (
        <section className="mt-8 max-w-3xl">
          <h2 className="display mb-3 text-2xl text-text">Последние отзывы</h2>
          <ReviewsList reviews={reviews} filters={false} />
        </section>
      )}
    </>
  )
}
