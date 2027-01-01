'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { GlassTabs } from '@/components/glass-tabs'
import type { TabItem } from '@/components/liquid-tabs'
import { useDict } from '@/components/locale-provider'

/* Иконки одной толщины — набор должен читаться как один комплект */

function IconHome(active: boolean) {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill={active ? 'currentColor' : 'none'}
         strokeWidth={1.8} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3 10.5 12 3.5l9 7V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5Z" />
    </svg>
  )
}

function IconSearch(active: boolean) {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill="none" strokeWidth={active ? 2.4 : 1.8}
         stroke="currentColor" strokeLinecap="round" aria-hidden>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-4.2-4.2" />
    </svg>
  )
}

function IconMasters(active: boolean) {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill={active ? 'currentColor' : 'none'} strokeWidth={1.8}
         stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 19.5c0-3.2 2.7-5.2 6-5.2s6 2 6 5.2Z" />
      <path fill="none" d="M16.5 5.4a3 3 0 0 1 0 5.6M18 14.6c1.9.7 3 2.5 3 4.9" />
    </svg>
  )
}

function IconWorks(active: boolean) {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill={active ? 'currentColor' : 'none'} strokeWidth={1.8}
         stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3.5 9 12 4l8.5 5v8L12 21l-8.5-4V9Z" />
      <path d="M3.5 9 12 13.2 20.5 9M12 13.2V21" stroke={active ? 'var(--tab-cut)' : 'currentColor'} />
    </svg>
  )
}

function IconPanel(active: boolean) {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill={active ? 'currentColor' : 'none'} strokeWidth={1.8}
         stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5V12h8.5" stroke={active ? 'var(--tab-cut)' : 'currentColor'} />
    </svg>
  )
}

function IconProfile(active: boolean) {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill={active ? 'currentColor' : 'none'} strokeWidth={1.8}
         stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="8" r="3.6" />
      <path d="M4.5 20c0-3.6 3.3-6 7.5-6s7.5 2.4 7.5 6Z" />
    </svg>
  )
}

type TabKey =
  | 'home'
  | 'catalog'
  | 'masters'
  | 'profile'
  | 'overview'
  | 'orders'
  | 'portfolio'
  | 'approvals'
  | 'support'
  | 'favorites'

type Tab = Omit<TabItem, 'label'> & { key: TabKey; match: (path: string) => boolean }

function IconHeart(active: boolean) {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill={active ? 'currentColor' : 'none'}
         strokeWidth={1.8} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 20s-7.5-4.7-7.5-9.4A4.1 4.1 0 0 1 12 7.6a4.1 4.1 0 0 1 7.5 3C19.5 15.3 12 20 12 20Z" />
    </svg>
  )
}

function IconChart(active: boolean) {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill="none" strokeWidth={active ? 2.4 : 1.8}
         stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 19.5h16" />
      <path d="M7 16v-5M12 16V7M17 16v-3" />
    </svg>
  )
}

function IconOrders(active: boolean) {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill={active ? 'currentColor' : 'none'} strokeWidth={1.8}
         stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="4" y="3.5" width="16" height="17" rx="3" />
      <path d="M8 9h8M8 13h8M8 17h4" stroke={active ? 'var(--tab-cut)' : 'currentColor'} />
    </svg>
  )
}

function IconCheck(active: boolean) {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill="none" strokeWidth={active ? 2.6 : 2}
         stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 12.5 9.5 18 20 6.5" />
    </svg>
  )
}

function IconChat(active: boolean) {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill={active ? 'currentColor' : 'none'} strokeWidth={1.8}
         stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M6.5 4.5h11A2.5 2.5 0 0 1 20 7v7a2.5 2.5 0 0 1-2.5 2.5H11L6.5 20v-3.5A2.5 2.5 0 0 1 4 14V7a2.5 2.5 0 0 1 2.5-2.5Z" />
      <path d="M8 9h8M8 12.3h5" stroke={active ? 'var(--tab-cut)' : 'currentColor'} />
    </svg>
  )
}

const HOME: Tab = { href: '/', key: 'home', icon: IconHome, match: (p) => p === '/' }
const CATALOG: Tab = {
  href: '/catalog',
  key: 'catalog',
  icon: IconSearch,
  match: (p) => p.startsWith('/catalog') || p.startsWith('/product'),
}
const MASTERS: Tab = {
  href: '/companies',
  key: 'masters',
  icon: IconMasters,
  match: (p) => p.startsWith('/companies') || p.startsWith('/company'),
}
const FAVORITES: Tab = {
  href: '/favorites',
  key: 'favorites',
  icon: IconHeart,
  match: (p) => p.startsWith('/favorites'),
}
const PROFILE: Tab = {
  href: '/profile',
  key: 'profile',
  icon: IconProfile,
  match: (p) => p.startsWith('/profile') || p.startsWith('/account') || p.startsWith('/auth'),
}

/*
 * У каждого своё меню, и в нём только то, чем он пользуется каждый день.
 * Гость и покупатель смотрят и ищут. Мастер работает: заказы, портфолио,
 * цифры. Администратор разбирает очередь и следит за площадкой.
 * Каталог нужен всем, он стоит отдельной круглой кнопкой справа.
 */
const SETS: Record<'guest' | 'buyer' | 'seller' | 'admin', Tab[]> = {
  guest: [HOME, MASTERS, FAVORITES, PROFILE],
  buyer: [HOME, MASTERS, FAVORITES, PROFILE],
  seller: [
    { href: '/dashboard', key: 'overview', icon: IconChart, match: (p) => p === '/dashboard' || p.startsWith('/dashboard/clients') || p.startsWith('/dashboard/promotion') },
    { href: '/dashboard/orders', key: 'orders', icon: IconOrders, match: (p) => p.startsWith('/dashboard/orders') },
    { href: '/dashboard/products', key: 'portfolio', icon: IconWorks, match: (p) => p.startsWith('/dashboard/products') },
    PROFILE,
  ],
  admin: [
    { href: '/admin', key: 'overview', icon: IconPanel, match: (p) => p === '/admin' || p.startsWith('/admin/company') || p.startsWith('/admin/users') || p.startsWith('/admin/news') },
    { href: '/admin/approvals', key: 'approvals', icon: IconCheck, match: (p) => p.startsWith('/admin/approvals') },
    // «Аккаунты» остались вкладкой в самой панели: туда заходят редко, а люди ждут ответа каждый день
    { href: '/admin/support', key: 'support', icon: IconChat, match: (p) => p.startsWith('/admin/support') },
    { ...PROFILE, match: (p) => p.startsWith('/profile') || p.startsWith('/account') || p.startsWith('/dashboard') },
  ],
}

/**
 * Нижнее меню: стеклянная плашка над страницей и круглая кнопка каталога
 * рядом. Само стекло и движение — в components/glass-tabs.tsx.
 * Меню есть на каждой странице, поэтому выход из любого раздела всегда рядом.
 */
export function TabBar({
  role = 'guest',
  newOrders = 0,
  pending = 0,
  openTickets = 0,
}: {
  role?: 'guest' | 'buyer' | 'seller' | 'admin'
  /** Новые заказы мастера */
  newOrders?: number
  /** Мастерские, ждущие решения администратора */
  pending?: number
  /** Люди, ждущие ответа администратора */
  openTickets?: number
}) {
  const dict = useDict()
  const pathname = usePathname()
  useSearchParams() // держим компонент в Suspense-границе вместе с навигацией

  // На ознакомительной странице человек ещё не внутри приложения, и меню
  // спорит с кнопками «Войти» и «Стать мастером». Внутри Telegram у окна
  // своя навигация, наша вторая только мешает.
  if (pathname.startsWith('/about') || pathname.startsWith('/tg')) return null

  const tabs = SETS[role]

  // Цифры на значках — чтобы не заходить в раздел просто «посмотреть, нет ли нового»
  const badges: Partial<Record<TabKey, number>> = { orders: newOrders, approvals: pending, support: openTickets }

  return (
    <GlassTabs
      // Вошёл или вышел — набор кнопок другой, собираем меню заново
      key={role}
      label={dict.nav.home}
      items={tabs.map((tab) => ({ ...tab, label: dict.nav[tab.key], badge: badges[tab.key] }))}
      activeIndex={tabs.findIndex((tab) => tab.match(pathname))}
      pathname={pathname}
      search={{ href: CATALOG.href, label: dict.nav.catalog, active: CATALOG.match(pathname), icon: IconSearch }}
    />
  )
}
