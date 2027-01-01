'use client'

import { startTransition, useActionState, useState } from 'react'
import { sendRequest, type RequestState } from '@/app/actions/request'
import { useDict } from '@/components/locale-provider'
import { Modal } from '@/components/ui/modal'

const EMPTY: RequestState = {}

/**
 * Заявка мастеру: запасной путь, если не дозвонились.
 * Открывается окном, чтобы не отвлекать от главного действия — звонка.
 */
export function RequestForm({
  companyId,
  productId,
  wide = false,
}: {
  companyId: number
  productId?: number
  wide?: boolean
}) {
  const dict = useDict()
  const [open, setOpen] = useState(false)
  const [state, action, pending] = useActionState(sendRequest, EMPTY)

  if (state.message) {
    return <div role="status" className="note note-done animate-fade w-full max-w-md">{state.message}</div>
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`btn btn-glass btn-lg ${wide ? 'w-full' : ''}`}>
        {dict.request.button}
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title={dict.request.title} closeLabel={dict.request.close} width="30rem">
        {/* Отправляем сами: при ошибке набранный текст остаётся на месте */}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const data = new FormData(e.currentTarget)
            startTransition(() => action(data))
          }}
        >
          <input type="hidden" name="company_id" value={companyId} />
          {productId && <input type="hidden" name="product_id" value={productId} />}

          {/* Ловушка для спам-ботов: настоящий человек её не видит */}
          <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute left-[-9999px] h-0 w-0 opacity-0" />

          <div className="space-y-4">
            <label className="block">
              <span className="label">{dict.request.name}</span>
              <input name="name" required autoComplete="name" className="field" />
            </label>
            <label className="block">
              <span className="label">{dict.request.phone}</span>
              <input name="phone" type="tel" required autoComplete="tel" placeholder="+998 90 123-45-67" className="field num" />
            </label>
            <label className="block">
              <span className="label">{dict.request.comment}</span>
              <textarea name="message" rows={3} placeholder={dict.request.commentPlaceholder} className="field" />
            </label>
          </div>

          {state.error && <p role="alert" className="note note-error mt-4">{state.error}</p>}

          <button type="submit" disabled={pending} aria-busy={pending || undefined} className="btn btn-primary btn-lg mt-6 w-full">
            {dict.request.submit}
          </button>
          <p className="hint mt-4">{dict.request.note}</p>
        </form>
      </Modal>
    </>
  )
}
