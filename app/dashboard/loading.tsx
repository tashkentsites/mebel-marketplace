import { RowsSkeleton, Skeleton } from '@/components/ui/states'

/** Пока раздел грузится: заголовок и строки на своих местах, чтобы экран не прыгал. */
export default function Loading() {
  return (
    <>
      <Skeleton className="mb-7 h-11 w-56 rounded-full" />
      <RowsSkeleton />
    </>
  )
}
