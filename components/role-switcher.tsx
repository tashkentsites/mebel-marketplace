import Link from 'next/link'

const AREAS = [
  { href: '/admin', label: 'Площадка' },
  { href: '/dashboard', label: 'Кабинет мастера' },
  { href: '/account', label: 'Мои заявки' },
]

/**
 * Переключатель для администратора. Аккаунт один и умеет всё:
 * управлять площадкой, вести свою мастерскую и оставлять заявки как покупатель.
 * Показывается только администратору — остальным переключать нечего.
 */
export function RoleSwitcher({ current }: { current: '/admin' | '/dashboard' | '/account' }) {
  return (
    <div className="segmented">
      {AREAS.map((area) => {
        const active = area.href === current
        return (
          <Link
            key={area.href}
            href={area.href}
            prefetch={false}
            aria-current={active ? 'page' : undefined}
          >
            {area.label}
          </Link>
        )
      })}
    </div>
  )
}
