'use client'

import { useEffect, useRef } from 'react'

/**
 * Одиночные клавиши экрана. Ключ — e.code («KeyN», «Slash»), а не буква:
 * на русской раскладке та же клавиша печатает другое.
 * Не срабатывают, пока человек пишет или открыто окно.
 */
export function useHotkeys(keys: Record<string, (e: KeyboardEvent) => void>) {
  const latest = useRef(keys)
  useEffect(() => {
    latest.current = keys
  })

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const target = e.target as HTMLElement
      if (target.closest('input:not([type="checkbox"]), textarea, select, [contenteditable]')) return
      if (document.querySelector('dialog[open]')) return
      const run = latest.current[e.code]
      if (!run) return
      e.preventDefault()
      run(e)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
