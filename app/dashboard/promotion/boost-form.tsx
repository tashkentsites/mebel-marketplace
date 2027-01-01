'use client'

import { useActionState } from 'react'
import { BOOST_PLANS } from '@/lib/boost'
import { formatPrice } from '@/lib/constants'
import { requestBoost, type FormState } from './actions'

const EMPTY: FormState = {}

export function BoostForm({ products }: { products: { id: number; title: string }[] }) {
  const [state, action, pending] = useActionState(requestBoost, EMPTY)

  return (
    <form action={action} className="surface p-5 sm:p-7">
      <fieldset>
        <legend className="label">Тариф</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          {Object.entries(BOOST_PLANS).map(([key, plan], index) => (
            <label key={key} className="cursor-pointer">
              <input
                type="radio"
                name="plan"
                value={key}
                defaultChecked={index === 0}
                className="peer sr-only"
              />
              <span className="well block rounded-3xl! p-5 transition-shadow peer-checked:bg-accent-soft peer-checked:shadow-[inset_0_0_0_2px_var(--link)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-link">
                <span className="block font-semibold">{plan.label}</span>
                <span className="display num mt-1 block text-3xl text-text">
                  {formatPrice(plan.amount)}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="mt-6 block">
        <span className="label">Что поднимаем</span>
        <select
          name="product_id"
          className="field sm:max-w-md"
        >
          <option value="">Всю мастерскую</option>
          {products.map((product) => (
            <option key={product.id} value={product.id}>
              {product.title}
            </option>
          ))}
        </select>
      </label>

      {state.error && (
        <p className="note note-error mt-5">
          {state.error}
        </p>
      )}
      {state.message && (
        <p className="note note-done mt-5">{state.message}</p>
      )}

      <button
        type="submit"
        disabled={pending}
        aria-busy={pending || undefined}
        className="btn btn-primary btn-lg mt-6 max-sm:w-full"
      >
        Заказать продвижение
      </button>
    </form>
  )
}
