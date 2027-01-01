'use client'

import Script from 'next/script'

type WebApp = {
  ready: () => void
  expand: () => void
  colorScheme?: 'light' | 'dark'
  initDataUnsafe?: { user?: { first_name?: string } }
}

/**
 * Готовим окно Telegram: разворачиваем на весь экран и подхватываем
 * тему — если у человека Telegram тёмный, приложение открывается тёмным,
 * а не слепит белым.
 */
function start() {
  const app = (window as unknown as { Telegram?: { WebApp?: WebApp } }).Telegram?.WebApp
  if (!app) return
  app.ready()
  app.expand()
  if (app.colorScheme === 'dark') document.documentElement.setAttribute('data-theme', 'dark')
}

/** Скрипт Telegram: как только загрузился, готовим окно */
export function TgInit() {
  return <Script src="https://telegram.org/js/telegram-web-app.js" onReady={start} />
}
