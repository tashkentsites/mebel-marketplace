import Form from 'next/form'
import Link from 'next/link'
import { IconClose, IconSearch } from '@/components/ui-icons'
import { EmptyState, ScreenTitle } from '@/components/ui/states'
import { toWorks, WORK_FIELDS } from '@/lib/admin-works'
import { requireAdmin } from '@/lib/session'
import { WorksGrid } from './works-grid'

export const metadata = { title: 'Работы' }

const PAGE = 48
const FILTERS = [['', 'Все'], ['active', 'В каталоге'], ['pending', 'На проверке'], ['hidden', 'Скрытые'], ['draft', 'Черновики']] as const

/** Все работы площадки: найти любую, скрыть или вернуть в каталог. */
export default async function AdminWorksPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; company?: string; page?: string }>
}) {
  const params = await searchParams
  const { supabase } = await requireAdmin()

  // % и _ в шаблоне ilike значат «что угодно», поэтому убираем
  const q = String(params.q ?? '').replace(/[%_\\]/g, ' ').trim().slice(0, 60)
  const status = FILTERS.some(([v]) => v === params.status) ? String(params.status) : ''
  const company = /^\d{1,15}$/.test(params.company ?? '') ? String(params.company) : ''
  const page = Math.min(1000, Math.max(1, Math.floor(Number(params.page)) || 1))

  let query = supabase.from('products').select(WORK_FIELDS, { count: 'exact' })
  if (q) query = query.ilike('title', `%${q}%`)
  if (status) query = query.eq('status', status)
  if (company) query = query.eq('company_id', Number(company))

  const [{ data, count }, owner] = await Promise.all([
    query.order('created_at', { ascending: false }).order('id', { ascending: false }).range((page - 1) * PAGE, page * PAGE - 1),
    company ? supabase.from('companies').select('name').eq('id', Number(company)).maybeSingle() : null,
  ])
  const works = toWorks(data)
  const total = count ?? works.length

  const link = (next: Partial<Record<'q' | 'status' | 'company' | 'page', string>>) => {
    const all = { q, status, company, ...next }
    const search = new URLSearchParams(Object.entries(all).filter(([, v]) => v) as [string, string][]).toString()
    return `/admin/works${search ? `?${search}` : ''}`
  }

  return (
    <>
      <ScreenTitle title="Работы" text="Всё, что добавили мастера. Скрытую работу покупатели не видят, вернуть её можно в любой момент." />

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <Form action="/admin/works" className="glass flex min-w-0 flex-1 items-center rounded-full! max-sm:basis-full sm:max-w-88">
          <IconSearch className="ml-4 size-5 shrink-0 text-text-muted" />
          <input
            key={q}
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Название работы"
            aria-label="Поиск по работам"
            className="min-h-11 min-w-0 flex-1 rounded-full bg-transparent px-3 outline-none placeholder:text-text-muted"
          />
          {status && <input type="hidden" name="status" value={status} />}
          {company && <input type="hidden" name="company" value={company} />}
        </Form>
        <div className="rail max-sm:-mx-4 max-sm:px-4">
          {FILTERS.map(([value, label]) => (
            <Link key={value} href={link({ status: value })} prefetch={false} className="chip" aria-current={status === value ? 'true' : undefined}>{label}</Link>
          ))}
        </div>
        <span className="num text-text-muted">Найдено: {total.toLocaleString('ru-RU')}</span>
      </div>

      {company && (
        <Link href={link({ company: '' })} prefetch={false} className="chip mb-5">
          Только {owner?.data?.name ?? 'одна мастерская'}<IconClose className="size-4" /><span className="sr-only">Убрать отбор</span>
        </Link>
      )}

      {works.length === 0 ? (
        <EmptyState title="Ничего не нашли" text="Попробуйте другое слово или другой отбор.">
          <Link href="/admin/works" prefetch={false} className="btn btn-glass">Показать все</Link>
        </EmptyState>
      ) : (
        <WorksGrid key={link({ page: String(page) })} works={works} />
      )}

      {total > PAGE && (
        <nav aria-label="Страницы" className="mt-6 flex items-center justify-center gap-3">
          {page > 1 && <Link href={link({ page: String(page - 1) })} prefetch={false} className="btn btn-glass">Новее</Link>}
          <span className="num text-text-muted">{page} из {Math.ceil(total / PAGE)}</span>
          {page * PAGE < total && <Link href={link({ page: String(page + 1) })} prefetch={false} className="btn btn-glass">Старше</Link>}
        </nav>
      )}
    </>
  )
}
