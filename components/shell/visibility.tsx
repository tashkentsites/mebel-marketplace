'use client'

import { usePathname } from 'next/navigation'
import { isTelegram, isWorkspace } from '@/lib/workspace'

/**
 * Что относится к витрине: шапка, подвал, предложение поставить приложение.
 * В кабинете и в окне Telegram своя навигация, и второй рядом быть не должно.
 */
export function ShopOnly({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  return isTelegram(pathname) || isWorkspace(pathname) ? null : <>{children}</>
}

/** Полосы с новостью и ответом поддержки нужны и в кабинете, но не в Telegram */
export function HideOnTg({ children }: { children: React.ReactNode }) {
  return isTelegram(usePathname()) ? null : <>{children}</>
}
