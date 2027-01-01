import { Suspense } from 'react'
import { requireAdmin } from '@/lib/session'
import { AdminNotice } from './notice'

/** Управление площадкой. Меню и счётчики рисует общая рамка, здесь только пропуск и ответы на действия. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin()

  return (
    <>
      <Suspense fallback={null}>
        <AdminNotice />
      </Suspense>
      {children}
    </>
  )
}
