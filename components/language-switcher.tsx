'use client'

import { useRouter } from 'next/navigation'
import { useTransition } from 'react'
import { useDict } from '@/components/locale-provider'
import { LOCALE_COOKIE } from '@/lib/i18n'

export function useLanguage() {
  const dict = useDict()
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  function choose(locale: string) {
    document.cookie = `${LOCALE_COOKIE}=${locale};path=/;max-age=31536000;samesite=lax`
    startTransition(() => router.refresh())
  }
  return { code: dict.code, choose, pending }
}

/**
 * Язык. Храним в куке на год: адреса страниц не меняются, ссылками можно
 * делиться. Языка два, поэтому это одна кнопка: на ней написан тот, на
 * который она переключит.
 */
export function LanguageSwitcher() {
  const { code, choose, pending } = useLanguage()
  const uz = code === 'uz'

  return (
    <button
      type="button"
      lang={uz ? 'ru' : 'uz'}
      aria-label={uz ? 'Переключить на русский' : "O'zbek tiliga o'tish"}
      aria-busy={pending || undefined}
      onClick={() => choose(uz ? 'ru' : 'uz')}
      className="btn btn-quiet btn-icon text-[0.9375rem]!"
    >
      {uz ? 'Рус' : "O'z"}
    </button>
  )
}
