import { Stars } from '@/components/stars'
import { TgWelcome } from '@/components/tg-welcome'
import { getTgContext } from '@/lib/tg'

export const metadata = { title: 'Просмотры' }

type Review = {
  id: number
  rating: number
  text: string | null
  author_name: string | null
  created_at: string
}

export default async function TgViews() {
  const context = await getTgContext()
  if (context.state !== 'master') return <TgWelcome state={context.state} />

  const { supabase, company } = context

  const now = new Date().getTime()
  const weekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  const monthAgo = new Date(now - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)

  const [week, month, reviews] = await Promise.all([
    supabase
      .from('contact_views')
      .select('visitor', { count: 'exact', head: true })
      .eq('company_id', company.id)
      .gte('day', weekAgo),
    supabase
      .from('contact_views')
      .select('visitor', { count: 'exact', head: true })
      .eq('company_id', company.id)
      .gte('day', monthAgo),
    supabase
      .from('reviews')
      .select('id, rating, text, author_name, created_at')
      .eq('company_id', company.id)
      .eq('status', 'visible')
      .order('created_at', { ascending: false })
      .limit(10),
  ])

  const list = (reviews.data ?? []) as Review[]

  return (
    <div className="px-4 py-5">
      <h1 className="display text-3xl text-text">{company.name}</h1>

      <dl className="surface mt-4 grid grid-cols-2 overflow-hidden">
        <div className="col-span-2 flex flex-col-reverse border-b border-line/60 p-5">
          <dt className="text-text-muted">посетителей вашей страницы</dt>
          <dd className="display num text-5xl text-text">{(company.views_count ?? 0).toLocaleString('ru-RU')}</dd>
        </div>
        <div className="flex flex-col-reverse border-r border-line/60 p-5">
          <dt className="text-[0.9375rem] text-text-muted">хотели позвонить за неделю</dt>
          <dd className="display num text-3xl text-text">{week.count ?? 0}</dd>
        </div>
        <div className="flex flex-col-reverse p-5">
          <dt className="text-[0.9375rem] text-text-muted">хотели позвонить за месяц</dt>
          <dd className="display num text-3xl text-text">{month.count ?? 0}</dd>
        </div>
      </dl>

      <section className="surface mt-4 p-5">
        <h2 className="mb-2 text-text-muted">Оценка мастерской</h2>
        <Stars value={Number(company.rating_avg)} count={company.rating_count} size="large" />
        {company.rating_count === 0 && <p className="mt-3 text-text-muted">Попросите довольного клиента поставить оценку: со звёздами звонят увереннее.</p>}
      </section>

      {list.length > 0 && (
        <>
          <h2 className="display mb-3 mt-7 text-2xl text-text">Что пишут</h2>
          <ul className="surface rows">
            {list.map((review) => (
              <li key={review.id} className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-text">{review.author_name ?? 'Покупатель'}</span>
                  <span className="num text-[0.9375rem] text-text-muted">{new Date(review.created_at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', timeZone: 'Asia/Tashkent' })}</span>
                </div>
                <Stars value={review.rating} count={1} className="mt-1.5 [&>span:last-child]:hidden" />
                {review.text && <p className="mt-2 text-text-muted">{review.text}</p>}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
