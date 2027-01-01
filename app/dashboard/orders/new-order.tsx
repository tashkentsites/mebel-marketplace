'use client'

import { useState, useTransition } from 'react'
import { Modal } from '@/components/ui/modal'
import { toast } from '@/components/ui/toast'
import { ORDER_SOURCES } from '@/lib/orders'
import { createOrder } from './actions'

/** Заказ руками: клиент позвонил сам или написал в Instagram. */
export function NewOrder({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [error, setError] = useState<string>()
  const [pending, startTransition] = useTransition()

  return (
    <Modal open={open} onClose={onClose} title="Новый заказ" subtitle="Запишите, чтобы не забыть перезвонить">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const data = new FormData(e.currentTarget)
          startTransition(async () => {
            const result = await createOrder({}, data)
            setError(result.error)
            if (result.error) return
            toast('Заказ добавлен', { tone: 'done' })
            onClose()
          })
        }}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="label">Имя клиента</span>
            <input name="full_name" required autoFocus className="field" />
          </label>
          <label className="block">
            <span className="label">Телефон</span>
            <input name="phone" type="tel" required placeholder="+998 90 123-45-67" className="field num" />
          </label>
          <label className="block">
            <span className="label">Что нужно</span>
            <input name="title" placeholder="Кухня на заказ" className="field" />
          </label>
          <label className="block">
            <span className="label">Откуда пришёл</span>
            <select name="source" defaultValue="phone" className="field">
              {Object.entries(ORDER_SOURCES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className="block sm:col-span-2">
            <span className="label">Заметка</span>
            <textarea name="comment" rows={2} placeholder="Размеры, пожелания, договорённости" className="field" />
          </label>
          <label className="block sm:col-span-2">
            <span className="label">Тип</span>
            <select name="type" defaultValue="custom" className="field">
              <option value="custom">На заказ</option>
              <option value="ready_made">Готовая мебель</option>
            </select>
          </label>
        </div>
        {error && <p role="alert" className="note note-error mt-4">{error}</p>}
        <button type="submit" disabled={pending} aria-busy={pending || undefined} className="btn btn-primary btn-lg mt-6 w-full">
          Добавить заказ
        </button>
      </form>
    </Modal>
  )
}
