import type { ReactNode } from 'react'

/** Пустой экран: что здесь будет и какой шаг сделать. */
export function EmptyState({
  title,
  text,
  picture,
  children,
  className = '',
}: {
  title: string
  text?: ReactNode
  picture?: ReactNode
  /** Кнопка следующего шага */
  children?: ReactNode
  className?: string
}) {
  return (
    <div className={`surface flex flex-col items-center px-6 py-12 text-center ${className}`}>
      {picture}
      <h2 className="display text-2xl text-text">{title}</h2>
      {text && <p className="mt-2 max-w-md text-text-muted">{text}</p>}
      {children && <div className="mt-6 flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  )
}

/** Серая заготовка. Размер задаётся классами: h-5 w-40 */
export function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden className={`skeleton ${className}`} />
}

/** Заготовка строк списка на время загрузки */
export function RowsSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="surface rows" role="status" aria-label="Загружаем">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="row">
          <Skeleton className="size-11 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-2/5" />
            <Skeleton className="h-3.5 w-3/5" />
          </div>
          <Skeleton className="h-9 w-24 rounded-full" />
        </div>
      ))}
    </div>
  )
}

/** Заголовок экрана кабинета: название, пояснение и действия справа */
export function ScreenTitle({
  title,
  text,
  children,
}: {
  title: ReactNode
  text?: ReactNode
  children?: ReactNode
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h1 className="display text-4xl text-text sm:text-[2.75rem]">{title}</h1>
        {text && <p className="mt-2 max-w-2xl text-text-muted">{text}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  )
}
