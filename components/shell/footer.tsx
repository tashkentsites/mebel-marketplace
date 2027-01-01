import Link from 'next/link'
import { Logo } from '@/components/logo'
import type { Dict } from '@/lib/i18n'

/** Подвал витрины. */
export function Footer({ dict }: { dict: Dict }) {
  const columns = [
    {
      title: dict.footer.buyers,
      links: [
        ['/catalog', dict.footer.catalog],
        ['/companies', dict.footer.allMasters],
        ['/auth?role=buyer', dict.footer.account],
        ['/favorites', dict.nav.favorites],
      ],
    },
    {
      title: dict.footer.masters,
      links: [
        ['/dashboard', dict.footer.postFurniture],
        ['/auth', dict.footer.sellerSignIn],
        ['/about', dict.nav.about],
      ],
    },
    {
      title: 'Mebel',
      links: [
        ['/news', dict.news.title],
        ['/support', dict.nav.support],
        ['/terms', dict.footer.terms],
        ['/privacy', dict.footer.privacy],
      ],
    },
  ]

  return (
    <footer className="mt-20 border-t border-line/70">
      {/* Запас снизу на телефоне: над страницей висит меню и закрыло бы последнюю строку */}
      <div className="page grid grid-cols-2 gap-x-8 gap-y-10 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-12 sm:grid-cols-[1.6fr_1fr_1fr_1fr] lg:pb-14">
        <div className="max-sm:col-span-2">
          <Logo className="h-8" />
          <p className="mt-4 max-w-xs text-text-muted">{dict.footer.about}</p>
          <p className="mt-6 text-text-muted">© {new Date().getFullYear()} Mebel, {dict.footer.city}</p>
        </div>
        {columns.map((column) => (
          <div key={column.title}>
            <div className="font-bold text-text">{column.title}</div>
            <ul className="mt-1.5">
              {column.links.map(([href, label]) => (
                <li key={href}>
                  <Link href={href} prefetch={false} className="inline-flex min-h-10 items-center text-text-muted transition-colors hover:text-link">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </footer>
  )
}
