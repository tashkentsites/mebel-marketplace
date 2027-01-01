import { redirect } from 'next/navigation'
import { ScreenTitle } from '@/components/ui/states'
import { getSellerContext } from '@/lib/session'
import type { Category } from '@/lib/types'
import { ProductForm } from '../product-form'

export const metadata = { title: 'Новая мебель' }

export default async function NewProductPage() {
  const { supabase, company } = await getSellerContext()
  if (!company) redirect('/profile')

  const { data } = await supabase
    .from('categories')
    .select('id, slug, name, name_uz, vertical, sort_order')
    .eq('vertical', 'furniture')
    .order('sort_order')

  return (
    <div>
      <ScreenTitle title="Новая мебель" />
      <ProductForm categories={(data ?? []) as Category[]} />
    </div>
  )
}
