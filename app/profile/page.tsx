import { signOut } from '@/app/auth/actions'
import { SettingsGroup, SettingsRow } from '@/components/settings-list'
import {
  IconChart,
  IconCheck,
  IconDoc,
  IconExit,
  IconGear,
  IconHeart,
  IconHelp,
  IconNews,
  IconOrders,
  IconPanel,
  IconPhotos,
  IconRequests,
  IconRocket,
  IconShield,
  IconStar,
  IconStore,
  IconUser,
  IconUsers,
} from '@/components/ui-icons'
import { formatPhone } from '@/lib/constants'
import { createClient } from '@/lib/supabase/server'
import { requireUser } from '@/lib/session'

export const metadata = { title: 'Профиль' }

/**
 * Профиль — оглавление приложения. Список понятных пунктов: нажал —
 * открылся отдельный экран. Так устроены все приложения, которыми
 * человек пользуется каждый день, и учить тут нечего.
 */
export default async function ProfilePage() {
  const supabase = await createClient()

  const user = await requireUser('/auth?next=/profile')

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, phone, role')
    .eq('id', user.id)
    .maybeSingle()

  const role = profile?.role ?? 'buyer'
  const isMaster = role === 'seller' || role === 'admin'

  // Мастеру показываем его дела с живыми цифрами, чтобы не заходить наугад
  let company: { id: number; name: string; status: string } | null = null
  let newOrders = 0
  let works = 0

  if (isMaster) {
    const { data } = await supabase
      .from('companies')
      .select('id, name, status')
      .eq('owner_user_id', user.id)
      .maybeSingle()
    company = data

    if (company) {
      const [orders, products] = await Promise.all([
        supabase
          .from('orders')
          .select('id', { count: 'exact', head: true })
          .eq('company_id', company.id)
          .eq('status', 'new'),
        supabase
          .from('products')
          .select('id', { count: 'exact', head: true })
          .eq('company_id', company.id),
      ])
      newOrders = orders.count ?? 0
      works = products.count ?? 0
    }
  }

  // Администратору — что ждёт решения, прямо в профиле
  let queue = 0
  let tickets = 0
  if (role === 'admin') {
    const count = { count: 'exact', head: true } as const
    const [shops, products, open] = await Promise.all([
      supabase.from('companies').select('id', count).eq('status', 'pending'),
      supabase.from('products').select('id', count).eq('status', 'pending'),
      supabase.from('support_tickets').select('id', count).eq('status', 'open'),
    ])
    queue = (shops.count ?? 0) + (products.count ?? 0)
    tickets = open.count ?? 0
  }

  const statusLabel =
    company?.status === 'active'
      ? 'В каталоге'
      : company?.status === 'blocked'
        ? 'Скрыта'
        : company
          ? 'На проверке'
          : 'Не заполнена'

  return (
    <div className="page max-w-3xl! py-6 sm:py-10">
      <div className="flex items-center gap-4">
        <span className="avatar display size-18 text-3xl">{(profile?.full_name ?? user.email ?? 'М').charAt(0).toUpperCase()}</span>
        <div className="min-w-0">
          <h1 className="display flex flex-wrap items-center gap-x-3 gap-y-1 text-4xl text-text">
            {profile?.full_name ?? 'Без имени'}
            {role === 'admin' && <span className="badge badge-accent font-sans">Администратор</span>}
          </h1>
          <div className="num mt-1 truncate text-text-muted">{profile?.phone ? formatPhone(profile.phone) : user.email}</div>
        </div>
      </div>

      {/* Управление площадкой */}
      {role === 'admin' && (
        <SettingsGroup title="Площадка">
          <SettingsRow href="/admin" icon={<IconPanel />} label="Сводка" />
          <SettingsRow href="/admin/approvals" icon={<IconCheck />} label="Проверка" badge={queue} />
          <SettingsRow href="/admin/support" icon={<IconRequests />} label="Поддержка" badge={tickets} />
          <SettingsRow href="/admin/companies" icon={<IconStore />} label="Мастерские" />
          <SettingsRow href="/admin/works" icon={<IconPhotos />} label="Работы" />
          <SettingsRow href="/admin/reviews" icon={<IconStar />} label="Отзывы" />
          <SettingsRow href="/admin/users" icon={<IconUsers />} label="Аккаунты" />
          <SettingsRow href="/admin/news" icon={<IconNews />} label="Написать новость" />
        </SettingsGroup>
      )}

      {/* Дела мастера. У администратора без мастерской их нет, лишнего не показываем */}
      {isMaster && (role === 'seller' || company) && (
        <SettingsGroup title="Моё дело">
          <SettingsRow
            href="/profile/company"
            icon={<IconStore />}
            label="Моя мастерская"
            value={statusLabel}
          />
          <SettingsRow
            href="/dashboard/products"
            icon={<IconPhotos />}
            label="Мои работы"
            value={works > 0 ? String(works) : undefined}
          />
          <SettingsRow
            href="/dashboard/orders"
            icon={<IconOrders />}
            label="Заказы"
            badge={newOrders}
          />
          <SettingsRow href="/dashboard" icon={<IconChart />} label="Сегодня" />
          <SettingsRow href="/dashboard/clients" icon={<IconUsers />} label="Клиенты" />
          <SettingsRow href="/dashboard/promotion" icon={<IconRocket />} label="Продвижение" />
        </SettingsGroup>
      )}

      {/* Покупателю — его заявки и приглашение стать мастером */}
      {!isMaster && (
        <SettingsGroup>
          <SettingsRow href="/account" icon={<IconRequests />} label="Мои заявки" />
          <SettingsRow href="/favorites" icon={<IconHeart />} label="Любимое" />
          <SettingsRow href="/profile/company" icon={<IconStore />} label="Стать мастером" />
        </SettingsGroup>
      )}

      <SettingsGroup>
        <SettingsRow href="/profile/edit" icon={<IconUser />} label="Личные данные" />
        <SettingsRow href="/profile/settings" icon={<IconGear />} label="Настройки" />
      </SettingsGroup>

      <SettingsGroup>
        <SettingsRow href="/news" icon={<IconNews />} label="Новости" />
        <SettingsRow href="/terms" icon={<IconDoc />} label="Условия" />
        <SettingsRow href="/privacy" icon={<IconShield />} label="Конфиденциальность" />
        <SettingsRow href="/profile/help" icon={<IconHelp />} label="Помощь и связь" />
      </SettingsGroup>

      <form action={signOut} className="mt-6">
        <button type="submit" className="btn btn-glass btn-lg w-full"><IconExit />Выйти</button>
      </form>
    </div>
  )
}
