import { requireAdmin } from '@/lib/session'
import { UsersView } from './users-view'

export const metadata = { title: 'Аккаунты' }

type AdminUser = {
  user_id: string
  email: string | null
  full_name: string | null
  phone: string | null
  role: string
  created_at: string
  last_sign_in_at: string | null
  banned_until: string | null
  company_id: number | null
  company_name: string | null
  company_status: string | null
  orders_count: number
  clients_count: number
}

const shortDate = (value: string) =>
  new Date(value).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', timeZone: 'Asia/Tashkent' })

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const { role } = await searchParams
  const { supabase, user: me } = await requireAdmin()

  const { data } = await supabase.rpc('admin_users')
  const now = new Date()

  return (
    <UsersView
      start={role ?? ''}
      users={((data ?? []) as AdminUser[]).map((u) => ({
        id: u.user_id,
        email: u.email,
        name: u.full_name,
        phone: u.phone,
        role: u.role,
        created: shortDate(u.created_at),
        lastSeen: u.last_sign_in_at && shortDate(u.last_sign_in_at),
        blocked: Boolean(u.banned_until && new Date(u.banned_until) > now),
        isMe: u.user_id === me.id,
        company: u.company_id
          ? { id: u.company_id, name: u.company_name ?? 'Мастерская', orders: u.orders_count, clients: u.clients_count }
          : null,
      }))}
    />
  )
}
