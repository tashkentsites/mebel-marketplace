'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useSyncExternalStore } from 'react'
import { IconClose } from '@/components/ui-icons'
import { isWorkspace } from '@/lib/workspace'
import { useDict } from '@/components/locale-provider'

const SEEN_KEY = 'mebel-news-seen'
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

function seenId(): number {
  try {
    return Number(localStorage.getItem(SEEN_KEY) ?? 0)
  } catch {
    return 0
  }
}

function markSeen(id: number) {
  try {
    if (seenId() < id) localStorage.setItem(SEEN_KEY, String(id))
  } catch {
    // Хранилище закрыто настройками — полоса покажется ещё раз
  }
  listeners.forEach((listener) => listener())
}

/**
 * Полоса «есть новость» под шапкой. Висит, пока человек не открыл новость
 * или не закрыл полосу. Прочитанное помним на самом телефоне: так это
 * работает и у гостя без аккаунта.
 */
export function NewsBar({ id, title }: { id: number; title: string }) {
  const dict = useDict()
  const pathname = usePathname()
  // На сервере считаем прочитанной: полоса не мигнёт у того, кто её уже закрыл
  const seen = useSyncExternalStore(subscribe, seenId, () => id)
  const onNews = pathname.startsWith('/news')

  useEffect(() => {
    if (onNews) markSeen(id)
  }, [onNews, id])

  if (onNews || seen >= id || pathname.startsWith('/admin')) return null

  return (
    <div className={isWorkspace(pathname) ? 'news-strip mx-auto w-full max-w-[100rem] px-4 pt-3 sm:px-6 lg:pl-4' : 'page pt-3'}>
      <div className="glass flex items-center gap-3 rounded-full! pl-5 pr-1">
        <Link href="/news" prefetch={false} className="press flex min-h-12 min-w-0 flex-1 items-center gap-3">
          <span className="truncate font-semibold text-text">{title}</span>
          <span className="link shrink-0">{dict.news.read}</span>
        </Link>
        <button type="button" onClick={() => markSeen(id)} aria-label={dict.news.close} className="btn btn-quiet btn-icon">
          <IconClose />
        </button>
      </div>
    </div>
  )
}
