import { getDictionary } from '@/lib/locale'
import { newsIn, type News } from '@/lib/news'
import { createClient } from '@/lib/supabase/server'

export async function generateMetadata() {
  const dict = await getDictionary()
  return { title: dict.news.title, description: dict.news.lead }
}

/** Новости площадки. Открыты всем; что предназначено мастерам, гостю не отдаст база. */
export default async function NewsPage() {
  const dict = await getDictionary()
  const supabase = await createClient()
  const { data } = await supabase
    .from('news')
    .select('id, title, body, title_uz, body_uz, audience, created_at')
    .order('id', { ascending: false })
    .limit(50)
  const items = (data ?? []) as News[]

  return (
    <div className="page max-w-3xl! py-8 sm:py-14">
      <h1 className="display text-5xl text-text sm:text-6xl">{dict.news.title}</h1>
      <p className="mt-4 text-lg text-text-muted">{dict.news.lead}</p>

      {items.length === 0 ? (
        <p className="surface mt-8 px-6 py-10 text-text-muted">{dict.news.empty}</p>
      ) : (
        <div className="surface rows mt-8">
          {items.map((item) => {
            const { title, body } = newsIn(dict.code === 'uz' ? 'uz' : 'ru', item)
            return (
              <article key={item.id} id={`n${item.id}`} className="p-6 sm:p-8">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-text-muted">
                  <time dateTime={item.created_at}>
                    {new Date(item.created_at).toLocaleDateString('ru-RU', { timeZone: 'Asia/Tashkent' })}
                  </time>
                  {item.audience === 'sellers' && <span className="badge badge-accent">{dict.news.forMasters}</span>}
                </div>
                <h2 className="display mt-2 text-3xl text-text">{title}</h2>
                {/* Текст как набрал администратор: абзацы сохраняем, разметку не исполняем */}
                <p className="mt-3 whitespace-pre-line text-text [overflow-wrap:anywhere]">{body}</p>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
