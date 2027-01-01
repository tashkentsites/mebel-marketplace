/** Состояние мастерской словами и цветом значка: одно место на все разделы управления. */
export const COMPANY_STATUS: Record<string, { label: string; badge: string }> = {
  pending: { label: 'На проверке', badge: 'badge-process' },
  active: { label: 'В каталоге', badge: 'badge-done' },
  blocked: { label: 'Скрыта', badge: 'badge-error' },
}
