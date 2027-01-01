import { IconPhone } from '@/components/ui-icons'
import { TgWelcome } from '@/components/tg-welcome'
import { formatPhone, telHref } from '@/lib/constants'
import { ORDER_STATUSES, STATUS_STYLES, type OrderStatus } from '@/lib/orders'
import { getTgContext } from '@/lib/tg'
import { TgOpenOutside } from '@/components/tg-open-outside'

export const metadata = { title: 'Аналитика' }

type Lead = {
  id: number
  status: OrderStatus
  title: string | null
  created_at: string
  clients: { full_name: string | null; phone: string | null } | null
}

export default async function TgAnalytics({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const context = await getTgContext()
  if (context.state !== 'master') {
    // Вошёл через Google почтой, которой у нас нет, — скажем об этом прямо
    const { error } = await searchParams
    return <TgWelcome state={context.state} error={error} />
  }

  const { supabase, company } = context

  const [orders, leads, clients] = await Promise.all([
    supabase.from('orders').select('id, status').eq('company_id', company.id),
    supabase
      .from('orders')
      .select('id, status, title, created_at, clients (full_name, phone)')
      .eq('company_id', company.id)
      .order('created_at', { ascending: false })
      .limit(10),
    supabase.from('clients').select('id', { count: 'exact', head: true }).eq('company_id', company.id),
  ])

  const all = orders.data ?? []
  const newOrders = all.filter((o) => o.status === 'new').length
  const inWork = all.filter((o) => ['contacted', 'measurement', 'in_progress'].includes(o.status)).length
  const recent = (leads.data ?? []) as unknown as Lead[]

  return (
    <div className="px-4 py-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h1 className="display text-3xl text-text">{company.name}</h1>
        {company.status === 'pending' && <span className="badge badge-process">На проверке</span>}
      </div>

      <dl className="surface mt-4 grid grid-cols-3 overflow-hidden">
        {([['Новые', newOrders], ['В работе', inWork], ['Клиенты', clients.count ?? 0]] as const).map(([label, value], i) => (
          <div key={label} className="flex flex-col-reverse border-r border-line/60 p-4 last:border-0">
            <dt className="text-[0.9375rem] text-text-muted">{label}</dt>
            <dd className={`display num text-4xl ${i === 0 && value > 0 ? 'text-link' : 'text-text'}`}>{value}</dd>
          </div>
        ))}
      </dl>

      <h2 className="display mb-3 mt-7 text-2xl text-text">Кто оставил заявку</h2>

      {recent.length === 0 ? (
        <p className="surface px-5 py-8 text-center text-text-muted">Заявок пока нет. Они появятся здесь, как только покупатель напишет вам со страницы мастерской.</p>
      ) : (
        <ul className="surface rows">
          {recent.map((lead) => (
            <li key={lead.id} className="row">
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold text-text">{lead.clients?.full_name ?? 'Без имени'}</div>
                <div className="truncate text-[0.9375rem] text-text-muted">
                  {[new Date(lead.created_at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', timeZone: 'Asia/Tashkent' }), lead.title].filter(Boolean).join(', ')}
                </div>
                <span className={`badge mt-1.5 ${STATUS_STYLES[lead.status] ?? ''}`}>{ORDER_STATUSES[lead.status]}</span>
              </div>
              {lead.clients?.phone && (
                <a href={telHref(lead.clients.phone)} aria-label={`Позвонить: ${formatPhone(lead.clients.phone)}`} className={`btn btn-icon ${lead.status === 'new' ? 'btn-primary' : 'btn-glass'}`}><IconPhone /></a>
              )}
            </li>
          ))}
        </ul>
      )}

      {/* Большой сайт в окошке Telegram не помещается: отдаём переход браузеру, мини-приложение остаётся на месте */}
      <TgOpenOutside path="/dashboard" className="btn btn-glass btn-lg mt-5 w-full">Открыть весь кабинет</TgOpenOutside>
    </div>
  )
}
