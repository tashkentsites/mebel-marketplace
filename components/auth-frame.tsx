import type { ReactNode } from 'react'
import { FurniturePicture } from '@/components/furniture-picture'

/** Каркас входа: слева форма, справа на компьютере комната. */
export function AuthFrame({
  title,
  text,
  picture = 'bedroom-living',
  children,
}: {
  title: ReactNode
  text?: ReactNode
  picture?: string
  children: ReactNode
}) {
  return (
    <div className="page grid grid-cols-1 items-stretch gap-10 py-8 sm:py-12 lg:min-h-[calc(100dvh-var(--bar))] lg:grid-cols-[28rem_1fr] lg:gap-14">
      <div className="mx-auto w-full max-w-md self-center">
        <h1 className="display text-5xl text-text">{title}</h1>
        {text && <p className="mt-3 text-lg text-text-muted">{text}</p>}
        <div className="mt-7">{children}</div>
      </div>
      <div aria-hidden className="relative overflow-hidden rounded-4xl bg-sand max-lg:hidden">
        <FurniturePicture slug={picture} priority sizes="50vw" className="absolute inset-0 h-full w-full object-cover" />
      </div>
    </div>
  )
}
