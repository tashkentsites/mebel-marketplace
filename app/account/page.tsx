import Link from 'next/link'
import { redirect } from 'next/navigation'
import { signOut } from '@/app/auth/actions'
import { RoleSwitcher } from '@/components/role-switcher'
import { EmptyState, ScreenTitle } from '@/components/ui/states'
import { IconPhone } from '@/components/ui-icons'
import { PhoneReveal } from '@/components/phone-reveal'
import { ORDER_STATUSES, STATUS_STYLES, type OrderStatus } from '@/lib/orders'
import { createClient } from '@/lib/supabase/server'
import { requireUser } from '@/lib/session'

export const metadata = { title: 'Мои заявки' }

type Row = {
  id: number
  status: OrderStatus
  title: string | null
  comment: string | null
  created_at: string
  companies: { id: number; name: string; slug: string | null; has_phone: boolean } | null
}

export default async function AccountPage() {
  const supabase = await createClient()

  const user = await requireUser('/auth?role=buyer&next=/account')

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, role, onboarded')
    .eq('id', user.id)
    .maybeSingle()

  if (profile && !profile.onboarded) redirect('/welcome?next=/account')

  // Мастера ведём в его кабинет — там другой набор дел.
  if (profile?.role === 'seller') redirect('/dashboard')

  const { data } = await supabase
    .from('orders')
    .select('id, status, title, comment, created_at, companies (id, name, slug, has_phone)')
    .order('created_at', { ascending: false })
    .limit(100)

  const orders = (data ?? []) as unknown as Row[]

  return (
    <div className="page max-w-4xl! py-6 sm:py-10">
      <ScreenTitle title="Мои заявки" text={profile?.full_name}>
        {profile?.role === 'admin' && <RoleSwitcher current="/account" />}
        <Link href="/favorites" prefetch={false} className="btn btn-glass">Любимое</Link>
        <form action={signOut}>
          <button type="submit" className="btn btn-quiet">Выйти</button>
        </form>
      </ScreenTitle>

      {orders.length === 0 ? (
        <EmptyState title="Заявок пока нет" text="Найдите мебель и напишите мастеру. Здесь будет видно, кому вы писали и на каком этапе заказ.">
          <Link href="/catalog" prefetch={false} className="btn btn-primary">Смотреть каталог</Link>
        </EmptyState>
      ) : (
        <ul className="surface rows">
          {orders.map((order) => (
            <li key={order.id} className="p-5 sm:px-6">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                <div className="min-w-0 flex-1 basis-56">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="text-lg font-semibold text-text">{order.title ?? 'Заявка'}</span>
                    <span className={`badge ${STATUS_STYLES[order.status] ?? ''}`}>{ORDER_STATUSES[order.status] ?? order.status}</span>
                  </div>
                  <div className="mt-0.5 text-text-muted">
                    {order.companies && (
                      <Link href={`/company/${order.companies.slug ?? order.companies.id}`} prefetch={false} className="link">{order.companies.name}</Link>
                    )}
                    {order.companies && ', '}
                    {new Date(order.created_at).toLocaleDateString('ru-RU', { timeZone: 'Asia/Tashkent' })}
                  </div>
                </div>
                {order.companies?.has_phone && (
                  <PhoneReveal
                    companyId={order.companies.id}
                    labelShow="Показать номер"
                    labelMissing="Номер недоступен"
                    className="btn btn-glass num"
                    icon={<IconPhone />}
                  />
                )}
              </div>
              {order.comment && <p className="mt-2 max-w-prose whitespace-pre-line text-text-muted">{order.comment}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
