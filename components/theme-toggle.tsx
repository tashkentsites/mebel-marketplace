'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { useDict } from '@/components/locale-provider'
import { IconMoon, IconSun } from '@/components/ui-icons'
import { IconButton } from '@/components/ui/button'
import {
  chooseTheme, paintTheme, readChoice, resolveTheme, subscribeTheme, type Theme, type ThemeChoice,
} from '@/lib/theme'

/** Что человек выбрал. На сервере известно только «светлое» или «тёмное». */
export function useThemeChoice(server: Theme): ThemeChoice {
  return useSyncExternalStore<ThemeChoice>(subscribeTheme, readChoice, () => server)
}

/** Держит цвет страницы в согласии с выбором: после обновления и когда телефон сам перешёл на вечер */
export function ThemeKeeper({ server }: { server: Theme }) {
  useEffect(() => {
    const paint = () => paintTheme(readChoice())
    paint()
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    media.addEventListener('change', paint)
    return () => media.removeEventListener('change', paint)
  }, [server])
  return null
}

/** Кнопка в шапке: светлое или тёмное. Полный выбор — в настройках. */
export function ThemeToggle({ initial, className }: { initial: Theme; className?: string }) {
  const dict = useDict()
  const dark = useSyncExternalStore(subscribeTheme, () => resolveTheme(readChoice()) === 'dark', () => initial === 'dark')

  return (
    <IconButton
      look="quiet"
      className={className}
      label={dark ? dict.theme.toLight : dict.theme.toDark}
      tip={false}
      onClick={() => chooseTheme(dark ? 'light' : 'dark')}
    >
      {dark ? <IconSun /> : <IconMoon />}
    </IconButton>
  )
}
