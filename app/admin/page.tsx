import Link from 'next/link'
import { ShareRows } from '@/components/share-rows'
import { SubmitButton } from '@/components/submit-button'
import { ScreenTitle } from '@/components/ui/states'
import { IconChevron, IconNews } from '@/components/ui-icons'
import { formatPrice } from '@/lib/constants'
import { hasAiKey } from '@/lib/groq'
import { requireAdmin } from '@/lib/session'
import { confirmPromotion } from './actions'
import { CompaniesView, type CompanyStats } from './companies-view'
import { ViewsChart } from './views-chart'

export const metadata = { title: 'Управление площадкой' }

type Overview = {
  companies_total: number
  companies_pending: number
  companies_active: number
  products_total: number
  orders_total: number
  orders_new: number
  clients_total: number
  users_total: number
  views_today: number
  views_week: number
  views_total: number
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>
}) {
  const { status: filter } = await searchParams
  const { supabase } = await requireAdmin()

  const now = new Date().getTime()
  const since = new Date(now - 13 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)

  const [overviewResult, companiesResult, promotionsResult, visitsResult, worksResult, ticketsResult] = await Promise.all([
    supabase.rpc('admin_overview'),
    supabase.rpc('admin_company_stats'),
    supabase
      .from('promotions')
      .select('*, companies (id, name)')
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(50),
    supabase.from('site_visits').select('day, views').gte('day', since).order('day'),
    supabase.from('products').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('support_tickets').select('id', { count: 'exact', head: true }).eq('status', 'open'),
  ])

  const overview = (overviewResult.data?.[0] ?? null) as Overview | null
  const allCompanies = (companiesResult.data ?? []) as CompanyStats[]
  const promotions = promotionsResult.data ?? []

  // Воронка по всей площадке — складываем счётчики мастерских
  const sum = (pick: (c: CompanyStats) => number) => allCompanies.reduce((t, c) => t + pick(c), 0)
  const newOrders = sum((c) => c.new_orders)
  const doneOrders = sum((c) => c.done_orders)
  const totalOrders = overview?.orders_total ?? sum((c) => c.orders_count)
  const inWork = Math.max(0, totalOrders - newOrders - doneOrders)

  // Дни без посещений в базе не хранятся — дорисуем нулями, иначе график «рвётся»
  const visitsByDay = new Map(
    (visitsResult.data ?? []).map((v) => [v.day as string, v.views as number]),
  )
  const days = Array.from({ length: 14 }, (_, i) => {
    const date = new Date(now - (13 - i) * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
    return { day: date, views: visitsByDay.get(date) ?? 0 }
  })

  // Само значение не показываем и не логируем — только факт наличия
  const aiReady = await hasAiKey()

  const tasks = [
    { label: 'Мастерские ждут проверки', value: overview?.companies_pending ?? 0, href: '/admin/approvals?tab=companies' },
    { label: 'Работы ждут проверки', value: worksResult.count ?? 0, href: '/admin/approvals?tab=works' },
    { label: 'Люди ждут ответа в поддержке', value: ticketsResult.count ?? 0, href: '/admin/support' },
  ].filter((t) => t.value > 0)

  const figures: { label: string; value: number; note?: string; href?: string }[] = [
    { label: 'Просмотров сегодня', value: overview?.views_today ?? 0, note: `за неделю ${(overview?.views_week ?? 0).toLocaleString('ru-RU')}` },
    { label: 'Мастерских в каталоге', value: overview?.companies_active ?? 0, note: `всего ${overview?.companies_total ?? 0}` },
    { label: 'Работ', value: overview?.products_total ?? 0 },
    { label: 'Людей на площадке', value: overview?.users_total ?? 0, href: '/admin/users' },
  ]
  const stages = [
    { label: 'Ждут звонка мастера', value: newOrders },
    { label: 'В работе', value: inWork },
    { label: 'Завершены', value: doneOrders },
  ]

  return (
    <>
      <ScreenTitle title="Сводка" text="Посещения, мастерские и заявки по всей площадке.">
        <Link href="/admin/news" prefetch={false} className="btn btn-glass"><IconNews />Написать новость</Link>
      </ScreenTitle>

      <section className="mb-6">
        {tasks.length === 0 ? (
          <p className="note note-done">Очередь разобрана, никто не ждёт вашего решения.</p>
        ) : (
          <ul className="surface rows overflow-hidden">
            {tasks.map((t) => (
              <li key={t.label}>
                <Link href={t.href} prefetch={false} className="row row-hover">
                  <span className="display num w-10 text-3xl text-link">{t.value}</span>
                  <span className="flex-1 font-semibold text-text">{t.label}</span>
                  <IconChevron className="size-5 text-text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Ждут подтверждения оплаты */}
      {promotions.length > 0 && (
        <section className="mb-6">
          <h2 className="display mb-3 text-2xl text-text">Продвижение ждёт оплаты</h2>
          <ul className="surface rows">
            {promotions.map((promo) => (
              <li key={promo.id} className="row flex-wrap">
                <div className="min-w-0 flex-1 basis-56">
                  <div className="font-semibold text-text">{(promo.companies as { name?: string } | null)?.name ?? 'Мастерская'}</div>
                  <div className="num text-text-muted">
                    {promo.hours} ч за {formatPrice(promo.amount)}, заказ от {new Date(promo.created_at).toLocaleDateString('ru-RU', { timeZone: 'Asia/Tashkent' })}
                  </div>
                </div>
                <form action={confirmPromotion}>
                  <input type="hidden" name="id" value={promo.id} />
                  <SubmitButton className="btn btn-primary">Оплата пришла, запустить</SubmitButton>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[1.7fr_1fr]">
        <ViewsChart days={days} />
        <div className="grid gap-4">
          <dl className="surface grid grid-cols-2 overflow-hidden">
            {figures.map((f) => (
              <div key={f.label} className="relative flex flex-col-reverse justify-end border-b border-r border-line/60 p-5 [&:has(a:hover)]:bg-accent-soft/40">
                <dt className="mt-1 text-[0.9375rem] text-text-muted">
                  {f.href ? <Link href={f.href} prefetch={false} className="after:absolute after:inset-0">{f.label}</Link> : f.label}
                  {f.note && <span className="num block">{f.note}</span>}
                </dt>
                <dd className="display num text-4xl text-text">{f.value.toLocaleString('ru-RU')}</dd>
              </div>
            ))}
          </dl>
          <section className="surface p-5">
            <h2 className="flex items-baseline justify-between gap-3 font-semibold text-text">
              Заявки мастерам <span className="num">{totalOrders.toLocaleString('ru-RU')}</span>
            </h2>
            <ShareRows rows={stages} total={totalOrders} />
          </section>
        </div>
      </div>

      <section className="mt-10">
        <h2 className="display mb-3 text-2xl text-text">Мастерские</h2>
        <CompaniesView companies={allCompanies} start={filter ?? ''} />
      </section>

      {/* Видит ли сайт ключ помощника. Само значение не показываем и не пишем в логи */}
      <p className={`note mt-8 ${aiReady ? '' : 'note-error'}`}>
        {aiReady
          ? 'Помощник с текстами для мастеров работает.'
          : 'Помощник с текстами выключен. Добавьте ключ Groq в настройках воркера как Secret с именем GROQ_API_KEY.'}
      </p>
    </>
  )
}
