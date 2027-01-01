'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut } from '@/app/auth/actions'
import { Logo } from '@/components/logo'
import {
  IconChart, IconCheck, IconExit, IconHome, IconNews, IconOrders, IconPhotos, IconRequests, IconRocket, IconStar,
  IconStore, IconUser, IconUsers,
} from '@/components/ui-icons'
import { isWorkspace, type Counts, type Role } from '@/lib/workspace'
import { SearchButton } from './search-button'

type Item = { href: string; label: string; icon: React.ReactNode; count?: keyof Counts; exact?: boolean }

const MASTER: Item[] = [
  { href: '/dashboard', label: 'Сегодня', icon: <IconChart />, exact: true },
  { href: '/dashboard/orders', label: 'Заказы', icon: <IconOrders />, count: 'newOrders' },
  { href: '/dashboard/clients', label: 'Клиенты', icon: <IconUsers /> },
  { href: '/dashboard/products', label: 'Мои работы', icon: <IconPhotos /> },
  { href: '/dashboard/promotion', label: 'Продвижение', icon: <IconRocket /> },
]
const ADMIN: Item[] = [
  { href: '/admin', label: 'Сводка', icon: <IconChart />, exact: true },
  { href: '/admin/approvals', label: 'Проверка', icon: <IconCheck />, count: 'pending' },
  { href: '/admin/support', label: 'Поддержка', icon: <IconRequests />, count: 'openTickets' },
  { href: '/admin/companies', label: 'Мастерские', icon: <IconStore /> },
  { href: '/admin/works', label: 'Работы', icon: <IconPhotos /> },
  { href: '/admin/reviews', label: 'Отзывы', icon: <IconStar /> },
  { href: '/admin/users', label: 'Аккаунты', icon: <IconUsers /> },
  { href: '/admin/news', label: 'Новости', icon: <IconNews /> },
]

function RailLink({ item, active, count = 0 }: { item: Item; active: boolean; count?: number }) {
  return (
    <Link
      href={item.href}
      prefetch={false}
      aria-current={active ? 'page' : undefined}
      className={`drop flex min-h-11 items-center gap-3 rounded-full px-4 font-semibold ${
        active
          ? 'bg-accent-soft text-link shadow-[inset_0_1px_0_var(--glass-rim),inset_0_0_0_1px_var(--glass-edge)]'
          : 'text-text-muted hover:text-text'
      }`}
    >
      {item.icon}
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
      {count > 0 && <span className="count">{count > 99 ? '99+' : count}</span>}
    </Link>
  )
}

/** Выбранный раздел всегда виден, даже если полоса длиннее экрана */
function showChip(el: HTMLAnchorElement | null) {
  const rail = el?.parentElement
  if (el && rail) rail.scrollLeft = el.offsetLeft - (rail.clientWidth - el.offsetWidth) / 2
}

/**
 * Рамка рабочего места. На компьютере слева стеклянная колонка разделов,
 * на телефоне сверху строка с поиском, а разделы лежат в нижнем меню.
 * На остальных страницах рамки нет, остаётся один main.
 */
export function WorkspaceFrame({ role, counts, children }: { role: Role; counts: Counts; children: React.ReactNode }) {
  const pathname = usePathname()
  const work = isWorkspace(pathname)
  const admin = pathname.startsWith('/admin')
  const items = admin ? ADMIN : MASTER

  const active = (item: Item) => {
    if (item.exact) return pathname === item.href
    if (item.href === '/admin/companies' && pathname.startsWith('/admin/company/')) return true
    return pathname === item.href || pathname.startsWith(`${item.href}/`)
  }

  return (
    <div className={work ? 'mx-auto flex w-full max-w-[100rem] flex-1 gap-6 px-4 pb-32 sm:px-6 lg:pb-10 lg:pl-4' : 'flex flex-1 flex-col'}>
      {work && (
        <aside className="hidden w-60 shrink-0 lg:block">
          <div className="glass workspace-rail sticky top-4 flex h-[calc(100dvh-2rem)] flex-col gap-1 overflow-y-auto p-3">
            <Link href="/" prefetch={false} aria-label="На сайт" className="press hover:scale-105 mb-3 flex h-12 items-center rounded-full px-4">
              <Logo className="h-7" />
            </Link>
            <SearchButton wide className="mb-3 w-full" />
            <nav aria-label="Разделы" className="flex flex-col gap-1">
              {items.map((item) => (
                <RailLink key={item.href} item={item} active={active(item)} count={item.count && counts[item.count]} />
              ))}
            </nav>
            <nav aria-label="Ещё" className="mt-auto flex flex-col gap-1 pt-3">
              {role === 'admin' && (
                <RailLink
                  active={false}
                  item={admin
                    ? { href: '/dashboard', label: 'Кабинет мастера', icon: <IconStore /> }
                    : { href: '/admin', label: 'Управление', icon: <IconCheck /> }}
                />
              )}
              <RailLink active={false} item={{ href: '/', label: 'На сайт', icon: <IconHome /> }} />
              <RailLink active={false} item={{ href: '/profile', label: 'Профиль', icon: <IconUser /> }} />
              <form action={signOut}>
                <button type="submit" className="drop flex min-h-11 w-full items-center gap-3 rounded-full px-4 font-semibold text-text-muted hover:text-text">
                  <IconExit />
                  Выйти
                </button>
              </form>
            </nav>
          </div>
        </aside>
      )}

      <main className={work ? 'min-w-0 flex-1 pt-3 lg:pt-8' : 'animate-page flex-1'}>
        {work && (
          <div className="mb-4 flex items-center justify-between lg:hidden">
            <Link href="/" prefetch={false} aria-label="На сайт" className="press flex h-11 items-center">
              <Logo className="h-7" />
            </Link>
            <SearchButton />
          </div>
        )}
        {/* Разделов больше, чем влезает в нижнее меню: остальные — фишками сверху */}
        {work && (
          <nav aria-label="Разделы" className="rail -mx-4 mb-5 px-4 sm:-mx-6 sm:px-6 lg:hidden">
            {items.map((item) => (
              <Link key={item.href} href={item.href} prefetch={false} ref={active(item) ? showChip : undefined} className="chip" aria-current={active(item) ? 'page' : undefined}>
                {item.label}
                {item.count && counts[item.count] > 0 ? <span className={`count ${active(item) ? 'bg-white! text-[#21409a]!' : ''}`}>{counts[item.count]}</span> : null}
              </Link>
            ))}
          </nav>
        )}
        {children}
      </main>
    </div>
  )
}
