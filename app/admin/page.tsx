import Link from 'next/link'
import { ShareRows } from '@/components/share-rows'
import { SubmitButton } from '@/components/submit-button'
import { ScreenTitle } from '@/components/ui/states'
import { IconCheck, IconChevron, IconNews, IconPhone } from '@/components/ui-icons'
import { buildFeed, firstPhoto, type FeedSource } from '@/lib/admin-feed'
import { markNoBot, needHelp } from '@/lib/admin-signals'
import { formatPhone, formatPrice, telHref } from '@/lib/constants'
import { hasAiKey } from '@/lib/groq'
import { plural } from '@/lib/i18n'
import { requireAdmin } from '@/lib/session'
import { cleanMessages } from '@/lib/support'
import { waiting } from '@/lib/when'
import { confirmPromotion } from './actions'
import type { CompanyStats } from './companies-view'
import { Feed } from './feed'
import { LiveRefresh } from './live-refresh'
import { ViewsChart, type Metric } from './views-chart'

export const metadata = { title: 'Управление площадкой' }

type Overview = {
  companies_total: number
  companies_active: number
  products_total: number
  orders_total: number
  users_total: number
  views_today: number
}
type Ticket = { id: number; user_id: string | null; contact: string | null; status: string; created_at: string; updated_at: string | null; transcript: unknown }
type Person = FeedSource['people'][number]
type Call = { company_id: number; day: string; created_at: string }
type PendingWork = { id: number; created_at: string; product_images: { url: string; sort_order: number | null }[] | null }

const DAY = 864e5
/** База отдаёт за раз не больше тысячи строк: больше — значит, цифра неполная */
const CAP = 1000
const TICKET = 'id, user_id, contact, status, created_at, updated_at, transcript'

export default async function AdminPage() {
  const { supabase } = await requireAdmin()

  const now = new Date().getTime()
  const dayOf = (back: number) => new Date(now - back * DAY).toISOString().slice(0, 10)
  const weekAgo = new Date(now - 7 * DAY).toISOString()

  const [
    overviewResult, companiesResult, promotionsResult, visitsResult, callsResult, pendingWorks,
    openTickets, recentTickets, recentWorks, freshWorks, reviewsResult, peopleResult, silentResult, aiReady,
  ] = await Promise.all([
    supabase.rpc('admin_overview'),
    supabase.rpc('admin_company_stats'),
    supabase.from('promotions').select('*, companies (id, name)').eq('status', 'pending').order('created_at', { ascending: false }).limit(50),
    supabase.from('site_visits').select('day, views').gte('day', dayOf(13)).order('day'),
    supabase.from('contact_views').select('company_id, day, created_at').gte('day', dayOf(13)).order('created_at', { ascending: false }).limit(CAP),
    supabase.from('products').select('id, created_at, product_images (url, sort_order)', { count: 'exact' }).eq('status', 'pending').order('created_at').limit(3),
    supabase.from('support_tickets').select(TICKET, { count: 'exact' }).eq('status', 'open').order('updated_at').limit(1),
    supabase.from('support_tickets').select(TICKET).order('created_at', { ascending: false }).limit(10),
    supabase.from('products').select('id, title, created_at, companies (id, name), product_images (url, sort_order)').order('created_at', { ascending: false }).limit(40),
    supabase.from('products').select('id', { count: 'exact', head: true }).gte('created_at', weekAgo),
    supabase.from('reviews').select('id, rating, text, author_name, created_at, companies (id, name)').order('created_at', { ascending: false }).limit(10),
    supabase.rpc('admin_users').select('user_id, full_name, role, created_at').order('created_at', { ascending: false }).limit(CAP),
    supabase.from('companies_private').select('id').eq('status', 'active').is('telegram_chat_id', null),
    // Само значение ключа не показываем и не логируем, только факт наличия
    hasAiKey(),
  ])

  const overview = (overviewResult.data?.[0] ?? null) as Overview | null
  const companies = markNoBot((companiesResult.data ?? []) as CompanyStats[], silentResult.data)
  const promotions = promotionsResult.data ?? []
  const calls = (callsResult.data ?? []) as Call[]
  const people = (peopleResult.data ?? []) as Person[]
  const tickets = (recentTickets.data ?? []) as Ticket[]
  const waitingWorks = (pendingWorks.data ?? []) as unknown as PendingWork[]
  const waitingTicket = (openTickets.data ?? [])[0] as Ticket | undefined
  const waitingShops = companies.filter((c) => c.status === 'pending').toSorted((a, b) => a.created_at.localeCompare(b.created_at))

  const askers = [...new Set([...tickets, ...(waitingTicket ? [waitingTicket] : [])].flatMap((t) => (t.user_id ? [t.user_id] : [])))]
  const { data: askerRows } = askers.length
    ? await supabase.from('profiles').select('id, full_name').in('id', askers)
    : { data: [] }
  const askerNames = new Map((askerRows ?? []).map((p) => [p.id as string, p.full_name as string | null]))
  const who = (t: Ticket) => (t.user_id && askerNames.get(t.user_id)) || t.contact || 'Гость'
  const lastQuestion = (t: Ticket) => cleanMessages(t.transcript).findLast((m) => m.role === 'user')?.text ?? null

  // Дни без событий в базе не хранятся — дорисуем нулями, иначе график «рвётся»
  const perDay = (rows: { day: string; views: number }[]) => {
    const byDay = new Map<string, number>()
    for (const r of rows) byDay.set(r.day, (byDay.get(r.day) ?? 0) + r.views)
    return Array.from({ length: 14 }, (_, i) => ({ day: dayOf(13 - i), views: byDay.get(dayOf(13 - i)) ?? 0 }))
  }
  const visitDays = perDay((visitsResult.data ?? []) as { day: string; views: number }[])
  const callDays = perDay(calls.map((c) => ({ day: c.day, views: 1 })))
  const callsFull = calls.length < CAP
  const halves = (days: { views: number }[]) => {
    const add = (list: { views: number }[]) => list.reduce((sum, d) => sum + d.views, 0)
    return { now: add(days.slice(7)), before: add(days.slice(0, 7)) }
  }
  const visits = halves(visitDays)
  const callWeeks = halves(callDays)
  const joined = (from: number, to: number) =>
    people.filter((p) => { const age = now - new Date(p.created_at).getTime(); return age >= from * DAY && age < to * DAY }).length

  const figures: { label: string; value: string; before?: [number, number]; note: string; href?: string }[] = [
    { label: 'Просмотров за неделю', value: visits.now.toLocaleString('ru-RU'), before: [visits.now, visits.before], note: `сегодня ${(overview?.views_today ?? 0).toLocaleString('ru-RU')}` },
    { label: 'Открыли номер мастера', value: callsFull ? callWeeks.now.toLocaleString('ru-RU') : `${CAP}+`, before: callsFull ? [callWeeks.now, callWeeks.before] : undefined, note: callsFull ? 'за неделю' : 'за две недели' },
    { label: 'Новых людей за неделю', value: joined(0, 7).toLocaleString('ru-RU'), before: [joined(0, 7), joined(7, 14)], note: `всего ${(overview?.users_total ?? 0).toLocaleString('ru-RU')}`, href: '/admin/users' },
    { label: 'Новых работ за неделю', value: (freshWorks.count ?? 0).toLocaleString('ru-RU'), note: `всего ${(overview?.products_total ?? 0).toLocaleString('ru-RU')}`, href: '/admin/works' },
  ]

  const metrics: Metric[] = [
    { id: 'views', tab: 'Просмотры', title: 'Открывали страницы мастеров и работ', empty: 'Пока никто не заходил. Столбики появятся с первым посетителем.', days: visitDays },
    ...(callsFull ? [{ id: 'calls', tab: 'Звонки', title: 'Открывали номер мастера', empty: 'За две недели номер никто не открывал.', days: callDays }] : []),
  ]

  // Воронка по всей площадке — складываем счётчики мастерских
  const sum = (pick: (c: CompanyStats) => number) => companies.reduce((t, c) => t + pick(c), 0)
  const newOrders = sum((c) => c.new_orders)
  const doneOrders = sum((c) => c.done_orders)
  const totalOrders = overview?.orders_total ?? sum((c) => c.orders_count)
  const stages = [
    { label: 'Ждут звонка мастера', value: newOrders },
    { label: 'В работе и отказы', value: Math.max(0, totalOrders - newOrders - doneOrders) },
    { label: 'Завершены', value: doneOrders },
  ]

  const names = new Map(companies.map((c) => [c.company_id, c.name]))
  const wanted = new Map<number, number>()
  for (const c of calls) if (c.day >= dayOf(6)) wanted.set(c.company_id, (wanted.get(c.company_id) ?? 0) + 1)
  const top = [...wanted].filter(([id]) => names.has(id)).toSorted((a, b) => b[1] - a[1]).slice(0, 5)

  const help = needHelp(companies)
  const feed = buildFeed({
    shops: companies.map((c) => ({ id: c.company_id, name: c.name, created_at: c.created_at })),
    works: (recentWorks.data ?? []) as unknown as FeedSource['works'],
    calls,
    reviews: (reviewsResult.data ?? []) as unknown as FeedSource['reviews'],
    tickets: tickets.map((t) => ({ id: t.id, created_at: t.created_at, who: who(t), text: lastQuestion(t) })),
    people,
    names,
  })

  const oldest = (iso: string) => {
    const text = waiting(iso, now)
    return text === 'только что' ? 'пришло только что' : `ждёт ${text}`
  }
  const worksCount = pendingWorks.count ?? 0
  const ticketsCount = openTickets.count ?? 0
  const queue = [
    ticketsCount > 0 && waitingTicket && {
      count: ticketsCount, href: ticketsCount === 1 ? `/admin/support/${waitingTicket.id}` : '/admin/support',
      label: plural(ticketsCount, ['человек ждёт ответа', 'человека ждут ответа', 'человек ждут ответа']),
      since: waitingTicket.updated_at ?? waitingTicket.created_at,
      note: [who(waitingTicket), lastQuestion(waitingTicket)].filter(Boolean).join(': '), photos: [] as string[],
    },
    waitingShops.length > 0 && {
      count: waitingShops.length, href: '/admin/approvals?tab=companies',
      label: plural(waitingShops.length, ['мастерская на проверке', 'мастерские на проверке', 'мастерских на проверке']),
      since: waitingShops[0].created_at, note: waitingShops.slice(0, 3).map((c) => c.name).join(', '), photos: [] as string[],
    },
    worksCount > 0 && waitingWorks[0] && {
      count: worksCount, href: '/admin/approvals?tab=works',
      label: plural(worksCount, ['работа на проверке', 'работы на проверке', 'работ на проверке']),
      since: waitingWorks[0].created_at, note: '', photos: waitingWorks.flatMap((w) => firstPhoto(w.product_images) ?? []),
    },
  ].filter((x) => x !== false && x !== undefined)

  return (
    <>
      <ScreenTitle title="Сводка">
        <LiveRefresh now={now} at={new Date(now).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tashkent' })} />
        <Link href="/admin/news" prefetch={false} className="btn btn-glass"><IconNews />Написать новость</Link>
      </ScreenTitle>

      {overviewResult.error && <p role="alert" className="note note-error mb-6">База не отдала цифры, часть сводки пустая. Обновите страницу через минуту.</p>}
      {!aiReady && (
        <p className="note note-error mb-6">Помощник с текстами для мастеров выключен. Добавьте ключ Groq в настройках воркера как Secret с именем GROQ_API_KEY.</p>
      )}

      <section className="mb-6">
        <h2 className="display mb-3 text-2xl text-text">Ждут вас</h2>
        {queue.length === 0 && promotions.length === 0 ? (
          <p className="note note-done flex items-center gap-2"><IconCheck className="size-5 shrink-0" />Всё разобрано, никто не ждёт вашего решения.</p>
        ) : (
          <ul className="surface rows overflow-hidden">
            {queue.map((t) => (
              <li key={t.href}>
                <Link href={t.href} prefetch={false} className="row row-hover">
                  <span className="display num min-w-10 text-4xl text-link">{t.count}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-text">{t.label}</span>
                    <span className="block truncate text-text-muted first-letter:uppercase">{[t.count > 1 ? `дольше всех ${oldest(t.since)}` : oldest(t.since), t.note].filter(Boolean).join('. ')}</span>
                  </span>
                  {t.photos.length > 0 && (
                    <span aria-hidden className="flex gap-1.5 max-sm:hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {t.photos.map((url, i) => <img key={i} src={url} alt="" className="size-12 rounded-xl object-cover" />)}
                    </span>
                  )}
                  <IconChevron className="size-5 shrink-0 text-text-muted" />
                </Link>
              </li>
            ))}
            {promotions.map((promo) => (
              <li key={`promo-${promo.id}`} className="row flex-wrap">
                <div className="min-w-0 flex-1 basis-56">
                  <div className="font-semibold text-text">Продвижение ждёт оплаты: {(promo.companies as { name?: string } | null)?.name ?? 'мастерская'}</div>
                  <div className="num text-text-muted">
                    {promo.hours} ч за {formatPrice(promo.amount)}, заказ от {new Date(promo.created_at).toLocaleDateString('ru-RU', { timeZone: 'Asia/Tashkent' })}
                  </div>
                </div>
                <form action={confirmPromotion} className="max-sm:w-full">
                  <input type="hidden" name="id" value={promo.id} />
                  <SubmitButton className="btn btn-primary max-sm:w-full">Оплата пришла, запустить</SubmitButton>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <dl className="surface mb-8 grid grid-cols-2 overflow-hidden xl:grid-cols-4">
        {figures.map((f) => (
          <div key={f.label} className={`relative flex flex-col-reverse justify-end border-b border-r border-line/60 p-4 sm:p-5 ${f.href ? 'row-hover' : ''}`}>
            <dt className="mt-1 text-[0.9375rem] text-text-muted">
              {f.href ? <Link href={f.href} prefetch={false} className="after:absolute after:inset-0">{f.label}</Link> : f.label}
              <span className="num block">{f.note}</span>
            </dt>
            <dd className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="display num text-4xl text-text">{f.value}</span>
              {f.before && <Change now={f.before[0]} before={f.before[1]} />}
            </dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-1 items-start gap-x-6 gap-y-8 xl:grid-cols-[1.5fr_1fr]">
        <div className="grid min-w-0 gap-8">
          <section>
            <h2 className="display mb-3 flex items-center gap-2.5 text-2xl text-text">
              Мастерским нужна помощь {help.length > 0 && <span className="count">{help.length}</span>}
            </h2>
            {help.length === 0 ? (
              <p className="note note-done">У всех мастерских есть работы и телефон, заявки без ответа не висят.</p>
            ) : (
              <ul className="surface rows overflow-hidden">
                {help.slice(0, 5).map(({ company: c, problems }) => (
                  <li key={c.company_id} className="row row-hover relative">
                    <span className="min-w-0 flex-1">
                      <Link href={`/admin/company/${c.company_id}`} prefetch={false} className="block truncate font-semibold text-text after:absolute after:inset-0">{c.name}</Link>
                      <span className="block text-status-process first-letter:uppercase">{problems.join(', ')}</span>
                    </span>
                    {c.phone_public && (
                      <a href={telHref(c.phone_public)} aria-label={`Позвонить: ${c.name}, ${formatPhone(c.phone_public)}`} className="btn btn-glass btn-icon z-10"><IconPhone /></a>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {help.length > 5 && <Link href="/admin/companies?status=help" prefetch={false} className="link mt-2 inline-flex min-h-11 items-center">Показать все: {help.length}</Link>}
          </section>

          <ViewsChart metrics={metrics} />

          <div className="grid items-start gap-4 md:grid-cols-2">
            <section className="surface p-5">
              <h2 className="flex items-baseline justify-between gap-3 font-semibold text-text">
                Заявки мастерам <span className="num">{totalOrders.toLocaleString('ru-RU')}</span>
              </h2>
              <ShareRows rows={stages} total={totalOrders} />
            </section>
            <section className="surface p-5">
              <h2 className="font-semibold text-text">Кому хотят позвонить за неделю</h2>
              {top.length === 0 ? (
                <p className="mt-4 text-text-muted">За неделю номер никто не открывал.</p>
              ) : (
                <ol className="mt-2">
                  {top.map(([id, count]) => (
                    <li key={id} className="flex items-center justify-between gap-4">
                      <Link href={`/admin/company/${id}`} prefetch={false} className="link flex min-h-11 min-w-0 items-center"><span className="truncate">{names.get(id)}</span></Link>
                      <span className="num font-semibold text-text">{count}</span>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>
        </div>

        <Feed events={feed} now={now} />
      </div>
    </>
  )
}

/** Насколько больше или меньше, чем неделей раньше. Знак и слово, а не только цвет. */
function Change({ now, before }: { now: number; before: number }) {
  const diff = now - before
  return (
    <span className={`badge num ${diff > 0 ? 'badge-done' : diff < 0 ? 'badge-process' : ''}`}>
      {diff === 0 ? 'как раньше' : `${diff > 0 ? '+' : '−'}${Math.abs(diff).toLocaleString('ru-RU')}`}
      <span className="sr-only"> к прошлой неделе</span>
    </span>
  )
}
