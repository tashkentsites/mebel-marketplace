import Link from 'next/link'
import { CallList } from '@/app/dashboard/call-list'
import { NoCompany } from '@/app/dashboard/no-company'
import { PhoneCard } from '@/app/dashboard/phone-card'
import { TelegramCard } from '@/app/dashboard/telegram-card'
import { ScreenTitle } from '@/components/ui/states'
import { IconPhone, IconPlus } from '@/components/ui-icons'
import { formatPhone, telHref } from '@/lib/constants'
import type { OrderStatus } from '@/lib/orders'
import { getSellerContext } from '@/lib/session'
import { gatewayEnabled } from '@/lib/telegram-gateway'
import { today, visitDay } from '@/lib/when'

export const metadata = { title: 'Сегодня' }

type Row = {
  id: number
  status: OrderStatus
  title: string | null
  comment: string | null
  created_at: string
  measurement_visit_date: string | null
  clients: { full_name: string | null; phone: string | null } | null
}

/**
 * «Сегодня» — экран, с которого мастер начинает день: кому позвонить,
 * куда ехать на замер, и только потом цифры.
 */
export default async function DashboardPage() {
  const { supabase, company } = await getSellerContext()
  if (!company) {
    return <NoCompany title="Сегодня" text="Название, телефон и чем занимаетесь. Это пара минут, и покупатели смогут вас найти. Потом добавите фото работ." />
  }

  const now = new Date().getTime()
  const weekAgo = new Date(now - 7 * 864e5).toISOString().slice(0, 10)

  const [ordersResult, productsResult, clientsResult, callsResult] = await Promise.all([
    supabase
      .from('orders')
      .select('id, status, title, comment, created_at, measurement_visit_date, clients (full_name, phone)')
      .eq('company_id', company.id)
      .order('created_at', { ascending: true }),
    supabase.from('products').select('id, status').eq('company_id', company.id),
    supabase.from('clients').select('id', { count: 'exact', head: true }).eq('company_id', company.id),
    supabase
      .from('contact_views')
      .select('visitor', { count: 'exact', head: true })
      .eq('company_id', company.id)
      .gte('day', weekAgo),
  ])

  const orders = (ordersResult.data ?? []) as unknown as Row[]
  const fresh = orders.filter((o) => o.status === 'new')
  const visits = orders
    .filter((o) => o.measurement_visit_date && !['done', 'cancelled'].includes(o.status) && o.measurement_visit_date.slice(0, 10) >= today(now))
    .sort((a, b) => a.measurement_visit_date!.localeCompare(b.measurement_visit_date!))
    .slice(0, 5)
  const inWork = orders.filter((o) => ['contacted', 'measurement', 'in_progress'].includes(o.status)).length
  const done = orders.filter((o) => o.status === 'done').length
  const active = (productsResult.data ?? []).filter((p) => p.status === 'active').length
  const pageHref = `/company/${company.slug ?? company.id}`

  const figures: { label: string; value: number; href?: string }[] = [
    { label: 'Хотели позвонить за неделю', value: callsResult.count ?? 0 },
    { label: 'Просмотров страницы', value: company.views_count ?? 0, href: pageHref },
    { label: 'Заказов в работе', value: inWork, href: '/dashboard/orders' },
    { label: 'Заказов готово', value: done, href: '/dashboard/orders?status=done' },
    { label: 'Клиентов в базе', value: clientsResult.count ?? 0, href: '/dashboard/clients' },
    { label: 'Работ в каталоге', value: active, href: '/dashboard/products' },
  ]

  return (
    <>
      <ScreenTitle title="Сегодня" text={company.name}>
        {company.status === 'active' && <Link href={pageHref} prefetch={false} className="btn btn-glass">Моя страница</Link>}
        <Link href="/dashboard/orders?new=1" prefetch={false} className="btn btn-primary"><IconPlus />Записать заказ</Link>
      </ScreenTitle>

      <div className="grid grid-cols-1 items-start gap-x-6 gap-y-8 xl:grid-cols-[1.7fr_1fr]">
        <section>
          <h2 className="display mb-3 flex items-center gap-2.5 text-2xl text-text">
            Позвоните первым {fresh.length > 0 && <span className="count">{fresh.length}</span>}
          </h2>
          <CallList
            now={now}
            orders={fresh.slice(0, 8).map((o) => ({
              id: o.id,
              title: o.title,
              comment: o.comment,
              created_at: o.created_at,
              name: o.clients?.full_name ?? 'Без имени',
              phone: o.clients?.phone ?? null,
            }))}
          />
          {fresh.length > 8 && (
            <Link href="/dashboard/orders?status=new" prefetch={false} className="link mt-2 inline-flex min-h-11 items-center">Все новые заявки</Link>
          )}
        </section>

        <section>
          <h2 className="display mb-3 text-2xl text-text">Ближайшие замеры</h2>
          {visits.length === 0 ? (
            <p className="surface px-6 py-8 text-text-muted">Замеров не назначено. День ставится в карточке заказа.</p>
          ) : (
            <ul className="surface rows">
              {visits.map((o) => (
                <li key={o.id} className="row">
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-status-process">{visitDay(o.measurement_visit_date!, now)}</div>
                    <Link href={`/dashboard/orders?open=${o.id}`} prefetch={false} className="block truncate text-text hover:text-link">
                      {o.clients?.full_name ?? 'Без имени'}{o.title ? `, ${o.title.toLowerCase()}` : ''}
                    </Link>
                  </div>
                  {o.clients?.phone && (
                    <a href={telHref(o.clients.phone)} aria-label={`Позвонить: ${formatPhone(o.clients.phone)}`} className="btn btn-glass btn-icon"><IconPhone /></a>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="mt-10">
        <h2 className="display mb-3 text-2xl text-text">Как идут дела</h2>
        <dl className="surface grid grid-cols-2 overflow-hidden md:grid-cols-3 xl:grid-cols-6">
          {figures.map((f) => (
            <div key={f.label} className="relative flex flex-col-reverse justify-end border-b border-r border-line/60 p-5 [&:has(a:hover)]:bg-accent-soft/40">
              <dt className="mt-1 text-[0.9375rem] text-text-muted">
                {f.href ? <Link href={f.href} prefetch={false} className="after:absolute after:inset-0">{f.label}</Link> : f.label}
              </dt>
              <dd className="display num text-4xl text-text">{f.value.toLocaleString('ru-RU')}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Заявки в Telegram и проверенный номер: чтобы клиент не ждал и доверял */}
      <section className="mt-10 grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <TelegramCard connected={Boolean(company.telegram_chat_id)} />
        <PhoneCard
          verified={Boolean(company.phone_verified)}
          hasPhone={Boolean(company.phone_public)}
          telegramConnected={Boolean(company.telegram_chat_id)}
          gateway={gatewayEnabled()}
        />
      </section>
    </>
  )
}
