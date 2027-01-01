import Link from 'next/link'
import { ScreenTitle } from '@/components/ui/states'
import { createClient, currentUser } from '@/lib/supabase/server'
import { SupportChat } from './support-chat'

export const metadata = { title: 'Поддержка' }

/**
 * Поддержка: помощник отвечает сразу, администратор — если не справился.
 * Открыта и гостям: чаще всего за помощью идёт тот, кто не может войти.
 */
export default async function SupportPage() {
  const user = await currentUser()

  // Администратор попадает сюда, когда ищет чужие вопросы: показываем дорогу
  let isAdmin = false
  if (user) {
    const supabase = await createClient()
    const { data } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
    isAdmin = data?.role === 'admin'
  }

  return (
    <div className="page max-w-3xl! py-6 sm:py-10">
      <ScreenTitle title="Поддержка" text="Помощник знает, как устроен сайт, и отвечает сразу. Не справится, позовёте администратора: он ответит прямо здесь и увидит всю переписку.">
        {isAdmin && <Link href="/admin/support" prefetch={false} className="btn btn-primary">Переписка людей</Link>}
      </ScreenTitle>

      <div>
        <SupportChat signedInContact={user?.email ?? null} />
      </div>

      <p className="hint mt-4">
        Мы никогда не просим пароль, код из СМС и номер карты, ни здесь, ни в Telegram.
      </p>
    </div>
  )
}
