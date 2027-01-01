import Link from 'next/link'
import { IconBack, IconChevron } from '@/components/ui-icons'

/**
 * Список настроек как в приложениях: пункты собраны в карточки,
 * у каждого значок слева, значение и стрелка справа. Нажал — открылся
 * отдельный экран. Ничего не прячется в выпадашках.
 */
export function SettingsGroup({
  title,
  children,
}: {
  title?: string
  children: React.ReactNode
}) {
  return (
    <div className="mt-6">
      {title && (
        <div className="mb-2 px-1 font-semibold text-text-muted">
          {title}
        </div>
      )}
      <div className="surface rows overflow-hidden">{children}</div>
    </div>
  )
}

export function SettingsRow({
  href,
  icon,
  label,
  value,
  badge,
  danger = false,
}: {
  href: string
  icon: React.ReactNode
  label: string
  value?: string
  badge?: number
  danger?: boolean
}) {
  return (
    <Link
      href={href}
      className={`row min-h-14 ${
        danger ? 'text-status-error' : 'text-text'
      }`}
    >
      <span className={danger ? 'text-status-error' : 'text-text-muted'}>{icon}</span>

      <span className="min-w-0 flex-1 truncate">{label}</span>

      {badge !== undefined && badge > 0 && (
        <span className="count">
          {badge}
        </span>
      )}
      {value && <span className="shrink-0 text-[0.9375rem] text-text-muted">{value}</span>}

      <IconChevron className="size-4 shrink-0 text-text-muted" />
    </Link>
  )
}

/** Шапка внутреннего экрана: стрелка назад и название. */
export function ScreenHeader({ title, back = '/profile' }: { title: string; back?: string }) {
  return (
    <div className="mb-6 flex items-center gap-3">
      <Link href={back} prefetch={false} aria-label="Назад" className="btn btn-glass btn-icon"><IconBack /></Link>
      <h1 className="display min-w-0 text-4xl text-text">{title}</h1>
    </div>
  )
}
