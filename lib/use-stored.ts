'use client'

import { useCallback, useMemo, useSyncExternalStore } from 'react'

const EVENT = 'mebel:stored'

function subscribe(listener: () => void) {
  window.addEventListener(EVENT, listener)
  window.addEventListener('storage', listener)
  return () => {
    window.removeEventListener(EVENT, listener)
    window.removeEventListener('storage', listener)
  }
}

function read(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

/**
 * Настройка, которую помнит этот браузер: выбранный вид, сохранённые отборы.
 * На сервере и при первой отрисовке отдаёт запасное значение.
 * fallback держите вне компонента, иначе он будет новым на каждой отрисовке.
 */
export function useStored<T>(key: string, fallback: T): [T, (next: T) => void] {
  const raw = useSyncExternalStore(subscribe, () => read(key), () => null)
  const value = useMemo(() => {
    if (raw === null) return fallback
    try {
      return JSON.parse(raw) as T
    } catch {
      return fallback
    }
  }, [raw, fallback])

  const save = useCallback(
    (next: T) => {
      try {
        localStorage.setItem(key, JSON.stringify(next))
      } catch {
        // Память закрыта (приватное окно): выбор просто не запомнится
      }
      window.dispatchEvent(new Event(EVENT))
    },
    [key],
  )

  return [value, save]
}

/** Подходит ли экран под условие. На сервере считаем, что это компьютер. */
export function useMedia(query: string) {
  const watch = useCallback(
    (listener: () => void) => {
      const media = window.matchMedia(query)
      media.addEventListener('change', listener)
      return () => media.removeEventListener('change', listener)
    },
    [query],
  )
  return useSyncExternalStore(watch, () => window.matchMedia(query).matches, () => true)
}
