import Link from 'next/link'
import { EmptyState, ScreenTitle } from '@/components/ui/states'

/** Мастерской ещё нет: на любом экране кабинета ведём к её заполнению. */
export function NoCompany({ title, text }: { title: string; text: string }) {
  return (
    <>
      <ScreenTitle title={title} />
      <EmptyState title="Начнём с мастерской" text={text}>
        <Link href="/profile/company" prefetch={false} className="btn btn-primary btn-lg">Заполнить профиль</Link>
      </EmptyState>
    </>
  )
}
