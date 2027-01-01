'use client'

import { useEffect, useId, useRef, useState, type ReactNode } from 'react'

/**
 * Выпадающее меню. Стрелки ходят по пунктам, Esc закрывает, нажатие мимо тоже.
 * Пункты внутри — кнопки или ссылки с классом menu-item.
 */
export function Menu({
  trigger,
  label,
  triggerClass = 'btn btn-glass',
  align = 'end',
  up = false,
  children,
}: {
  trigger: ReactNode
  label: string
  triggerClass?: string
  align?: 'start' | 'end'
  /** Открывать вверх: для кнопок у нижнего края */
  up?: boolean
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const id = useId()

  useEffect(() => {
    if (!open) return
    const items = () => [...(box.current?.querySelectorAll<HTMLElement>('.menu-item') ?? [])]
    items()[0]?.focus({ preventScroll: true })
    const onDown = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node) && !button.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        button.current?.focus()
      }
      if (e.key === 'Tab') setOpen(false)
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
      e.preventDefault()
      const list = items()
      const at = list.indexOf(document.activeElement as HTMLElement)
      list[(at + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length]?.focus()
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="relative inline-flex">
      <button
        ref={button}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        className={triggerClass}
        onClick={() => setOpen((v) => !v)}
      >
        {trigger}
      </button>
      {open && (
        <div
          ref={box}
          id={id}
          role="menu"
          onClick={() => setOpen(false)}
          className={`menu glass-sheet animate-fade absolute! z-50 ${up ? 'bottom-[calc(100%+0.5rem)]' : 'top-[calc(100%+0.5rem)]'} ${align === 'end' ? 'right-0' : 'left-0'}`}
        >
          {children}
        </div>
      )}
    </div>
  )
}
