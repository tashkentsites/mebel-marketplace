'use client'

import { useState, type ReactNode } from 'react'
import { SubmitButton } from '@/components/submit-button'
import { buttonClass, type ButtonSize } from './button'
import { Modal } from './modal'

/**
 * Кнопка для того, что нельзя вернуть. Сначала окно с объяснением,
 * и только потом действие. Если вернуть можно — используйте toastUndo.
 */
export function ConfirmForm({
  action,
  fields,
  trigger,
  triggerClass,
  size,
  title,
  text,
  confirm,
  pendingLabel,
}: {
  action: (data: FormData) => void | Promise<void>
  fields?: Record<string, string | number>
  trigger: ReactNode
  triggerClass?: string
  size?: ButtonSize
  title: string
  text: ReactNode
  confirm: string
  pendingLabel?: string
}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className={triggerClass ?? buttonClass('danger', size)} onClick={() => setOpen(true)}>
        {trigger}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={title} width="28rem">
        <div className="text-text-muted">{text}</div>
        <form action={action} className="mt-6 flex flex-wrap justify-end gap-2">
          {Object.entries(fields ?? {}).map(([name, value]) => (
            <input key={name} type="hidden" name={name} value={value} />
          ))}
          <button type="button" className={buttonClass('glass')} onClick={() => setOpen(false)}>
            Отмена
          </button>
          <SubmitButton pendingLabel={pendingLabel} className={buttonClass('danger')}>
            {confirm}
          </SubmitButton>
        </form>
      </Modal>
    </>
  )
}
