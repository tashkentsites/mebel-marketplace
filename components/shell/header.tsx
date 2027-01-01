import Link from 'next/link'
import { Suspense } from 'react'
import { HeaderNav } from '@/components/header-nav'
import { LanguageSwitcher } from '@/components/language-switcher'
import { Logo } from '@/components/logo'
import { ThemeToggle } from '@/components/theme-toggle'
import { IconHeart, IconUser } from '@/components/ui-icons'
import type { Dict } from '@/lib/i18n'
import type { Theme } from '@/lib/theme'
import type { Counts, Role } from '@/lib/workspace'
import { SearchButton } from './search-button'

/** Шапка витрины: стеклянная пилюля, которая висит над страницей. */
export function Header({ dict, role, theme, counts }: { dict: Dict; role: Role; theme: Theme; counts: Counts }) {
  const work =
    role === 'admin'
      ? { href: '/admin', label: dict.nav.control, count: counts.pending + counts.openTickets }
      : role === 'seller'
        ? { href: '/dashboard', label: dict.nav.cabinet, count: counts.newOrders }
        : null

  return (
    <header className="sticky top-0 z-40 px-2 pt-2 sm:px-4 sm:pt-3">
      <div className="glass mx-auto flex h-14 max-w-[76rem] items-center gap-1 rounded-full! pl-5 pr-1.5 sm:h-15 sm:pl-6">
        <Link href="/" aria-label={dict.nav.home} className="press hover:scale-105 mr-2 flex h-11 shrink-0 items-center rounded-full lg:mr-5">
          <Logo className="h-5 min-[380px]:h-6 sm:h-7" />
        </Link>

        <Suspense fallback={null}>
          <HeaderNav />
        </Suspense>

        <div className="ml-auto flex items-center gap-0.5">
          <SearchButton wide className="mr-1 hidden w-44 lg:flex" />
          <SearchButton className="lg:hidden" />
          <LanguageSwitcher />
          <ThemeToggle initial={theme} />
          <Link href="/favorites" prefetch={false} aria-label={dict.nav.favorites} className="btn btn-quiet btn-icon max-lg:hidden!">
            <IconHeart />
          </Link>

          {role === 'guest' ? (
            <Link href="/auth" prefetch={false} className="btn btn-primary ml-1 px-5! max-sm:min-h-11!">
              {dict.nav.signIn}
            </Link>
          ) : (
            <>
              <Link href="/profile" prefetch={false} aria-label={dict.nav.profile} className="btn btn-quiet btn-icon max-lg:hidden!">
                <IconUser />
              </Link>
              {/* На телефоне «Управление» уже есть в нижнем меню, а в шапку длинное слово не влезает */}
              {work && (
                <Link href={work.href} prefetch={false} className={`btn btn-primary ml-1 px-5! ${role === 'admin' ? 'max-sm:hidden!' : ''}`}>
                  {work.label}
                  {work.count > 0 && <span className="count bg-white! text-[#21409a]! max-sm:hidden">{work.count}</span>}
                </Link>
              )}
            </>
          )}
        </div>
      </div>
    </header>
  )
}
