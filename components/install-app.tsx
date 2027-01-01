'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import { useStored } from '@/lib/use-stored'
import { useDict } from '@/components/locale-provider'

type InstallPrompt = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const HIDDEN_KEY = 'mebel-install-hidden'
/** Закрыли подсказку — храним 1: так её помнят телефоны, где закрывали раньше */
const NOT_YET = 0
const noUpdates = () => () => {}

/**
 * Предложение поставить площадку на домашний экран.
 *
 * Android и настольный Chrome дают браузеру событие с готовым окном установки —
 * тогда показываем кнопку. iPhone такого события не даёт вообще, там установка
 * делается руками через «Поделиться», поэтому для него показываем инструкцию.
 */
export function InstallApp() {
  const dict = useDict()
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null)
  const [showSteps, setShowSteps] = useState(false)
  const [dismissed, setDismissed] = useStored(HIDDEN_KEY, NOT_YET)
  const [done, setDone] = useState(false)
  // Уже установлено — предлагать нечего. На сервере считаем, что установлено: подсказка не мигнёт
  const standalone = useSyncExternalStore(
    noUpdates,
    () => window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true,
    () => true,
  )
  const ios = useSyncExternalStore(
    noUpdates,
    () => /iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios/i.test(navigator.userAgent),
    () => false,
  )
  const hidden = standalone || done || Boolean(dismissed)

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault()
      setPrompt(event as InstallPrompt)
    }

    const onInstalled = () => setDone(true)

    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)

    // Служебный работник нужен браузеру, чтобы вообще предложить установку
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Не зарегистрировался — сайт работает как обычно, просто без установки
      })
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  function dismiss() {
    setDone(true)
    setDismissed(1)
  }

  async function install() {
    if (!prompt) return
    await prompt.prompt()
    const { outcome } = await prompt.userChoice
    setPrompt(null)
    if (outcome === 'accepted') dismiss()
  }

  // Показываем только там, где установка реально возможна
  if (hidden || (!prompt && !ios)) return null

  return (
    <div className="page pt-4">
      <div className="surface animate-fade p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icon-192.png"
            alt=""
            className="size-12 shrink-0 rounded-2xl"
          />

          <div className="min-w-0 flex-1">
            <div className="font-semibold text-text">{dict.install.title}</div>
            <p className="mt-1 text-[0.9375rem] leading-relaxed text-text-muted">{dict.install.text}</p>
          </div>

          <div className="flex w-full items-center gap-2 sm:w-auto">
            {prompt ? (
              <button
                type="button"
                onClick={install}
                className="btn btn-primary btn-sm flex-1 sm:flex-none"
              >
                {dict.install.button}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowSteps((value) => !value)}
                className="btn btn-primary btn-sm flex-1 sm:flex-none"
              >
                {dict.install.iosButton}
              </button>
            )}

            <button
              type="button"
              onClick={dismiss}
              className="btn btn-quiet btn-sm"
            >
              {dict.install.later}
            </button>
          </div>
        </div>

        {showSteps && (
          <div className="animate-fade mt-4 border-t border-line pt-4">
            <div className="font-semibold text-text">{dict.install.iosTitle}</div>
            <ol className="mt-3 space-y-2">
              {dict.install.iosSteps.map((step, index) => (
                <li key={step} className="flex gap-3 text-[0.9375rem] leading-relaxed text-text-muted">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-link">
                    {index + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
            <p className="mt-3 text-sm leading-relaxed text-text-muted">{dict.install.iosNote}</p>
          </div>
        )}
      </div>
    </div>
  )
}
