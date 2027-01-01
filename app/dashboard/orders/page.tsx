import { NoCompany } from '@/app/dashboard/no-company'
import { ORDER_STATUSES, type OrderStatus } from '@/lib/orders'
import { getSellerContext } from '@/lib/session'
import type { OrderWithClient } from '@/lib/types'
import { OrdersView } from './orders-view'

export const metadata = { title: 'Заказы' }

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; open?: string; new?: string }>
}) {
  const { status, open, new: startNew } = await searchParams
  const { supabase, company } = await getSellerContext()
  if (!company) return <NoCompany title="Заказы" text="Заявки приходят на страницу мастерской. Сначала создайте её." />

  const { data } = await supabase
    .from('orders')
    .select('*, clients (id, full_name, phone), products (id, title)')
    .eq('company_id', company.id)
    .order('created_at', { ascending: false })
    .limit(200)

  return (
    <OrdersView
      // Пришли из быстрого поиска к другому заказу: открываем его карточку
      key={`${open}-${startNew}-${status}`}
      orders={(data ?? []) as unknown as OrderWithClient[]}
      now={new Date().getTime()}
      openId={Number(open) || undefined}
      startNew={Boolean(startNew)}
      startStatus={status && status in ORDER_STATUSES ? (status as OrderStatus) : undefined}
    />
  )
}
