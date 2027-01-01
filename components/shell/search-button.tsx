'use client'

import { useDict } from '@/components/locale-provider'
import { IconSearch } from '@/components/ui-icons'

export const OPEN_PALETTE = 'mebel:palette'
export const openPalette = () => window.dispatchEvent(new Event(OPEN_PALETTE))

/** Открывает быстрый поиск. wide — строка с подсказкой клавиш, иначе круглая кнопка. */
export function SearchButton({ wide = false, className = '' }: { wide?: boolean; className?: string }) {
  const dict = useDict()

  if (!wide) {
    return (
      <button type="button" onClick={openPalette} aria-label={dict.palette.open} className={`btn btn-quiet btn-icon ${className}`}>
        <IconSearch />
      </button>
    )
  }
  return (
    <button
      type="button"
      onClick={openPalette}
      aria-label={dict.palette.open}
      aria-keyshortcuts="Control+K Meta+K"
      className={`well flex min-h-11 items-center gap-2.5 rounded-full! pl-4 pr-2 text-left text-text-muted transition-colors hover:text-text ${className}`}
    >
      <IconSearch className="size-[1.125rem] shrink-0" />
      <span className="min-w-0 flex-1 truncate">{dict.common.search}</span>
      <span aria-hidden className="kbd rounded-full! px-2!">Ctrl K</span>
    </button>
  )
}
