'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useTransition } from 'react'

const EVERY = 60_000

/** Сводка обновляется сама раз в минуту, пока вкладка на экране. Вернулись к ней позже — обновится сразу. */
export function LiveRefresh({ at, now }: { at: string; now: number }) {
  const router = useRouter()
  const [pending, start] = useTransition()

  useEffect(() => {
    const loaded = Date.now()
    const check = () => {
      if (!document.hidden && Date.now() - loaded >= EVERY) start(() => router.refresh())
    }
    const timer = setInterval(check, EVERY)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
    // now меняется с каждым ответом сервера: отсчёт минуты начинается заново
  }, [router, now])

  return (
    <button type="button" className="btn btn-glass" aria-busy={pending || undefined} onClick={() => start(() => router.refresh())}>
      <span aria-hidden className="size-2.5 rounded-full bg-status-done" />
      <span className="num">Обновлено в {at}</span>
    </button>
  )
}
