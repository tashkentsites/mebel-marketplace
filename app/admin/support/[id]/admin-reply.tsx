'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useTransition } from 'react'
import { replySupport } from '@/app/admin/actions'

/** Поле ответа. Пока разговор открыт на экране, новые сообщения подтягиваются сами. */
export function AdminReply({ id, count }: { id: number; count: number }) {
  const router = useRouter()
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()
  const bottom = useRef<HTMLFormElement>(null)

  useEffect(() => {
    const check = () => {
      if (!document.hidden) router.refresh()
    }
    const timer = setInterval(check, 10_000)
    return () => clearInterval(timer)
  }, [router])

  // Открыли разговор или пришло новое — показываем конец переписки
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'end' })
  }, [count])

  return (
    <form
      ref={bottom}
      onSubmit={(event) => {
        event.preventDefault()
        if (!text.trim() || pending) return
        setError(null)
        start(async () => {
          try {
            const result = await replySupport(id, text)
            if (result.error) setError(result.error)
            else setText('')
          } catch {
            setError('Нет связи. Ответ не отправился, попробуйте ещё раз.')
          }
        })
      }}
      className="scroll-mb-24 border-t border-line p-4 sm:p-5"
    >
      {error && <p role="alert" className="note note-error mb-3">{error}</p>}
      <textarea
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) event.currentTarget.form?.requestSubmit()
        }}
        rows={3}
        maxLength={4000}
        aria-label="Ваш ответ"
        placeholder="Ваш ответ"
        className="field"
      />
      <div className="mt-3 flex items-center gap-4">
        <button type="submit" disabled={pending || !text.trim()} aria-busy={pending || undefined} className="btn btn-primary max-sm:w-full">Ответить</button>
        <span className="flex items-center gap-1.5 text-[0.9375rem] text-text-muted max-lg:hidden"><kbd className="kbd">Ctrl</kbd><kbd className="kbd">Enter</kbd></span>
      </div>
    </form>
  )
}
