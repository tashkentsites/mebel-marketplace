/** Рабочие места: кабинет мастера и управление площадкой. У них своя рамка, без витринной шапки. */
export type Role = 'guest' | 'buyer' | 'seller' | 'admin'

export const isWorkspace = (path: string) => /^\/(?:dashboard|admin)(?:\/|$)/.test(path)
export const isTelegram = (path: string) => path.startsWith('/tg')

/** Цифры на разделах: сколько дел ждёт */
export type Counts = { newOrders: number; pending: number; openTickets: number }
