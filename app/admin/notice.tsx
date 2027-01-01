'use client'

import { useSearchParams } from 'next/navigation'

/** Ответ на нажатие: получилось или нет. Одно место на все разделы управления. */
const DONE: Record<string, string> = {
  block: 'Готово, доступ изменён.',
  delete: 'Аккаунт удалён вместе с его мастерской.',
  news: 'Новость опубликована.',
  telegram: 'Отправлено. Сколько дошло, видно у новости.',
  'support-done': 'Разговор закрыт.',
  'news-deleted': 'Новость удалена.',
}

export function AdminNotice() {
  const search = useSearchParams()
  const error = search.get('error')
  const done = DONE[search.get('ok') ?? '']

  if (!error && !done) return null

  return (
    <p role={error ? 'alert' : 'status'} className={`note mb-6 ${error ? 'note-error' : 'note-done'}`}>
      {error ?? done}
    </p>
  )
}
