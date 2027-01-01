import { Skeleton } from '@/components/ui/states'

/** Заготовка сетки карточек: те же пропорции, что у настоящих, страница не прыгает */
export function CardsSkeleton({ count = 8, className = 'sm:grid-cols-3' }: { count?: number; className?: string }) {
  return (
    <div role="status" aria-label="Загружаем" className={`grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 ${className}`}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i}>
          <Skeleton className="aspect-4/5 rounded-[22px]! sm:aspect-square" />
          <Skeleton className="mt-3 h-6 w-3/5" />
          <Skeleton className="mt-2 h-4 w-4/5" />
        </div>
      ))}
    </div>
  )
}
