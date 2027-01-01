'use client'

import { useCallback, useEffect, useRef, useState, useTransition } from 'react'
import { IconArrowUp } from '@/components/ui-icons'
import { SUPPORT_STORE, type SupportMessage, type SupportStatus, type SupportView } from '@/lib/support'
import { callAdmin, sendSupport } from './actions'

const GREETING: SupportMessage = {
  role: 'assistant',
  text: 'Здравствуйте. Спросите про регистрацию, мастерскую, работы, заявки или Telegram, отвечу сразу. Если не справлюсь, ниже можно позвать администратора.',
}

/** Что спрашивают чаще всего — одно нажатие вместо набора текста */
const QUICK = [
  'Почему моя работа «на проверке»?',
  'Как подключить Telegram?',
  'Как подтвердить номер?',
  'Не могу войти в аккаунт',
]

/** Как часто смотреть, не ответил ли администратор, пока чат открыт */
const POLL = 8000

function readKey(): string | null {
  try {
    return JSON.parse(localStorage.getItem(SUPPORT_STORE) ?? 'null')?.key ?? null
  } catch {
    return null
  }
}

function remember(view: SupportView) {
  try {
    const waiting = view.status === 'open' || view.status === 'answered'
    localStorage.setItem(SUPPORT_STORE, JSON.stringify({ key: view.key, waiting }))
  } catch {
    // Хранилище закрыто настройками — разговор проживёт до закрытия страницы
  }
}

/**
 * Чат с поддержкой. Первым отвечает помощник — он знает, как устроен сайт,
 * и закрывает типовые вопросы за секунду. Не помог — человек зовёт
 * администратора и продолжает в этом же окне: ответ придёт сюда.
 */
export function SupportChat({ signedInContact }: { signedInContact: string | null }) {
  const [messages, setMessages] = useState<SupportMessage[]>([])
  const [status, setStatus] = useState<SupportStatus>('ai')
  const [draft, setDraft] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const [askingContact, setAskingContact] = useState(false)
  const [contact, setContact] = useState(signedInContact ?? '')
  const [sending, startSending] = useTransition()

  const key = useRef<string | null>(null)
  // Пока сообщение в пути, ответ проверки уже устарел: он стёр бы его с экрана
  const turn = useRef(0)

  const apply = useCallback((view: SupportView) => {
    key.current = view.key
    remember(view)
    setMessages((old) => (old.length === view.messages.length ? old : view.messages))
    setStatus(view.status)
  }, [])

  const refresh = useCallback(async () => {
    const at = turn.current
    try {
      const response = await fetch('/api/support', {
        method: 'POST',
        body: JSON.stringify({ key: key.current, seen: true }),
      })
      const { view } = (await response.json()) as { view: SupportView | null }
      if (view && at === turn.current) apply(view)
    } catch {
      // Связь пропала — попробуем в следующий раз
    }
  }, [apply])

  // Вернулся на страницу — разговор на месте
  useEffect(() => {
    key.current = readKey()
    if (key.current || signedInContact) void refresh()
  }, [refresh, signedInContact])

  const withAdmin = status === 'open' || status === 'answered'
  useEffect(() => {
    if (!withAdmin) return
    const check = () => {
      if (!document.hidden) void refresh()
    }
    const timer = setInterval(check, POLL)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [withAdmin, refresh])

  // Листаем только само окно переписки, страница остаётся на месте
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' })
  }, [messages, pending, status])

  function send(text: string) {
    const clean = text.trim()
    if (!clean || pending) return
    setError(null)
    setDraft('')
    turn.current += 1

    const before = messages
    const next = [...before, { role: 'user' as const, text: clean }]
    setMessages(next)

    startTransition(async () => {
      try {
        const result = await sendSupport(key.current, clean, window.location.pathname, before)
        turn.current += 1
        if (result.error) setError(result.error)
        if (result.view) apply(result.view)
        else if (result.text) setMessages([...next, { role: 'assistant', text: result.text }])
        else setDraft(clean)
        if (!result.view && !result.text) setMessages(before)
      } catch {
        turn.current += 1
        setMessages(before)
        setDraft(clean)
        setError('Нет связи. Сообщение не отправилось, попробуйте ещё раз.')
      }
    })
  }

  function submitTicket() {
    setError(null)
    startSending(async () => {
      try {
        const result = await callAdmin(key.current, contact, window.location.pathname, messages)
        turn.current += 1
        if (result.error) {
          setError(result.error)
          return
        }
        if (result.view) apply(result.view)
        else setStatus('open')
        setAskingContact(false)
      } catch {
        setError('Нет связи. Попробуйте ещё раз.')
      }
    })
  }

  const asked = messages.some((m) => m.role === 'user')

  return (
    <div className="surface overflow-hidden">
      {/* Переписка */}
      <div ref={list} aria-live="polite" className="max-h-[60vh] space-y-3 overflow-y-auto p-4 sm:p-5">
        {[GREETING, ...messages].map((m, i) => (
          <div key={i} className={`bubble ${m.role === 'user' ? 'bubble-me' : m.role === 'admin' ? 'bubble-accent' : ''}`}>
            {m.role === 'admin' && <b className="block">Администратор</b>}
            {m.text}
          </div>
        ))}

        {pending && !withAdmin && (
          <div role="status" aria-label="Помощник печатает" className="bubble flex gap-1.5 py-4!">
            <i className="typing" /><i className="typing" /><i className="typing" />
          </div>
        )}

        {status === 'open' && (
          <div className="note note-done">
            <b>Администратор получил ваше сообщение.</b> Он ответит здесь, обычно в течение дня.
            Страницу можно закрыть: переписка сохранится, а об ответе скажем наверху сайта.
          </div>
        )}
        {status === 'done' && asked && (
          <p className="text-center text-text-muted">
            Разговор закрыт. Если остался вопрос, напишите ещё раз.
          </p>
        )}
      </div>

      {/* Быстрые вопросы — пока разговор не начался */}
      {messages.length === 0 && (
        <div className="flex flex-wrap gap-2 px-4 pb-3 sm:px-5">
          {QUICK.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => send(q)}
              className="chip"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {error && <p role="alert" className="note note-error mx-4 mb-3 sm:mx-5">{error}</p>}

      {/* Позвать человека */}
      {asked && status === 'ai' && !pending && (
        <div className="border-t border-line px-4 py-3 sm:px-5">
          {askingContact ? (
            <div className="space-y-3">
              <p className="text-text-muted">
                Администратор ответит здесь, в чате. Оставьте почту или телефон на случай, если вы не вернётесь.
              </p>
              <div className="flex flex-wrap gap-2">
                <input
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  aria-label="Почта или телефон"
                  placeholder="+998 90 123-45-67 или почта"
                  className="field field-round min-w-0 flex-1"
                />
                <button
                  type="button"
                  disabled={sending || !contact.trim()}
                  onClick={submitTicket}
                  aria-busy={sending || undefined}
                  className="btn btn-primary"
                >
                  Позвать
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setAskingContact(true)}
              className="btn btn-glass w-full"
            >
              Позвать администратора
            </button>
          )}
        </div>
      )}

      {/* Ввод */}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          send(draft)
        }}
        className="flex gap-2 border-t border-line p-3 sm:p-4"
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          aria-label="Сообщение"
          placeholder={withAdmin ? 'Ваше сообщение' : 'Напишите вопрос'}
          maxLength={1200}
          className="field field-round min-w-0 flex-1"
        />
        <button
          type="submit"
          disabled={pending || !draft.trim()}
          className="btn btn-primary shrink-0 [--btn-h:3rem]! max-sm:w-12 max-sm:px-0!"
          aria-label="Отправить"
        >
          <IconArrowUp className="plain size-5" />
          <span className="max-sm:hidden">Отправить</span>
        </button>
      </form>
    </div>
  )
}
