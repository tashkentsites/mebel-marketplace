'use client'

import { useActionState, useState } from 'react'
import { submitReview, type ReviewState } from '@/app/reviews/actions'
import { StarShape } from '@/components/stars'
import { SubmitButton } from '@/components/submit-button'
import { useDict } from '@/components/locale-provider'

/**
 * Форма отзыва: звёзды, которые подсвечиваются под курсором,
 * и необязательный текст. Если отзыв уже был — поля заполнены им.
 */
export function ReviewForm({
  companyId,
  initial,
}: {
  companyId: number
  initial?: { rating: number; text: string | null } | null
}) {
  const dict = useDict()
  const [rating, setRating] = useState(initial?.rating ?? 0)
  const [hover, setHover] = useState(0)
  const [state, action] = useActionState<ReviewState, FormData>(submitReview, {})

  const shown = hover || rating

  return (
    <form action={action} className="surface p-5 sm:p-6">
      <input type="hidden" name="company_id" value={companyId} />
      <input type="hidden" name="rating" value={rating} />

      <div className="display text-2xl text-text">
        {initial ? dict.reviews.editTitle : dict.reviews.formTitle}
      </div>

      <div className="mt-4 flex items-center gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            aria-label={`${star} ${dict.reviews.of5}`}
            onMouseEnter={() => setHover(star)}
            onClick={() => setRating(star)}
            className="press flex size-11 items-center justify-center"
          >
            <StarShape
              className={`size-8 transition-colors duration-150 ${
                star <= shown ? 'text-star' : 'text-line'
              }`}
            />
          </button>
        ))}
        {shown > 0 && (
          <span className="ml-2 text-[0.9375rem] text-text-muted">{dict.reviews.labels[shown - 1]}</span>
        )}
      </div>

      <textarea
        name="text"
        rows={3}
        maxLength={1000}
        defaultValue={initial?.text ?? ''}
        placeholder={dict.reviews.placeholder}
        className="field mt-4"
      />

      {state.error && <p role="alert" className="note note-error mt-3">{state.error}</p>}
      {state.message && <p role="status" className="note note-done mt-3">{state.message}</p>}

      <SubmitButton
        className="btn btn-primary mt-4"
      >
        {initial ? dict.reviews.update : dict.reviews.send}
      </SubmitButton>
    </form>
  )
}
