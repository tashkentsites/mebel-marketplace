'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { quickSearch, type Found } from '@/app/actions/search'
import { useLanguage } from '@/components/language-switcher'
import { useDict } from '@/components/locale-provider'
import {
  IconArrow, IconChart, IconCheck, IconDoc, IconGear, IconGlobe, IconHeart, IconHome, IconMoon, IconNews, IconOrders,
  IconPhotos, IconPlus, IconRequests, IconRocket, IconSearch, IconStar, IconStore, IconUser, IconUsers,
} from '@/components/ui-icons'
import { formatPhone } from '@/lib/constants'
import { districtIn, priceIn } from '@/lib/i18n'
import { chooseTheme, readChoice, resolveTheme } from '@/lib/theme'
import type { Role } from '@/lib/workspace'
import { OPEN_PALETTE } from './search-button'

type Row = { id: string; group: string; label: string; note?: string; icon?: React.ReactNode; image?: string | null; run: () => void }

/** Слушает Ctrl+K и кнопки поиска. Само окно собираем, только когда его открыли. */
export function Palette({ role }: { role: Role }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const show = () => setOpen(true)
    const onKey = (e: KeyboardEvent) => {
      // e.code, а не e.key: на русской раскладке та же клавиша печатает «л»
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.code === 'KeyK') {
        e.preventDefault()
        setOpen((v) => !v)
      }
    }
    window.addEventListener(OPEN_PALETTE, show)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener(OPEN_PALETTE, show)
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  const dict = useDict()
  return (
    <dialog
      ref={ref}
      aria-label={dict.palette.open}
      onClose={() => setOpen(false)}
      onMouseDown={(e) => {
        if (e.target === ref.current) setOpen(false)
      }}
      className="modal glass-sheet md:mt-[12vh]!"
      style={{ '--modal-w': '40rem' } as React.CSSProperties}
    >
      {open && <PaletteBody role={role} close={() => setOpen(false)} />}
    </dialog>
  )
}

function PaletteBody({ role, close }: { role: Role; close: () => void }) {
  const dict = useDict()
  const t = dict.palette
  const router = useRouter()
  const { code, choose } = useLanguage()
  const [q, setQ] = useState('')
  const [at, setAt] = useState(0)
  const [found, setFound] = useState<{ q: string; data: Found } | null>(null)
  const list = useRef<HTMLDivElement>(null)

  const query = q.trim()

  useEffect(() => {
    if (query.length < 2) return
    let alive = true
    const timer = setTimeout(async () => {
      const data = await quickSearch(query, role === 'admin')
      if (alive) setFound({ q: query, data })
    }, 260)
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [query, role])

  const waiting = query.length >= 2 && found?.q !== query

  const rows = useMemo<Row[]>(() => {
    const go = (href: string) => () => {
      close()
      router.push(href)
    }
    const page = (href: string, label: string, icon: React.ReactNode): Row => ({ id: href, group: t.sections, label, icon, run: go(href) })

    const pages: Row[] = [
      ...(role === 'admin'
        ? [
            page('/admin', dict.nav.summary, <IconChart />),
            page('/admin/approvals', dict.nav.approvals, <IconCheck />),
            page('/admin/support', dict.nav.support, <IconRequests />),
            page('/admin/companies', 'Все мастерские', <IconStore />),
            page('/admin/works', 'Все работы', <IconPhotos />),
            page('/admin/reviews', 'Отзывы', <IconStar />),
            page('/admin/users', 'Аккаунты', <IconUsers />),
            page('/admin/news', dict.news.title, <IconNews />),
          ]
        : []),
      ...(role === 'seller' || role === 'admin'
        ? [
            page('/dashboard', dict.nav.today, <IconChart />),
            page('/dashboard/orders', dict.nav.orders, <IconOrders />),
            page('/dashboard/clients', dict.nav.clients, <IconUsers />),
            page('/dashboard/products', dict.nav.works, <IconPhotos />),
            page('/dashboard/promotion', 'Продвижение', <IconRocket />),
            page('/profile/company', 'Моя мастерская', <IconStore />),
          ]
        : []),
      page('/', dict.nav.home, <IconHome />),
      page('/catalog', dict.nav.catalog, <IconSearch />),
      page('/companies', dict.nav.masters, <IconUsers />),
      page('/favorites', dict.nav.favorites, <IconHeart />),
      page('/about', dict.nav.about, <IconDoc />),
      ...(role === 'guest'
        ? [page('/auth', dict.nav.signIn, <IconUser />)]
        : [page('/profile', dict.nav.profile, <IconUser />), page('/profile/settings', 'Настройки', <IconGear />)]),
    ]
    const actions: Row[] = [
      ...(role === 'seller'
        ? [
            { id: 'new-order', group: t.actions, label: t.newOrder, icon: <IconPlus />, run: go('/dashboard/orders?new=1') },
            { id: 'new-work', group: t.actions, label: t.newWork, icon: <IconPlus />, run: go('/dashboard/products/new') },
          ]
        : []),
      {
        id: 'theme',
        group: t.actions,
        label: resolveTheme(readChoice()) === 'dark' ? dict.theme.toLight : dict.theme.toDark,
        icon: <IconMoon />,
        run: () => {
          chooseTheme(resolveTheme(readChoice()) === 'dark' ? 'light' : 'dark')
          close()
        },
      },
      {
        id: 'lang',
        group: t.actions,
        label: code === 'uz' ? 'Русский язык' : "O'zbek tili",
        icon: <IconGlobe />,
        run: () => {
          choose(code === 'uz' ? 'ru' : 'uz')
          close()
        },
      },
    ]
    if (!query) return [...actions.filter((a) => a.id.startsWith('new')), ...pages, ...actions.filter((a) => !a.id.startsWith('new'))]

    const low = query.toLowerCase()
    const named = [...actions, ...pages].filter((r) => r.label.toLowerCase().includes(low))
    const data = query.length >= 2 ? found?.data : undefined
    return [
      ...(data?.orders ?? []).map((o) => ({ id: `o${o.id}`, group: t.orders, label: o.title ?? o.name, note: o.title ? o.name : undefined, icon: <IconOrders />, run: go(`/dashboard/orders?open=${o.id}`) })),
      ...(data?.clients ?? []).map((c) => ({ id: `c${c.id}`, group: t.clients, label: c.name, note: formatPhone(c.phone), icon: <IconUser />, run: go(`/dashboard/clients?q=${encodeURIComponent(c.name)}`) })),
      ...named,
      ...(data?.products ?? []).map((p) => ({ id: `p${p.id}`, group: t.products, label: p.title, note: priceIn(dict, p.price, p.price_from, p.price_unit), image: p.image, icon: <IconPhotos />, run: go(`/product/${p.id}`) })),
      ...(data?.companies ?? []).map((c) => ({ id: `m${c.id}`, group: t.masters, label: c.name, note: districtIn(dict, c.district), icon: <IconStore />, run: go(role === 'admin' ? `/admin/company/${c.id}` : `/company/${c.slug ?? c.id}`) })),
      { id: 'catalog', group: t.inCatalog, label: query, icon: <IconSearch />, run: go(`/catalog?q=${encodeURIComponent(query)}`) },
    ]
  }, [query, found, role, dict, t, code, choose, close, router])

  const current = Math.min(at, rows.length - 1)

  useEffect(() => {
    list.current?.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest' })
  }, [current])

  return (
    <>
      <div className="flex items-center gap-3 border-b border-line/70 px-5">
        <IconSearch className="size-5 shrink-0 text-text-muted" />
        <input
          autoFocus
          type="text"
          role="combobox"
          aria-expanded
          aria-controls="palette-list"
          aria-activedescendant={rows[current] ? `pal-${rows[current].id}` : undefined}
          aria-label={t.placeholder}
          placeholder={t.placeholder}
          value={q}
          enterKeyHint="go"
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => {
            setQ(e.target.value)
            setAt(0)
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault()
              setAt((current + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length)
            }
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
              e.preventDefault()
              rows[current]?.run()
            }
          }}
          className="min-h-16 min-w-0 flex-1 bg-transparent text-xl outline-none placeholder:text-text-muted"
        />
        {waiting && <span aria-hidden className="size-4 shrink-0 animate-spin rounded-full border-2 border-text-muted border-r-transparent" />}
        <button type="button" onClick={close} className="press kbd h-8! px-3! rounded-full!">Esc</button>
      </div>

      <div ref={list} id="palette-list" role="listbox" aria-label={t.open} className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        {rows.map((row, i) => (
          <div key={row.id} role="presentation">
            {row.group !== rows[i - 1]?.group && (
              <div role="presentation" className="px-4 pb-1 pt-3 text-[0.9375rem] font-semibold text-text-muted">{row.group}</div>
            )}
            <button
              type="button"
              role="option"
              id={`pal-${row.id}`}
              tabIndex={-1}
              aria-selected={i === current}
              data-active={i === current || undefined}
              onMouseMove={() => i !== current && setAt(i)}
              onClick={row.run}
              className="menu-item min-h-12! px-4!"
            >
              {row.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={row.image} alt="" className="size-9 shrink-0 rounded-lg object-cover" />
              ) : (
                <span className="text-text-muted">{row.icon}</span>
              )}
              <span className="min-w-0 flex-1 truncate">{row.label}</span>
              {row.note && <span className="num shrink-0 truncate font-normal text-text-muted">{row.note}</span>}
              {i === current && <IconArrow className="size-4 shrink-0 text-link" />}
            </button>
          </div>
        ))}
      </div>
      <div className="hidden border-t border-line/70 px-6 py-2.5 text-[0.9375rem] text-text-muted md:block">{t.hint}</div>
    </>
  )
}
