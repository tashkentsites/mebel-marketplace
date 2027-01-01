'use client'

import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { IconArrow } from '@/components/ui-icons'

const COLORS = [
  { key: 'granat', hex: '#8a1e3b' },
  { key: 'moh', hex: '#2f6346' },
  { key: 'pesok', hex: '#c4b18f' },
  { key: 'grafit', hex: '#41464f' },
] as const
type ColorKey = (typeof COLORS)[number]['key']

/** Картинка раздела и место, где у неё есть что перекрасить (доли ширины и высоты) */
const SCENES: Record<string, { file: string; at: [number, number] }> = {
  kitchens: { file: 'kitchen', at: [0.3, 0.66] },
  'bedroom-living': { file: 'sofa', at: [0.5, 0.62] },
  office: { file: 'office', at: [0.42, 0.58] },
  kids: { file: 'kids', at: [0.56, 0.66] },
}

export type LensTexts = {
  hint: string
  label: string
  color: string
  fill: string
  reset: string
  watch: string
  colors: Record<ColorKey, string>
}

/**
 * Стеклянная капля. Едет за курсором или пальцем по фото и показывает ту же
 * мебель в другом цвете. «Покрасить всё» выливает цвет на всю картинку.
 *
 * Внутри капли лежит второе фото ровно поверх первого, чуть увеличенное,
 * а по краю — ещё два кольца с другим увеличением: так стекло гнёт картинку.
 * Место капли меняем напрямую в стилях, минуя React: шестьдесят раз
 * в секунду перерисовывать компонент незачем.
 */
export function ColorLens({
  scenes,
  texts,
}: {
  scenes: { slug: string; name: string }[]
  texts: LensTexts
}) {
  const known = scenes.filter((s) => SCENES[s.slug])
  const [slug, setSlug] = useState(known[0]?.slug ?? 'kitchens')
  const [color, setColor] = useState<ColorKey>('granat')
  const [flood, setFlood] = useState(false)
  const [touched, setTouched] = useState(false)

  const stage = useRef<HTMLDivElement>(null)
  const m = useRef({ x: 0, y: 0, vx: 0, vy: 0, gx: 0, gy: 0, frame: 0, time: 0, idle: true, squash: 0 })
  const run = useRef(() => {})

  const scene = SCENES[slug] ?? SCENES.kitchens
  const base = `/furniture/${scene.file}.webp`
  const tinted = `/lens/${scene.file}-${color}.webp`

  /** Пружина: капля догоняет палец, вытягивается на ходу и округляется на месте */
  useEffect(() => {
    const el = stage.current
    if (!el) return
    const s = m.current
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let visible = true

    const write = () => {
      el.style.setProperty('--x', `${s.x.toFixed(1)}px`)
      el.style.setProperty('--y', `${s.y.toFixed(1)}px`)
      const speed = Math.hypot(s.vx, s.vy)
      const stretch = Math.min(speed / 3200, 0.22)
      const turn = speed > 20 ? Math.atan2(s.vy, s.vx) : 0
      el.style.setProperty('--turn', `${turn.toFixed(3)}rad`)
      el.style.setProperty('--sx', (1 + stretch + s.squash).toFixed(4))
      el.style.setProperty('--sy', (1 - stretch * 0.7 + s.squash).toFixed(4))
    }

    const tick = (now: number) => {
      const dt = Math.min((now - s.time) / 1000, 1 / 30)
      s.time = now
      if (s.idle && !calm) {
        // Никто не трогает — капля медленно плавает и показывает, что она живая
        const [ax, ay] = SCENES[el.dataset.scene ?? 'kitchens'].at
        s.gx = el.clientWidth * (ax + Math.sin(now / 2600) * 0.2)
        s.gy = el.clientHeight * (ay + Math.cos(now / 1900) * 0.05)
      }
      if (calm) {
        s.x = s.gx
        s.y = s.gy
        s.vx = s.vy = 0
      } else {
        const k = s.idle ? 26 : 210
        const c = s.idle ? 10 : 22
        for (let n = 0; n < 2; n++) {
          s.vx += ((s.gx - s.x) * k - s.vx * c) * (dt / 2)
          s.vy += ((s.gy - s.y) * k - s.vy * c) * (dt / 2)
          s.x += s.vx * (dt / 2)
          s.y += s.vy * (dt / 2)
        }
        s.squash += (0 - s.squash) * Math.min(1, dt * 7)
      }
      write()
      const resting = Math.abs(s.gx - s.x) + Math.abs(s.gy - s.y) + Math.abs(s.vx) + Math.abs(s.vy) < 0.6 && Math.abs(s.squash) < 0.002
      s.frame = visible && ((s.idle && !calm) || !resting) ? requestAnimationFrame(tick) : 0
    }
    run.current = () => {
      if (s.frame || !visible) return
      s.time = performance.now()
      s.frame = requestAnimationFrame(tick)
    }

    const place = () => {
      const [ax, ay] = SCENES[el.dataset.scene ?? 'kitchens'].at
      s.x = s.gx = el.clientWidth * ax
      s.y = s.gy = el.clientHeight * ay
      write()
      run.current()
    }
    place()
    const size = new ResizeObserver(place)
    size.observe(el)
    // Фото ушло с экрана — не тратим батарею
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) run.current()
    })
    seen.observe(el)
    return () => {
      size.disconnect()
      seen.disconnect()
      cancelAnimationFrame(s.frame)
      s.frame = 0
    }
  }, [])

  const aim = useCallback((clientX: number, clientY: number, lift = 0) => {
    const box = stage.current!.getBoundingClientRect()
    const s = m.current
    s.idle = false
    s.gx = Math.min(box.width, Math.max(0, clientX - box.left))
    s.gy = Math.min(box.height, Math.max(0, clientY - box.top - lift))
    run.current()
  }, [])

  const nudge = () => {
    m.current.squash = 0.14
    run.current()
  }

  return (
    <div className="min-w-0">
      <div
        ref={stage}
        data-scene={slug}
        data-flood={flood || undefined}
        className="lens-stage shadow-[var(--glass-shadow)]"
        style={{ '--x': '30%', '--y': '66%' } as React.CSSProperties}
        onPointerMove={(e) => {
          // Мышь ведёт каплю просто так, палец — когда прижат
          if (e.pointerType === 'mouse' || e.currentTarget.dataset.held !== undefined) {
            aim(e.clientX, e.clientY, e.pointerType === 'mouse' ? 0 : 36)
            if (!touched) setTouched(true)
          }
        }}
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest('button, a')) return
          e.currentTarget.dataset.held = ''
          aim(e.clientX, e.clientY, e.pointerType === 'mouse' ? 0 : 36)
          nudge()
          setTouched(true)
        }}
        onPointerUp={(e) => delete e.currentTarget.dataset.held}
        onPointerCancel={(e) => delete e.currentTarget.dataset.held}
        onPointerLeave={(e) => {
          delete e.currentTarget.dataset.held
          m.current.idle = true
          run.current()
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={base} src={base} alt={known.find((s) => s.slug === slug)?.name ?? ''} width={918} height={612} fetchPriority="high" className="animate-page" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={tinted} alt="" className="lens-flood" />

        <div
          className="lens"
          role="slider"
          tabIndex={flood ? -1 : 0}
          aria-label={texts.label}
          aria-valuetext={texts.colors[color]}
          aria-valuenow={COLORS.findIndex((c) => c.key === color) + 1}
          aria-valuemin={1}
          aria-valuemax={COLORS.length}
          onKeyDown={(e) => {
            const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
            if (!step) return
            e.preventDefault()
            const box = stage.current!.getBoundingClientRect()
            const s = m.current
            aim(box.left + s.gx + step[0] * 32, box.top + s.gy + step[1] * 32)
          }}
        >
          {['lens-view', 'lens-ring lens-ring-1', 'lens-ring lens-ring-2'].map((layer) => (
            <span key={layer} className={layer} aria-hidden>
              <span className="lens-layer">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={tinted} alt="" draggable={false} />
              </span>
            </span>
          ))}
          <span className="lens-shine" aria-hidden />
        </div>

        <span
          aria-hidden
          className={`glass pointer-events-none absolute! bottom-3 right-3 rounded-full! px-4 py-2 text-[0.9375rem] font-semibold transition-opacity duration-500 sm:bottom-4 sm:right-4 ${touched ? 'opacity-0' : ''}`}
        >
          {texts.hint}
        </span>

        {/* Краски */}
        <div className="glass absolute! left-3 right-3 top-3 flex items-center gap-1 rounded-full! p-1.5 sm:left-4 sm:right-auto sm:top-4">
          <div role="group" aria-label={texts.color} className="flex items-center">
            {COLORS.map((c) => (
              <button
                key={c.key}
                type="button"
                aria-label={texts.colors[c.key]}
                aria-pressed={color === c.key}
                data-tip={texts.colors[c.key]}
                onClick={() => {
                  setColor(c.key)
                  nudge()
                }}
                className="press hover:scale-110 grid size-11 place-items-center rounded-full"
              >
                <span
                  aria-hidden
                  className={`block rounded-full shadow-[inset_0_2px_3px_rgb(255_255_255/0.55),inset_0_-3px_5px_rgb(0_0_0/0.25)] transition-all duration-200 ${
                    color === c.key ? 'size-8 ring-[2.5px] ring-link ring-offset-2 ring-offset-paper' : 'size-7'
                  }`}
                  style={{ background: c.hex }}
                />
              </button>
            ))}
          </div>
          <button type="button" aria-pressed={flood} onClick={() => setFlood((v) => !v)} className="btn btn-primary ml-auto px-4! sm:ml-1">
            {flood ? texts.reset : texts.fill}
          </button>
        </div>
      </div>

      {/* Разделы: нажатие меняет фото, стрелка справа ведёт в каталог */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="rail -mx-4 min-w-0 px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          {known.map((s) => (
            <button key={s.slug} type="button" className="chip" aria-pressed={s.slug === slug} onClick={() => { setSlug(s.slug); setFlood(false); nudge() }}>
              {s.name}
            </button>
          ))}
        </div>
        <Link href={`/catalog?category=${slug}`} prefetch={false} className="link inline-flex min-h-11 items-center gap-2">
          {texts.watch}: {known.find((s) => s.slug === slug)?.name.toLowerCase()}
          <IconArrow className="size-4" />
        </Link>
      </div>
    </div>
  )
}
