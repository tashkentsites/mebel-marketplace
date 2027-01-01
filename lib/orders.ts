/**
 * Этапы работы мебельщика с клиентом — воронка CRM.
 * Порядок здесь = порядок колонок на доске заказов.
 */
export const ORDER_STATUSES = {
  new: 'Новая заявка',
  contacted: 'Созвонились',
  measurement: 'Замер',
  in_progress: 'В работе',
  done: 'Готово',
  cancelled: 'Отказ',
} as const

export type OrderStatus = keyof typeof ORDER_STATUSES

/** Колонки доски: «Отказ» держим отдельно, чтобы не мозолил глаза. */
export const BOARD_STATUSES: OrderStatus[] = [
  'new',
  'contacted',
  'measurement',
  'in_progress',
  'done',
]

/** Метка этапа. Синяя только у новой: по ней видно, кому ещё не звонили. */
export const STATUS_STYLES: Record<OrderStatus, string> = {
  new: 'badge-solid',
  contacted: 'badge-accent',
  measurement: 'badge-process',
  in_progress: 'badge-process',
  done: 'badge-done',
  cancelled: '',
}

export const ORDER_SOURCES = {
  site: 'С сайта',
  phone: 'Звонок',
  instagram: 'Instagram',
  telegram: 'Telegram',
  manual: 'Вручную',
} as const

export type OrderSource = keyof typeof ORDER_SOURCES
