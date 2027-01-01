/**
 * Оформление: светлое, тёмное или «как на устройстве».
 *
 * Выбор лежит в куке theme. Первые два сервер узнаёт сразу и отдаёт страницу
 * в нужном цвете. «Как на устройстве» сервер знать не может, поэтому его
 * включает скрипт в начале страницы, до первой отрисовки.
 */
export type ThemeChoice = 'light' | 'dark' | 'system'
export type Theme = 'light' | 'dark'

export const THEME_COOKIE = 'theme'
/** Цвет полосы браузера вокруг страницы — совпадает с --cream */
export const THEME_COLOR: Record<Theme, string> = { light: '#eef0f3', dark: '#11151f' }

export const THEME_SCRIPT = `try{if(/(?:^|; )theme=system/.test(document.cookie)&&matchMedia('(prefers-color-scheme: dark)').matches)document.documentElement.setAttribute('data-theme','dark')}catch(e){}`

export function readChoice(): ThemeChoice {
  const value = /(?:^|;\s*)theme=(light|dark|system)/.exec(document.cookie)?.[1]
  return (value as ThemeChoice | undefined) ?? 'light'
}

export function resolveTheme(choice: ThemeChoice): Theme {
  if (choice !== 'system') return choice
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function paintTheme(choice: ThemeChoice) {
  const theme = resolveTheme(choice)
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme])
}

const listeners = new Set<() => void>()

export function subscribeTheme(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function chooseTheme(choice: ThemeChoice) {
  document.cookie = `${THEME_COOKIE}=${choice};path=/;max-age=31536000;samesite=lax`
  paintTheme(choice)
  listeners.forEach((l) => l())
}
