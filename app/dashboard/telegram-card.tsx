'use client'

import { useState, useTransition } from 'react'
import { connectTelegram, disconnectTelegram, openBotLink } from '@/app/dashboard/telegram-actions'

function TelegramMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
      <path d="M21.94 4.6 18.9 19.02c-.23 1.01-.83 1.26-1.68.79l-4.64-3.42-2.24 2.16c-.25.25-.46.46-.94.46l.33-4.73 8.6-7.77c.37-.33-.08-.52-.58-.19l-10.63 6.7-4.58-1.43c-1-.31-1.01-1 .21-1.48l17.9-6.9c.83-.3 1.56.2 1.29 1.39Z" />
    </svg>
  )
}

/**
 * Подключение заявок в Telegram. Ссылка на бота одноразовая и живёт
 * 15 минут, поэтому выдаём её по нажатию, а не держим на странице.
 */
export function TelegramCard({ connected }: { connected: boolean }) {
  const [link, setLink] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  if (connected) {
    return (
      <div className="surface p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#2aabee]/15 text-[#2590cf]">
              <TelegramMark />
            </span>
            <div>
              <div className="font-semibold text-text">Заявки приходят в Telegram</div>
              <div className="text-[0.9375rem] text-text-muted">Новая заявка сразу приходит сообщением в чат</div>
            </div>
          </div>
          <button
            type="button"
            disabled={pending}
            onClick={() => startTransition(async () => { await disconnectTelegram() })}
            className="btn btn-danger btn-sm"
          >
            Отключить
          </button>
        </div>

        {/*
          Короткий кабинет прямо в Telegram: заявки и цифры под рукой,
          когда мастер в цеху и открывать сайт неудобно. Вход там нужен
          один раз — дальше окно Telegram помнит его само.
        */}
        {link ? (
          <a
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary w-full mt-4"
          >
            Открыть в Telegram
          </a>
        ) : (
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const result = await openBotLink()
                if (result.link) setLink(result.link)
                else setError(result.error ?? 'Не получилось')
              })
            }
            className="btn btn-glass w-full mt-4"
          >
            Открыть кабинет в Telegram
          </button>
        )}

        {error && <p role="alert" className="note note-error mt-3">{error}</p>}
      </div>
    )
  }

  return (
    <div className="surface p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#2aabee]/15 text-[#2590cf]">
          <TelegramMark />
        </span>
        <div>
          <div className="font-semibold text-text">Заявки в Telegram</div>
          <div className="text-[0.9375rem] text-text-muted">
            Чтобы не пропустить клиента, пока вы не в приложении
          </div>
        </div>
      </div>

      {link ? (
        <>
          <a
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary w-full mt-4"
          >
            Открыть бота и нажать «Start»
          </a>
          <p className="mt-2 text-sm text-text-muted">
            Ссылка действует 15 минут. После «Start» бот ответит, что всё готово.
          </p>
        </>
      ) : (
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              setError(null)
              const result = await connectTelegram()
              if (result.link) setLink(result.link)
              else setError(result.error ?? 'Не получилось')
            })
          }
          className="btn btn-primary w-full mt-4"
        >
          {pending ? 'Готовим ссылку…' : 'Подключить Telegram'}
        </button>
      )}

      {error && <p role="alert" className="note note-error mt-3">{error}</p>}
    </div>
  )
}
