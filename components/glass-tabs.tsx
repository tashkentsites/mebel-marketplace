'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import type { TabItem } from '@/components/liquid-tabs'

type Search = { href: string; label: string; active: boolean; icon: (active: boolean) => React.ReactNode }

/** Содержимое одной кнопки. Рисуем дважды: серым на плашке и синим внутри капли */
function Face({ item, active }: { item: TabItem; active: boolean }) {
  return (
    <>
      <span className="relative">
        {item.icon?.(active)}
        {item.badge ? (
          <span className="absolute -right-2.5 -top-1 min-w-[1.05rem] rounded-full bg-[#d92d20] px-1 text-center text-[0.625rem] font-semibold leading-[1.05rem] text-white">
            {item.badge > 99 ? '99+' : item.badge}
          </span>
        ) : null}
      </span>
      <span className="max-w-full truncate">{item.label}</span>
    </>
  )
}

/**
 * Нижнее меню как в iOS 26.
 *
 * Плашка из стекла висит над страницей. Открытый раздел накрывает капля:
 * она переплывает к нажатой кнопке, а если вести по меню пальцем — едет
 * за ним, растёт и увеличивает значки, как линза. Листаешь страницу вниз —
 * меню сжимается до одного значка, вверх — разворачивается.
 *
 * Место капли — одно число --i (номер кнопки, может быть дробным). Всё
 * остальное считает CSS, поэтому страница приходит с сервера уже с каплей
 * на месте, а React не перерисовывает меню на каждом кадре.
 */
export function GlassTabs({
  items,
  activeIndex,
  pathname,
  label,
  search,
}: {
  items: TabItem[]
  activeIndex: number
  pathname: string
  label: string
  search: Search
}) {
  const router = useRouter()
  const barRef = useRef<HTMLDivElement>(null)

  // Куда нажали прямо сейчас — капля едет сразу, не дожидаясь страницы (-1 — каталог)
  const [tapped, setTapped] = useState<number | null>(null)
  const [mini, setMini] = useState(false)

  // Страница сменилась: дальше верим ей, и меню на ней снова развёрнуто
  const [page, setPage] = useState(pathname)
  if (page !== pathname) {
    setPage(pathname)
    setTapped(null)
    setMini(false)
  }
  const shown = tapped ?? activeIndex

  const [start] = useState(Math.max(shown, 0))
  const motion = useRef({ at: start, speed: 0, lift: 0, goal: start, held: false, frame: 0, time: 0 })
  const drag = useRef<{ id: number; x: number; moved: boolean; over: number } | null>(null)
  const justDragged = useRef(false)

  /** Пружина: капля разгоняется, чуть проскакивает и садится на место */
  const run = useRef(() => {})
  useEffect(() => {
    const m = motion.current
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')

    const tick = (now: number) => {
      const bar = barRef.current
      if (!bar) return
      // Вкладка спала — не даём капле улететь одним огромным шагом
      const dt = Math.min((now - m.time) / 1000, 1 / 30)
      m.time = now

      if (calm.matches) {
        m.at = m.goal
        m.speed = 0
      } else {
        // Два коротких шага вместо одного: на 60 Гц пружина ведёт себя ровнее
        for (let n = 0; n < 2; n++) {
          m.speed += ((m.goal - m.at) * (m.held ? 900 : 340) - m.speed * (m.held ? 56 : 28)) * (dt / 2)
          m.at += m.speed * (dt / 2)
        }
      }
      const moving = Math.abs(m.goal - m.at) > 0.002 || Math.abs(m.speed) > 0.02
      const wantLift = !calm.matches && (m.held || Math.abs(m.goal - m.at) > 0.12) ? 1 : 0
      m.lift += (wantLift - m.lift) * Math.min(1, dt * 14)
      if (m.lift < 0.004 && !wantLift) m.lift = 0

      const rush = Math.min(Math.abs(m.speed) / 40, 0.18)
      bar.style.setProperty('--i', m.at.toFixed(4))
      bar.style.setProperty('--lift', m.lift.toFixed(3))
      bar.style.setProperty('--sx', (1 + m.lift * 0.1 + rush).toFixed(4))
      bar.style.setProperty('--sy', (1 + m.lift * 0.2 - rush * 0.5).toFixed(4))

      if (moving || m.held || m.lift) {
        m.frame = requestAnimationFrame(tick)
      } else {
        m.frame = 0
        m.at = m.goal
        m.speed = 0
        bar.style.setProperty('--i', String(m.goal))
      }
    }
    run.current = () => {
      if (m.frame) return
      m.time = performance.now()
      m.frame = requestAnimationFrame(tick)
    }
    return () => {
      cancelAnimationFrame(m.frame)
      m.frame = 0
    }
  }, [])

  // Раздел сменился — отправляем каплю к нему
  const was = useRef(shown)
  useEffect(() => {
    const m = motion.current
    const from = was.current
    was.current = shown
    if (shown < 0 || m.held) return
    m.goal = shown
    // Капли на плашке не было (открыт каталог) — появляется сразу на месте
    if (from < 0) {
      m.at = shown
      m.speed = 0
    }
    run.current()
  }, [shown])

  // Листают вниз — освобождаем экран, вверх — возвращаем меню.
  // Только на сенсорном экране: на компьютере места и так хватает.
  useEffect(() => {
    if (!window.matchMedia('(pointer: coarse)').matches) return
    let last = window.scrollY
    let turn = last
    let down = false
    const onScroll = () => {
      const y = window.scrollY
      const end = document.documentElement.scrollHeight - window.innerHeight
      if (y === last) return
      if (y > last !== down) {
        down = y > last
        turn = last
      }
      last = y
      if (y < 80 || y > end - 60) setMini(false)
      else if (down && y - turn > 40) setMini(true)
      else if (!down && turn - y > 16) setMini(false)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  /** Над какой кнопкой палец: дробное число, середина первой кнопки — ноль */
  const place = (x: number) => {
    const box = barRef.current!.getBoundingClientRect()
    const pad = 4
    return Math.min(items.length - 1, Math.max(0, ((x - box.left - pad) / (box.width - pad * 2)) * items.length - 0.5))
  }

  const onPointerDown = (e: React.PointerEvent) => {
    justDragged.current = false
    if (mini || e.button !== 0 || !e.isPrimary) return
    drag.current = { id: e.pointerId, x: e.clientX, moved: false, over: shown }
  }
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const m = motion.current
    const at = place(e.clientX)
    if (!d.moved) {
      if (Math.abs(e.clientX - d.x) < 8) return
      d.moved = true
      e.currentTarget.setPointerCapture(e.pointerId)
      if (shown < 0) m.at = at
      m.held = true
      barRef.current!.dataset.held = ''
    }
    m.goal = at
    const over = Math.round(at)
    if (over !== d.over) {
      d.over = over
      // Лёгкий щелчок на каждой кнопке, где телефон это умеет
      if (e.pointerType === 'touch') navigator.vibrate?.(6)
    }
    run.current()
  }
  const onPointerEnd = (e: React.PointerEvent, go: boolean) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    drag.current = null
    if (!d.moved) return
    const m = motion.current
    m.held = false
    delete barRef.current!.dataset.held
    justDragged.current = true
    const index = Math.round(m.goal)
    if (go && index !== activeIndex) {
      m.goal = index
      setTapped(index)
      router.push(items[index].href)
    } else {
      m.goal = Math.max(shown, 0)
    }
    run.current()
  }

  // После перетаскивания браузер присылает ещё и нажатие — оно лишнее
  const onClickCapture = (e: React.MouseEvent) => {
    if (justDragged.current) {
      justDragged.current = false
      e.preventDefault()
      e.stopPropagation()
    } else if (mini) {
      // Свёрнутое меню сначала разворачиваем: по одному значку не видно, куда попадёшь
      e.preventDefault()
      e.stopPropagation()
      setMini(false)
    }
  }

  return (
    <nav aria-label={label} className="dock" data-mini={mini || undefined}>
      <div className="dock-in">
        <div
          ref={barRef}
          className="glass-bar"
          data-off={shown < 0 || undefined}
          style={{ '--n': items.length, '--i': start } as React.CSSProperties}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={(e) => onPointerEnd(e, true)}
          onPointerCancel={(e) => onPointerEnd(e, false)}
          onClickCapture={onClickCapture}
          onFocus={(e) => {
            if (e.target.matches(':focus-visible')) setMini(false)
          }}
        >
          <div className="glass-clip">
            <div className="glass-row">
              <span aria-hidden className="glass-lens-bed" />
              <div className="glass-faces">
                {items.map((item, index) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    // Без заготовок: соседние разделы на каждый показ меню —
                    // лишняя дюжина страниц, бесплатный сервер от них замолкал
                    prefetch={false}
                    draggable={false}
                    aria-current={index === shown ? 'page' : undefined}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey) return
                      // Нажали на открытый раздел — наверх страницы
                      if (pathname === item.href) {
                        e.preventDefault()
                        window.scrollTo({ top: 0, behavior: 'smooth' })
                        return
                      }
                      setTapped(index)
                    }}
                    className="glass-tab"
                  >
                    <Face item={item} active={false} />
                  </Link>
                ))}
              </div>
              {/* Капля: внутри тот же ряд, но синий и чуть крупнее */}
              <span aria-hidden className="glass-lens">
                <span className="glass-lens-row">
                  {items.map((item) => (
                    <span key={item.href} className="glass-tab">
                      <Face item={item} active />
                    </span>
                  ))}
                </span>
              </span>
            </div>
          </div>
        </div>

        <Link
          href={search.href}
          prefetch={false}
          aria-label={search.label}
          aria-current={search.active ? 'page' : undefined}
          onClick={(e) => {
            if (!e.metaKey && !e.ctrlKey && !e.shiftKey && pathname !== search.href) setTapped(-1)
          }}
          className="glass-search"
          data-on={(tapped === null ? search.active : tapped < 0) || undefined}
        >
          {search.icon(true)}
        </Link>
      </div>
    </nav>
  )
}
