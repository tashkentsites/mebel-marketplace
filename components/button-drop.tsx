'use client'

import { useEffect } from 'react'

/** Всё, в чём разливается капля или что пружинит под пальцем. Список совпадает с components.css */
const TARGETS =
  '.btn, .chip, .segmented > *, .menu-item, .row-hover, a.row, button.row, .drop, .press, .link, .check, .switch, .glass-tab, .glass-search'

/** Сколько видно нажатие и каплю после быстрого касания, мс */
const DOWN_MS = 150
const DROP_MS = 520
/** Палец ещё может начать листать страницу: столько ждём, прежде чем показать нажатие */
const SCROLL_MS = 70

const find = (target: EventTarget | null) => (target instanceof Element ? target.closest<HTMLElement>(TARGETS) : null)

/** Капля начинается там, где курсор или палец, и туда же уходит. */
function aim(el: HTMLElement, event: PointerEvent) {
  const box = el.getBoundingClientRect()
  // Курсор мог улететь далеко: капля уходит в ближайший край, а не за пределы кнопки
  const x = Math.min(Math.max(event.clientX - box.left, 0), box.width)
  const y = Math.min(Math.max(event.clientY - box.top, 0), box.height)
  el.style.setProperty('--drop-x', `${x}px`)
  el.style.setProperty('--drop-y', `${y}px`)
  el.style.setProperty('--drop-r', `${Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y)) + 2}px`)
}

/**
 * Один слушатель на весь сайт. Рисует всё CSS, здесь только место капли и
 * отметка data-tap: быстрое касание длится меньше анимации, и без отметки
 * на телефоне её никто бы не увидел.
 */
export function ButtonDrop() {
  useEffect(() => {
    let tapped: HTMLElement | null = null
    let since = 0
    let wait: number | undefined
    const ends = new Map<HTMLElement, number[]>()

    const clear = (el: HTMLElement) => {
      ends.get(el)?.forEach(clearTimeout)
      ends.delete(el)
      el.removeAttribute('data-tap')
    }
    const press = () => {
      clearTimeout(wait)
      wait = undefined
      since = performance.now()
      tapped?.setAttribute('data-tap', 'down')
    }

    const over = (event: PointerEvent) => {
      const el = find(event.target)
      // Ходим внутри кнопки, со значка на слово: капля уже на месте
      if (el && event.pointerType === 'mouse' && !el.contains(event.relatedTarget as Node | null)) aim(el, event)
    }
    const down = (event: PointerEvent) => {
      const el = find(event.target)
      if (!el || event.button !== 0) return
      clear(el)
      aim(el, event)
      tapped = el
      if (event.pointerType === 'mouse') press()
      else wait = window.setTimeout(press, SCROLL_MS)
    }
    const up = () => {
      if (!tapped) return
      if (wait !== undefined) press()
      const el = tapped
      tapped = null
      const held = performance.now() - since
      ends.set(el, [
        window.setTimeout(() => el.setAttribute('data-tap', 'up'), Math.max(0, DOWN_MS - held)),
        window.setTimeout(() => clear(el), Math.max(DOWN_MS, DROP_MS - held)),
      ])
    }
    const cancel = () => {
      clearTimeout(wait)
      wait = undefined
      if (tapped) clear(tapped)
      tapped = null
    }

    const on = { pointerover: over, pointerout: over, pointerdown: down, pointerup: up, pointercancel: cancel, dragstart: cancel }
    const entries = Object.entries(on) as [string, EventListener][]
    // capture: меню и окна останавливают событие у себя, а анимация нужна и там
    entries.forEach(([name, fn]) => document.addEventListener(name, fn, { passive: true, capture: true }))
    return () => {
      cancel()
      ends.forEach((_, el) => clear(el))
      entries.forEach(([name, fn]) => document.removeEventListener(name, fn, { capture: true }))
    }
  }, [])
  return null
}
