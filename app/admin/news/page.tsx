import { SubmitButton } from '@/components/submit-button'
import { ConfirmForm } from '@/components/ui/confirm'
import { ScreenTitle } from '@/components/ui/states'
import type { News } from '@/lib/news'
import { requireAdmin } from '@/lib/session'
import { dateTime } from '@/lib/when'
import { deleteNews, publishNews, sendNewsToTelegram } from './actions'

export const metadata = { title: 'Новости' }

/** Новости: администратор пишет, полоса на сайте показывает всем. */
export default async function AdminNewsPage() {
  const { supabase } = await requireAdmin()

  const [{ data, error }, { data: masters }] = await Promise.all([
    supabase.from('news').select('*').order('id', { ascending: false }).limit(50),
    supabase.from('companies_private').select('id').not('telegram_chat_id', 'is', null),
  ])
  const items = (data ?? []) as News[]
  const chats = (masters ?? []).map((c) => c.id as number)

  return (
    <div className="max-w-4xl">
      <ScreenTitle title="Новости" text="Под шапкой сайта появится полоса с заголовком, по нажатию откроется весь текст." />

      {error ? (
        <p role="alert" className="note note-error">Новости ещё не включены в базе. Запустите в Supabase файл 0032_news.sql, и раздел заработает.</p>
      ) : (
        <form action={publishNews} className="surface space-y-5 p-5 sm:p-7">
          <label className="block">
            <span className="label">Заголовок</span>
            <input name="title" required maxLength={120} placeholder="Например: сайт обновился" className="field" />
          </label>
          <label className="block">
            <span className="label">Текст</span>
            <textarea name="body" required maxLength={3000} rows={5} className="field" />
          </label>

          <details>
            <summary className="link inline-flex min-h-11 items-center">Добавить на узбекском</summary>
            <div className="mt-2 space-y-5">
              <label className="block">
                <span className="label">Заголовок на узбекском</span>
                <input name="title_uz" maxLength={120} className="field" />
              </label>
              <label className="block">
                <span className="label">Текст на узбекском</span>
                <textarea name="body_uz" maxLength={3000} rows={5} className="field" />
              </label>
            </div>
          </details>

          <fieldset>
            <legend className="label">Кто увидит</legend>
            <div className="flex flex-wrap gap-2">
              <label><input type="radio" name="audience" value="all" defaultChecked className="sr-only" /><span className="chip">Все</span></label>
              <label><input type="radio" name="audience" value="sellers" className="sr-only" /><span className="chip">Только мастера</span></label>
            </div>
          </fieldset>

          <label className="flex min-h-11 items-center gap-3">
            <input type="checkbox" name="telegram" className="switch" />
            <span>Отправить мастерам и в Telegram <span className="num text-text-muted">(бота подключили: {chats.length})</span></span>
          </label>

          <SubmitButton pendingLabel="Публикуем…" className="btn btn-primary btn-lg max-sm:w-full">Опубликовать</SubmitButton>
        </form>
      )}

      {items.length > 0 && <h2 className="display mb-3 mt-10 text-2xl text-text">Опубликовано</h2>}
      {items.length > 0 && (
        <ul className="surface rows">
          {items.map((item) => {
            const left = chats.filter((id) => id > (item.tg_cursor ?? 0)).length
            return (
              <li key={item.id} className="p-5 sm:px-6">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[0.9375rem] text-text-muted">
                  <time dateTime={item.created_at} className="num">{dateTime(item.created_at)}</time>
                  <span className="badge">{item.audience === 'sellers' ? 'Только мастера' : 'Все'}</span>
                  {!(item.title_uz || item.body_uz) && <span className="badge badge-process">Без узбекского</span>}
                  {item.tg_cursor !== null && <span className="badge badge-done num">В Telegram дошло {item.tg_sent}</span>}
                </div>
                <h3 className="mt-2 text-lg font-semibold text-text">{item.title}</h3>
                <p className="mt-1 max-w-prose whitespace-pre-line text-text-muted [overflow-wrap:anywhere]">{item.body}</p>

                <div className="mt-4 flex flex-wrap gap-2">
                  {left > 0 && (
                    <form action={sendNewsToTelegram}>
                      <input type="hidden" name="id" value={item.id} />
                      <SubmitButton pendingLabel="Отправляем…" className="btn btn-glass btn-sm">
                        {item.tg_cursor === null ? 'Отправить в Telegram' : `Отправить остальным: ${left}`}
                      </SubmitButton>
                    </form>
                  )}
                  <ConfirmForm
                    action={deleteNews}
                    fields={{ id: item.id }}
                    trigger="Удалить"
                    size="sm"
                    title="Удалить новость?"
                    text="На сайте её больше не увидят. Сообщение в Telegram останется."
                    confirm="Удалить"
                  />
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
