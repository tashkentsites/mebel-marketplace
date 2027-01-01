import Link from 'next/link'
import { NoCompany } from '@/app/dashboard/no-company'
import { ScreenTitle } from '@/components/ui/states'
import { IconPlus } from '@/components/ui-icons'
import { getSellerContext } from '@/lib/session'
import { Portfolio, type PortfolioPhoto } from './portfolio'
import { WorksList, type WorkRow as Row } from './works-list'

export const metadata = { title: 'Мои работы' }

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string }>
}) {
  const { saved } = await searchParams
  const { supabase, company } = await getSellerContext()

  if (!company) return <NoCompany title="Мои работы" text="Мебель крепится к странице мастерской. Сначала создайте её." />

  const [productsResult, portfolioResult] = await Promise.all([
    supabase
      .from('products')
      .select('*, product_images (id, product_id, url, sort_order)')
      .eq('company_id', company.id)
      .order('created_at', { ascending: false }),
    supabase
      .from('portfolio_photos')
      .select('id, url')
      .eq('company_id', company.id)
      .order('sort_order'),
  ])

  const products = (productsResult.data ?? []) as unknown as Row[]
  const portfolio = (portfolioResult.data ?? []) as PortfolioPhoto[]

  return (
    <>
      <ScreenTitle title="Мои работы">
        <Link href="/dashboard/products/new" prefetch={false} className="btn btn-primary"><IconPlus />Добавить мебель</Link>
      </ScreenTitle>

      {saved && <p role="status" className="note note-done mb-5">Сохранено</p>}

      <WorksList products={products} />

      {/* Портфолио: первое, что видят на странице мастера */}
      <Portfolio photos={portfolio} />
    </>
  )
}
