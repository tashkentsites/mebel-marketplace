import { plural } from '@/lib/i18n'

const ZONE = 'Asia/Tashkent'
const day = (date: Date) => date.toLocaleDateString('sv-SE', { timeZone: ZONE })

/** День по Ташкенту в виде 2027-01-31: так он лежит в базе у дат замера */
export const today = (now: number) => day(new Date(now))

/** Сколько ждёт: «только что», «12 минут», «3 часа», «5 дней» */
export function waiting(iso: string, now: number) {
  const minutes = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000))
  if (minutes < 2) return 'только что'
  if (minutes < 60) return `${minutes} ${plural(minutes, ['минута', 'минуты', 'минут'])}`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} ${plural(hours, ['час', 'часа', 'часов'])}`
  const days = Math.round(hours / 24)
  if (days < 60) return `${days} ${plural(days, ['день', 'дня', 'дней'])}`
  const months = Math.round(days / 30)
  return `${months} ${plural(months, ['месяц', 'месяца', 'месяцев'])}`
}

/** День замера словами: «сегодня», «завтра», «вт, 12 января» */
export function visitDay(date: string, now: number) {
  const key = date.slice(0, 10)
  if (key === today(now)) return 'сегодня'
  if (key === today(now + 864e5)) return 'завтра'
  return new Date(`${key}T12:00:00Z`).toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric', month: 'long', timeZone: 'UTC' })
}

export const dateTime = (iso: string) =>
  new Date(iso).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: ZONE })
