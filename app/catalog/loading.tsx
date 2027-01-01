import { CardsSkeleton } from '@/components/catalog/cards-skeleton'
import { Skeleton } from '@/components/ui/states'

/** Пока каталог грузится, видна его заготовка, а не пустота. */
export default function CatalogLoading() {
  return (
    <div className="page py-8 sm:py-12">
      <Skeleton className="h-12 w-72" />
      <div className="rail mt-6">
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-14 w-48 rounded-full!" />)}
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-[17rem_1fr]">
        <Skeleton className="h-112 rounded-3xl! max-lg:hidden" />
        <CardsSkeleton />
      </div>
    </div>
  )
}
