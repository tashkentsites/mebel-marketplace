'use client'

import { useEffect } from 'react'

/**
 * Запоминает, где курсор вошёл в кнопку, вышел из неё или где её коснулся палец:
 * оттуда капля разливается и туда же уходит. Один слушатель на весь сайт,
 * рисует всё CSS (--drop в components.css), без скрипта капля просто идёт снизу.
 */
function aim(event: PointerEvent) {
  const button = (event.target as Element | null)?.closest?.<HTMLElement>('.btn')
  if (!button) return
  // Ходим внутри кнопки, со значка на слово: капля уже на месте
  if (event.type !== 'pointerdown' && button.contains(event.relatedTarget as Node | null)) return
  const box = button.getBoundingClientRect()
  // Курсор мог улететь далеко: капля уходит в ближайший край, а не за пределы кнопки
  const x = Math.min(Math.max(event.clientX - box.left, 0), box.width)
  const y = Math.min(Math.max(event.clientY - box.top, 0), box.height)
  button.style.setProperty('--drop-x', `${x}px`)
  button.style.setProperty('--drop-y', `${y}px`)
  button.style.setProperty('--drop-r', `${Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y)) + 2}px`)
}

const EVENTS = ['pointerover', 'pointerout', 'pointerdown'] as const

export function ButtonDrop() {
  useEffect(() => {
    EVENTS.forEach((name) => document.addEventListener(name, aim, { passive: true }))
    return () => EVENTS.forEach((name) => document.removeEventListener(name, aim))
  }, [])
  return null
}
