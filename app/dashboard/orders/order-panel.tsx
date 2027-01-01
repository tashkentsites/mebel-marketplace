'use client'

import { useState, useTransition } from 'react'
import { Modal } from '@/components/ui/modal'
import { toast } from '@/components/ui/toast'
import { IconPhone, IconTrash } from '@/components/ui-icons'
import { formatPhone, telHref } from '@/lib/constants'
import { ORDER_SOURCES, ORDER_STATUSES, type OrderStatus } from '@/lib/orders'
import type { OrderWithClient } from '@/lib/types'
import { dateTime } from '@/lib/when'
import { updateOrderDetails } from './actions'

const spaced = (raw: string) => {
  const digits = raw.replace(/\D/g, '').slice(0, 12)
  return digits ? Number(digits).toLocaleString('ru-RU') : ''
}

/** Карточка заказа: справа на компьютере, снизу на телефоне. */
export function OrderPanel({
  order,
  onClose,
  onMove,
  onDelete,
}: {
  order: OrderWithClient | undefined
  onClose: () => void
  onMove: (status: OrderStatus) => void
  onDelete: () => void
}) {
  return (
    <Modal
      side
      open={Boolean(order)}
      onClose={onClose}
      title={order?.clients?.full_name ?? 'Без имени'}
      subtitle={order?.title ?? order?.products?.title ?? 'Заявка'}
      width="30rem"
    >
      {order && <PanelBody key={order.id} order={order} onMove={onMove} onDelete={onDelete} />}
    </Modal>
  )
}

function PanelBody({ order, onMove, onDelete }: { order: OrderWithClient; onMove: (s: OrderStatus) => void; onDelete: () => void }) {
  const [price, setPrice] = useState(spaced(String(order.total_price ?? '')))
  const [error, setError] = useState<string>()
  const [pending, startTransition] = useTransition()

  return (
    <div className="space-y-7">
      {order.clients?.phone && (
        <a href={telHref(order.clients.phone)} className="btn btn-primary btn-lg num w-full">
          <IconPhone />
          {formatPhone(order.clients.phone)}
        </a>
      )}

      <div>
        <div className="label">Этап</div>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(ORDER_STATUSES) as OrderStatus[]).map((value) => (
            <button key={value} type="button" aria-pressed={order.status === value} onClick={() => onMove(value)} className="chip">
              {ORDER_STATUSES[value]}
            </button>
          ))}
        </div>
      </div>

      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          const data = new FormData(e.currentTarget)
          startTransition(async () => {
            const result = await updateOrderDetails(data)
            setError(result.error)
            if (!result.error) toast('Сохранено', { tone: 'done' })
          })
        }}
      >
        <input type="hidden" name="id" value={order.id} />
        <label className="block">
          <span className="label">Что нужно и ваши заметки</span>
          <textarea name="comment" rows={5} defaultValue={order.comment ?? ''} className="field" />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="label">Цена, сум</span>
            <input name="total_price" inputMode="numeric" value={price} onChange={(e) => setPrice(spaced(e.target.value))} placeholder="Ещё не решили" className="field num" />
          </label>
          <label className="block">
            <span className="label">День замера</span>
            <input name="measurement_visit_date" type="date" defaultValue={order.measurement_visit_date?.slice(0, 10) ?? ''} className="field num" />
          </label>
        </div>
        {error && <p role="alert" className="note note-error">{error}</p>}
        <button type="submit" disabled={pending} aria-busy={pending || undefined} className="btn btn-glass btn-lg w-full">Сохранить</button>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5 text-text-muted">
        <span>
          {dateTime(order.created_at)}, {(ORDER_SOURCES[order.source as keyof typeof ORDER_SOURCES] ?? order.source).toLowerCase()}
        </span>
        <button type="button" onClick={onDelete} className="btn btn-danger btn-sm">
          <IconTrash className="size-4" />
          Удалить заказ
        </button>
      </div>
    </div>
  )
}
