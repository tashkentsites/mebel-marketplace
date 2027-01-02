import type { CompanyStats } from '@/app/admin/companies-view'
import { plural } from '@/lib/i18n'

/**
 * Что мешает мастерской получать заказы. Пусто, если всё хорошо.
 * Смотрим только на открытые: остальные и так в очереди или скрыты.
 */
export function companyProblems(c: CompanyStats): string[] {
  if (c.status !== 'active') return []
  const list: string[] = []
  if (c.new_orders > 0) list.push(`${c.new_orders} ${plural(c.new_orders, ['новая заявка', 'новые заявки', 'новых заявок'])} без ответа`)
  if (!c.phone_public) list.push('нет телефона')
  if (c.products_count === 0) list.push('нет ни одной работы')
  if (c.no_bot) list.push('заявки не приходят в Telegram')
  return list
}

/** Отметить тех, у кого не подключён бот */
export const markNoBot = (companies: CompanyStats[], rows: { id: number }[] | null) => {
  const silent = new Set((rows ?? []).map((r) => r.id))
  return companies.map((c) => ({ ...c, no_bot: silent.has(c.company_id) }))
}

/** Сначала те, у кого ждут покупатели, потом те, у кого больше пробелов */
export const needHelp = (companies: CompanyStats[]) =>
  companies
    .map((company) => ({ company, problems: companyProblems(company) }))
    .filter((x) => x.problems.length > 0)
    .toSorted((a, b) => b.company.new_orders - a.company.new_orders || b.problems.length - a.problems.length)
