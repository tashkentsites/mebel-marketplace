'use client'

import { useState, useTransition } from 'react'
import { connectTelegram, phoneVerifyLink } from '@/app/dashboard/telegram-actions'
import { confirmPhoneCode, sendPhoneCode } from '@/app/dashboard/phone-actions'

function ShieldMark({ done }: { done: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" strokeWidth={1.9}
         stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 3.2 5 6v5.4c0 4.2 2.9 7.6 7 9.4 4.1-1.8 7-5.2 7-9.4V6l-7-2.8Z" />
      {done && <path d="m9 12 2 2 4-4" />}
    </svg>
  )
}

/**
 * Подтверждение номера мастера.
 *
 * Номер проверяет Telegram, а не мы: мастер нажимает встроенную кнопку
 * «Поделиться номером», и Telegram присылает тот, на который
 * зарегистрирован аккаунт. Поэтому вписать чужой невозможно.
 *
 * Заранее объясняем, что сейчас произойдёт, и чего бот никогда не спросит:
 * человек идёт в незнакомого бота отдавать телефон — он вправе
 * насторожиться, и лучше ответить на это до того, как он нажмёт.
 */
export function PhoneCard({
  verified,
  hasPhone,
  telegramConnected,
  gateway = false,
}: {
  verified: boolean
  hasPhone: boolean
  telegramConnected: boolean
  /** Включена отправка кода от Telegram («Verification Codes») */
  gateway?: boolean
}) {
  const [link, setLink] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const [viaBot, setViaBot] = useState(!gateway)
  const [requestId, setRequestId] = useState<string | null>(null)
  const [tail, setTail] = useState('')
  const [code, setCode] = useState('')
  const [done, setDone] = useState(false)

  if (verified || done) {
    return (
      <div className="surface flex items-center gap-3 p-5">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-status-done/15 text-status-done">
          <ShieldMark done />
        </span>
        <div>
          <div className="font-semibold text-text">Номер подтверждён</div>
          <div className="text-[0.9375rem] text-text-muted">
            В каталоге у вас отметка «номер проверен», клиенты доверяют таким больше
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="surface p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-sand text-link">
          <ShieldMark done={false} />
        </span>
        <div>
          <div className="font-semibold text-text">Подтвердите номер</div>
          <div className="text-[0.9375rem] text-text-muted">
            Отметка «номер проверен» в каталоге. Это необязательно, но клиенты чаще звонят тем, у кого она есть
          </div>
        </div>
      </div>

      {!hasPhone ? (
        <p className="mt-4 well px-4 py-3 text-[0.9375rem] text-text-muted">
          Сначала укажите телефон в профиле мастерской, потом его можно будет подтвердить.
        </p>
      ) : !viaBot ? (
        requestId ? (
          <form
            className="mt-4"
            onSubmit={(e) => {
              e.preventDefault()
              startTransition(async () => {
                setError(null)
                const r = await confirmPhoneCode(requestId, code)
                if (r.ok) setDone(true)
                else {
                  setError(r.error ?? 'Не получилось')
                  // Код сгорел — начинаем заново
                  if (!r.requestId) {
                    setRequestId(null)
                    setCode('')
                  }
                }
              })
            }}
          >
            <div className="well px-4 py-3 text-[0.9375rem] leading-relaxed text-text-muted">
              Код отправлен в Telegram на номер, оканчивающийся на <b className="text-text">{tail}</b>.
              Он придёт от <b className="text-text">Verification Codes</b>, официального чата Telegram
              с синей галочкой.
            </div>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 8))}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="Код из Telegram"
              aria-label="Код из Telegram"
              autoFocus
              className="mt-3 w-full rounded-2xl bg-paper px-4 py-3 text-center text-lg tracking-[0.4em] text-text"
            />
            <button
              type="submit"
              disabled={pending || code.length < 4}
              className="btn btn-primary w-full mt-3"
            >
              {pending ? 'Проверяем…' : 'Подтвердить'}
            </button>
          </form>
        ) : (
          <>
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  setError(null)
                  const r = await sendPhoneCode()
                  if (r.ok) setDone(true)
                  else if (r.requestId) {
                    setRequestId(r.requestId)
                    setTail(r.tail ?? '')
                  } else setError(r.error ?? 'Не получилось')
                })
              }
              className="btn btn-primary w-full mt-4"
            >
              {pending ? 'Отправляем…' : 'Получить код в Telegram'}
            </button>
            <p className="mt-2 text-center text-sm text-text-muted">
              Код пришлёт сам Telegram, как это делают банки. Никому его не сообщайте
            </p>
          </>
        )
      ) : link ? (
        <>
          <a
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary w-full mt-4"
          >
            Открыть бота
          </a>
          <div className="mt-3 well px-4 py-3 text-[0.9375rem] leading-relaxed text-text-muted">
            Откроется наш бот <b className="text-text">Mebel</b>.
            {telegramConnected
              ? ' Внизу появится кнопка Telegram «Поделиться номером». Нажмите её, и всё готово.'
              : ' Нажмите «Start», а потом кнопку Telegram «Поделиться номером», и всё готово.'}
            <br />
            <br />
            Номер увидим только мы, в каталоге он не появится: там будет лишь отметка, что он проверен.
            <br />
            <br />
            <b className="text-text">Бот никогда не просит</b> пароль, код из СМС, номер карты и деньги.
          </div>
        </>
      ) : (
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              setError(null)
              // Telegram ещё не подключён — выдаём ссылку привязки:
              // бот сам попросит номер сразу после «Start», одним разговором.
              const result = telegramConnected ? await phoneVerifyLink() : await connectTelegram()
              if (result.link) setLink(result.link)
              else setError(result.error ?? 'Не получилось')
            })
          }
          className="btn btn-glass w-full mt-4"
        >
          {pending ? 'Готовим…' : 'Подтвердить номер'}
        </button>
      )}

      {error && <p role="alert" className="note note-error mt-3">{error}</p>}

      {hasPhone && gateway && (
        <button
          type="button"
          onClick={() => {
            setViaBot(!viaBot)
            setError(null)
          }}
          className="mt-3 w-full btn btn-quiet"
        >
          {viaBot ? 'Получить код в Telegram' : 'Код не приходит? Подтвердить через нашего бота'}
        </button>
      )}
    </div>
  )
}
