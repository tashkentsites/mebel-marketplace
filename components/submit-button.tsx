'use client'

import { useFormStatus } from 'react-dom'

/**
 * Кнопка отправки формы. Пока форма уходит, не даёт нажать второй раз:
 * иначе человек жмёт «Одобрить» трижды и не понимает, сработало ли.
 */
export function SubmitButton({
  children,
  pendingLabel,
  className = 'btn btn-primary',
}: {
  children: React.ReactNode
  /** Слово вместо кольца, когда ждать дольше секунды: «Загружаем…» */
  pendingLabel?: string
  className?: string
}) {
  const { pending } = useFormStatus()

  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={(pending && !pendingLabel) || undefined}
      className={className}
    >
      {pending && pendingLabel ? pendingLabel : children}
    </button>
  )
}
