'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'

export type TabItem = {
  href: string
  label: string
  icon?: (active: boolean) => React.ReactNode
  /** Цифра на значке: новые заказы, мастерские на проверке */
  badge?: number
}

/**
 * Ряд ссылок с подвижной каплей под открытым разделом. Капля едет сразу по
 * нажатию, не дожидаясь страницы: иначе кажется, что меню залипло.
 */
export function LiquidTabs({
  items,
  activeIndex,
  variant = 'inline',
}: {
  items: TabItem[]
  activeIndex: number
  variant?: 'bar' | 'inline'
}) {
  const list = useRef<HTMLDivElement>(null)
  const [tapped, setTapped] = useState<{ from: number; to: number } | null>(null)
  const shown = tapped && tapped.from === activeIndex ? tapped.to : activeIndex
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null)

  useEffect(() => {
    const box = list.current
    if (!box) return
    const measure = () => {
      const target = box.querySelectorAll<HTMLElement>('a')[shown]
      setPill(target ? { left: target.offsetLeft, width: target.offsetWidth } : null)
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(box)
    return () => watch.disconnect()
  }, [shown, items.length])

  const bar = variant === 'bar'

  return (
    <div ref={list} className="relative flex items-center">
      {pill && (
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 rounded-full bg-accent-soft shadow-[inset_0_1px_0_var(--glass-rim),inset_0_0_0_1px_var(--glass-edge)]"
          style={{
            width: pill.width,
            translate: `${pill.left}px 0`,
            transition: 'translate 0.42s var(--ease-spring), width 0.42s var(--ease-spring)',
          }}
        />
      )}
      {items.map((item, index) => {
        const active = index === shown
        return (
          <Link
            key={item.href}
            href={item.href}
            prefetch={false}
            aria-current={index === activeIndex ? 'page' : undefined}
            onClick={() => setTapped({ from: activeIndex, to: index })}
            className={`relative z-10 flex items-center justify-center rounded-full font-semibold transition-colors ${
              bar ? 'min-h-12 flex-1 flex-col gap-0.5 text-xs' : 'min-h-11 gap-2 px-4'
            } ${active ? 'text-link' : 'text-text-muted hover:text-text'}`}
          >
            {item.icon?.(active)}
            {item.label}
            {item.badge ? <span className="count">{item.badge > 99 ? '99+' : item.badge}</span> : null}
          </Link>
        )
      })}
    </div>
  )
}
