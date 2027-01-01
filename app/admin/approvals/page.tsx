import { requireAdmin } from '@/lib/session'
import type { Company } from '@/lib/types'
import { ApprovalsView, type PendingProduct } from './approvals-view'

export const metadata = { title: 'Проверка' }

/** Очередь на проверку: мастерские и работы, которых в каталоге ещё нет. */
export default async function ApprovalsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams
  const { supabase } = await requireAdmin()

  const { data } = await supabase
    .from('companies_private')
    .select('*')
    .eq('status', 'pending')
    .order('created_at', { ascending: true })

  const pending = (data ?? []) as Company[]

  // Работы на проверке: пока их не откроют, в каталоге их нет
  const { data: productRows } = await supabase
    .from('products')
    .select(
      'id, title, description, price, price_from, attributes, currency, type, status, created_at, moderation_verdict, moderation_reason, companies (id, name, slug), product_images (url, sort_order)',
    )
    .eq('status', 'pending')
    .order('created_at', { ascending: true })
    .limit(50)

  const pendingProducts = (productRows ?? []) as unknown as PendingProduct[]

  // Сколько работ уже выложил каждый — по этому видно, серьёзно ли человек настроен
  const counts = new Map<number, number>()
  if (pending.length > 0) {
    const { data: products } = await supabase
      .from('products')
      .select('id, company_id')
      .in(
        'company_id',
        pending.map((c) => c.id),
      )

    for (const product of products ?? []) {
      counts.set(product.company_id, (counts.get(product.company_id) ?? 0) + 1)
    }
  }

  return (
    <ApprovalsView
      products={pendingProducts}
      companies={pending.map((c) => ({
        id: c.id,
        name: c.name,
        logo_url: c.logo_url,
        work_type: c.work_type,
        district: c.district,
        phone_public: c.phone_public,
        description: c.description,
        created_at: c.created_at,
        works: counts.get(c.id) ?? 0,
      }))}
      start={tab === 'companies' || tab === 'works' ? tab : pendingProducts.length > 0 ? 'works' : 'companies'}
    />
  )
}
