'use client'

import { useEffect, useId, useRef, type ReactNode } from 'react'
import { IconButton } from './button'
import { IconClose } from '@/components/ui-icons'

/**
 * Окно. Это обычный <dialog>: браузер сам держит фокус внутри, закрывает
 * по Esc и возвращает фокус на кнопку, с которой окно открыли.
 * На телефоне выезжает снизу. side — панель справа на компьютере.
 */
export function Modal({
  open,
  onClose,
  title,
  subtitle,
  side = false,
  width,
  closeLabel = 'Закрыть',
  children,
}: {
  open: boolean
  onClose: () => void
  title: ReactNode
  subtitle?: ReactNode
  side?: boolean
  width?: string
  closeLabel?: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  // Страница под окном не листается
  useEffect(() => {
    if (!open) return
    const root = document.documentElement
    const gap = window.innerWidth - root.clientWidth
    root.style.overflow = 'hidden'
    if (gap) root.style.paddingRight = `${gap}px`
    return () => {
      root.style.overflow = ''
      root.style.paddingRight = ''
    }
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={(e) => {
        // close всплывает и от полей выбора файла внутри окна
        if (e.target === ref.current && open) onClose()
      }}
      onMouseDown={(e) => {
        // Нажали мимо окна: у самого dialog внутри всё закрыто содержимым
        if (e.target === ref.current) onClose()
      }}
      style={width ? ({ '--modal-w': width } as React.CSSProperties) : undefined}
      className={`modal glass-sheet ${side ? 'modal-side' : ''}`}
    >
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex items-start gap-4 px-6 pb-4 pt-5">
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="display text-[1.75rem] text-text">{title}</h2>
            {subtitle && <div className="mt-1 text-text-muted">{subtitle}</div>}
          </div>
          <IconButton look="quiet" label={closeLabel} tip={false} onClick={onClose} className="-mr-2 -mt-1">
            <IconClose />
          </IconButton>
        </div>
        <div className="modal-body min-h-0 flex-1">{open ? children : null}</div>
      </div>
    </dialog>
  )
}
