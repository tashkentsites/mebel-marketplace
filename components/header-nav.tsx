'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { LiquidTabs, type TabItem } from '@/components/liquid-tabs'
import { useDict } from '@/components/locale-provider'

const NAV: (Omit<TabItem, 'label'> & {
  key: 'catalog' | 'custom' | 'masters' | 'about'
  match: (path: string, custom: boolean) => boolean
})[] = [
  { href: '/catalog', key: 'catalog', match: (p, custom) => (p.startsWith('/catalog') && !custom) || p.startsWith('/product') },
  { href: '/catalog?type=custom_order', key: 'custom', match: (p, custom) => p.startsWith('/catalog') && custom },
  { href: '/companies', key: 'masters', match: (p) => p.startsWith('/companies') || p.startsWith('/company') },
  { href: '/about', key: 'about', match: (p) => p.startsWith('/about') },
]

/** Меню витрины в шапке на компьютере. */
export function HeaderNav() {
  const dict = useDict()
  const pathname = usePathname()
  const custom = useSearchParams().get('type') === 'custom_order'

  return (
    <nav aria-label="Mebel" className="hidden lg:block">
      <LiquidTabs
        items={NAV.map((item) => ({ href: item.href, label: dict.nav[item.key] }))}
        activeIndex={NAV.findIndex((item) => item.match(pathname, custom))}
      />
    </nav>
  )
}
