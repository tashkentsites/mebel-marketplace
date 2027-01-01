'use client'

import { useState } from 'react'
import { useDict } from '@/components/locale-provider'
import { IconShare } from '@/components/ui-icons'

/**
 * Кнопка «Поделиться». Мастер сам рассылает свою страницу клиентам —
 * на телефоне открывается системное меню, на компьютере копируется ссылка.
 */
export function ShareButton({ title }: { title: string }) {
  const dict = useDict()
  const [copied, setCopied] = useState(false)

  async function share() {
    const url = window.location.href

    if (navigator.share) {
      try {
        await navigator.share({ title, url })
        return
      } catch {
        // Человек передумал делиться — это не ошибка, просто выходим
        return
      }
    }

    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <button
      type="button"
      onClick={share}
      className="btn btn-quiet btn-lg"
    >
      <IconShare />
      {copied ? dict.common.shareCopied : dict.common.share}
    </button>
  )
}
