import Link from 'next/link'
import { FurniturePicture } from '@/components/furniture-picture'
import { ProductCard, ProductGrid } from '@/components/product-card'
import { EmptyState } from '@/components/ui/states'
import { getDictionary } from '@/lib/locale'
import { createClient } from '@/lib/supabase/server'
import { requireUser } from '@/lib/session'
import type { ProductCard as ProductCardType } from '@/lib/types'

export const metadata = { title: 'Любимое' }

/** Мебель, которую человек отметил сердечком. Живёт в аккаунте. */
export default async function FavoritesPage() {
  const supabase = await createClient()
  const dict = await getDictionary()

  const user = await requireUser('/auth?role=buyer&next=/favorites')

  const { data } = await supabase
    .from('favorites')
    .select(
      `product_id, created_at,
       products (
         id, company_id, category_id, slug, title, description, type, price,
         price_from, currency, status, boosted_until, views_count, created_at,
         companies (id, name, slug, district, logo_url, has_phone, rating_avg, rating_count, work_type),
         product_images (id, product_id, url, sort_order),
         categories (id, name, slug), attributes
       )`,
    )
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  const products = ((data ?? [])
    .map((row) => (row as unknown as { products: ProductCardType | null }).products)
    .filter(Boolean) as ProductCardType[]).filter((p) => p.status === 'active')

  return (
    <div className="page py-8 sm:py-12">
      <h1 className="display mb-8 text-5xl text-text sm:text-6xl">{dict.nav.favorites}</h1>

      {products.length === 0 ? (
        <EmptyState
          title={dict.nav.favoritesEmpty}
          picture={<FurniturePicture slug="bedroom-living" className="mb-7 h-auto w-full max-w-xs rounded-3xl" />}
        >
          <Link href="/catalog" prefetch={false} className="btn btn-primary">{dict.home.readyLink}</Link>
        </EmptyState>
      ) : (
        <ProductGrid count={products.length}>
          {products.map((product) => <ProductCard key={product.id} product={product} favorite />)}
        </ProductGrid>
      )}
    </div>
  )
}
