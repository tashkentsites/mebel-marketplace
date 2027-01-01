import { ScreenTitle } from '@/components/ui/states'
import { requireAdmin } from '@/lib/session'
import { ReviewsList, type AdminReview } from './reviews-list'

export const metadata = { title: 'Отзывы' }

export default async function AdminReviewsPage() {
  const { supabase } = await requireAdmin()
  const { data } = await supabase
    .from('reviews')
    .select('id, rating, text, author_name, status, created_at, companies (id, name)')
    .order('created_at', { ascending: false })
    .limit(200)

  return (
    <div className="max-w-4xl">
      <ScreenTitle title="Отзывы" text="Скрытый отзыв не виден на сайте и не влияет на оценку мастерской." />
      <ReviewsList reviews={(data ?? []) as unknown as AdminReview[]} />
    </div>
  )
}
