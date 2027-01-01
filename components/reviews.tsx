import { Stars } from '@/components/stars'
import type { Dict } from '@/lib/i18n'

type Review = { id: number; rating: number; text: string | null; author_name: string | null; created_at: string }

/** Список отзывов о мастере: одинаковый на странице работы и мастерской. */
export function ReviewList({ dict, reviews }: { dict: Dict; reviews: Review[] }) {
  if (reviews.length === 0) return <p className="surface px-6 py-8 text-text-muted">{dict.reviews.empty}</p>

  return (
    <ul className="surface rows">
      {reviews.map((review) => (
        <li key={review.id} className="p-5 sm:px-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-semibold text-text">{review.author_name ?? dict.reviews.buyer}</span>
            <Stars value={review.rating} count={1} className="[&>span:last-child]:hidden" />
            <time dateTime={review.created_at} className="text-[0.9375rem] text-text-muted sm:ml-auto">
              {new Date(review.created_at).toLocaleDateString('ru-RU', { timeZone: 'Asia/Tashkent' })}
            </time>
          </div>
          {review.text && <p className="mt-2 max-w-prose text-text">{review.text}</p>}
        </li>
      ))}
    </ul>
  )
}
