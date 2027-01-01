'use client'

import Link from 'next/link'
import { useOptimistic, useTransition } from 'react'
import { moveOrders } from '@/app/dashboard/orders/actions'
import { IconCheck, IconPhone } from '@/components/ui-icons'
import { toast } from '@/components/ui/toast'
import { formatPhone, telHref } from '@/lib/constants'
import { waiting } from '@/lib/when'

export type Fresh = { id: number; title: string | null; comment: string | null; created_at: string; name: string; phone: string | null }

/** Новые заявки: первым стоит тот, кто ждёт дольше. «Созвонились» убирает из списка. */
export function CallList({ orders: saved, now }: { orders: Fresh[]; now: number }) {
  const [, startTransition] = useTransition()
  const [orders, hide] = useOptimistic(saved, (list, id: number) => list.filter((o) => o.id !== id))

  function called(id: number) {
    startTransition(async () => {
      hide(id)
      const { error } = await moveOrders([id], 'contacted')
      if (error) toast(error, { tone: 'error' })
      else toast('Этап: созвонились', { action: { label: 'Вернуть', run: () => void moveOrders([id], 'new') } })
    })
  }

  if (!orders.length) {
    return <p className="surface px-6 py-8 text-text-muted">Всем ответили. Новая заявка появится здесь сразу, как клиент её оставит.</p>
  }

  return (
    <ul className="surface rows">
      {orders.map((order) => (
        <li key={order.id} className="row flex-wrap py-4!">
          <div className="min-w-0 flex-1 basis-52">
            <div className="flex flex-wrap items-baseline gap-x-2.5">
              <Link href={`/dashboard/orders?open=${order.id}`} prefetch={false} className="text-lg font-semibold text-text hover:text-link">{order.name}</Link>
              <span className="text-[0.9375rem] text-status-process">{waiting(order.created_at, now)}</span>
            </div>
            <p className="line-clamp-2 text-text-muted">{order.comment || order.title || 'Заявка'}</p>
          </div>
          <div className="flex items-center gap-2">
            {order.phone && (
              <a href={telHref(order.phone)} className="btn btn-primary num">
                <IconPhone />
                {formatPhone(order.phone)}
              </a>
            )}
            <button type="button" onClick={() => called(order.id)} className="btn btn-glass btn-icon" aria-label="Созвонились" data-tip="Созвонились">
              <IconCheck />
            </button>
          </div>
        </li>
      ))}
    </ul>
  )
}
