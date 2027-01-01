'use client'

import { useState } from 'react'
import { IconEye, IconEyeOff } from '@/components/ui-icons'

/**
 * Поле пароля с кнопкой «показать».
 *
 * На телефоне пароль набирают вслепую, и промахнуться легко — особенно
 * когда раскладка переключилась или сработал автозамен. Человек видит
 * «неверный пароль», хотя пароль помнит, и решает, что потерял доступ.
 * Кнопка-глаз стоит меньше минуты работы и снимает этот класс обращений
 * целиком.
 *
 * Видимость никуда не сохраняется: открыл, проверил, поле закрылось
 * вместе со страницей.
 */
export function PasswordInput({
  name = 'password',
  autoComplete = 'current-password',
  className = 'field',
  required = true,
}: {
  name?: string
  autoComplete?: string
  className?: string
  required?: boolean
}) {
  const [visible, setVisible] = useState(false)

  return (
    <span className="relative block">
      <input
        name={name}
        type={visible ? 'text' : 'password'}
        required={required}
        autoComplete={autoComplete}
        // Место справа под кнопку — иначе точки уезжают под неё
        className={`${className} pr-13!`}
      />
      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? 'Скрыть пароль' : 'Показать пароль'}
        aria-pressed={visible}
        // tabIndex -1: с клавиатуры человек идёт из пароля сразу на кнопку входа
        tabIndex={-1}
        className="absolute right-0.5 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full text-text-muted transition-colors hover:text-text"
      >
        {visible ? <IconEyeOff /> : <IconEye />}
      </button>
    </span>
  )
}
