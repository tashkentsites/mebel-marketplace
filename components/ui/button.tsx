import Link from 'next/link'
import type { ComponentProps, ReactNode } from 'react'

export type ButtonLook = 'primary' | 'glass' | 'quiet' | 'danger' | 'light'
export type ButtonSize = 'sm' | 'md' | 'lg'

/** Классы кнопки. Нужны там, где кнопкой выглядит не button и не ссылка Next. */
export function buttonClass(look: ButtonLook = 'glass', size: ButtonSize = 'md', extra = '') {
  return ['btn', `btn-${look}`, size !== 'md' && `btn-${size}`, extra].filter(Boolean).join(' ')
}

type Common = { look?: ButtonLook; size?: ButtonSize }

/** Кнопка. busy — действие идёт: вместо надписи крутится кольцо, ширина не прыгает. */
export function Button({
  look,
  size,
  busy = false,
  className,
  type = 'button',
  disabled,
  ...rest
}: Common & { busy?: boolean } & ComponentProps<'button'>) {
  return (
    <button
      type={type}
      className={buttonClass(look, size, className)}
      aria-busy={busy || undefined}
      disabled={disabled || busy}
      {...rest}
    />
  )
}

/** Ссылка, которая выглядит кнопкой. Заранее страницы не грузим: бережём бесплатный тариф. */
export function ButtonLink({ look, size, className, ...rest }: Common & ComponentProps<typeof Link>) {
  return <Link prefetch={false} className={buttonClass(look, size, className)} {...rest} />
}

/** Круглая кнопка со значком. Подпись обязательна: её читают с экрана и видят в подсказке. */
export function IconButton({
  look = 'glass',
  size,
  label,
  tip = true,
  tipSide,
  busy = false,
  className = '',
  children,
  disabled,
  ...rest
}: Common & {
  label: string
  tip?: boolean
  tipSide?: 'right'
  busy?: boolean
  children: ReactNode
} & Omit<ComponentProps<'button'>, 'aria-label'>) {
  return (
    <button
      type="button"
      aria-label={label}
      data-tip={tip ? label : undefined}
      data-tip-side={tipSide}
      aria-busy={busy || undefined}
      disabled={disabled || busy}
      className={buttonClass(look, size, `btn-icon ${className}`)}
      {...rest}
    >
      {children}
    </button>
  )
}
