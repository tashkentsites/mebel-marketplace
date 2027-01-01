'use client'

import { useEffect } from 'react'
import Link from 'next/link'

export type ErrorProps = { error: Error & { digest?: string }; retry: () => void }

/**
 * Экран сбоя: что случилось, как повторить и куда уйти.
 * Сбой чаще всего разовый, поэтому повтор стоит первым.
 */
export function ErrorScreen({ error, retry, home = '/', homeLabel = 'На главную' }: ErrorProps & { home?: string; homeLabel?: string }) {
  useEffect(() => {
    // В журнал Cloudflare: потом видно, что именно падало
    console.error('Ошибка страницы:', error)
  }, [error])

  return (
    <div className="page flex flex-col items-center py-20 text-center">
      <h1 className="display text-5xl text-text">Страница не открылась</h1>
      <p className="mt-3 max-w-md text-lg text-text-muted">Сбой у нас, не у вас. Обычно помогает попробовать ещё раз.</p>
      <div className="mt-7 flex flex-wrap justify-center gap-2">
        <button type="button" onClick={retry} className="btn btn-primary btn-lg">Попробовать снова</button>
        <Link href={home} prefetch={false} className="btn btn-glass btn-lg">{homeLabel}</Link>
      </div>
      {error.digest && <p className="num mt-6 text-[0.9375rem] text-text-muted">Код сбоя для поддержки: {error.digest}</p>}
    </div>
  )
}
