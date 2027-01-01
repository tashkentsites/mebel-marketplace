import { getSellerContext } from '@/lib/session'

/** Кабинет мастера. Меню рисует общая рамка, здесь только то, что важно знать на любом экране. */
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { company } = await getSellerContext()

  return (
    <>
      {company?.status === 'pending' && (
        <p className="note note-process mb-6">Мастерская на проверке. Обычно это занимает до одного дня, потом она появится в каталоге.</p>
      )}
      {company?.status === 'blocked' && (
        <p className="note note-error mb-6">
          <b>Мастерская скрыта из каталога.</b>{' '}
          {company.moderation_note ? `Причина: ${company.moderation_note}. ` : ''}
          Поправьте профиль и напишите в поддержку, вас вернут.
        </p>
      )}
      {children}
    </>
  )
}
