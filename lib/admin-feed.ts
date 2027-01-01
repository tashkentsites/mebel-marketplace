import { plural } from '@/lib/i18n'

/** Кто сделал: мастер или покупатель. По этому отбираем ленту */
export type Side = 'master' | 'buyer'
export type FeedKind = 'shop' | 'work' | 'call' | 'review' | 'ticket' | 'person'
export type FeedEvent = {
  key: string
  at: string
  kind: FeedKind
  side: Side
  title: string
  note?: string
  href: string
  image?: string | null
}

type Ref = { id: number; name: string } | null
type Photo = { url: string; sort_order: number | null }

export type FeedSource = {
  shops: { id: number; name: string; created_at: string }[]
  works: { id: number; title: string; created_at: string; companies: Ref; product_images: Photo[] | null }[]
  calls: { company_id: number; created_at: string }[]
  reviews: { id: number; rating: number; text: string | null; author_name: string | null; created_at: string; companies: Ref }[]
  tickets: { id: number; created_at: string; who: string; text: string | null }[]
  people: { user_id: string; full_name: string | null; role: string; created_at: string }[]
  names: Map<number, string>
}

export const firstPhoto = (photos: Photo[] | null | undefined) =>
  (photos ?? []).toSorted((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))[0]?.url ?? null

const dayKey = (iso: string) => new Date(iso).toLocaleDateString('sv-SE', { timeZone: 'Asia/Tashkent' })

/** Одинаковые события одной мастерской за день — одна строка: «добавила 5 работ» */
function perDay<T extends { created_at: string }>(rows: T[], company: (row: T) => number) {
  const groups = new Map<string, T[]>()
  for (const row of rows) {
    const key = `${company(row)}-${dayKey(row.created_at)}`
    groups.set(key, [...(groups.get(key) ?? []), row])
  }
  return [...groups].map(([key, list]) => ({
    key,
    list: list.toSorted((a, b) => b.created_at.localeCompare(a.created_at)),
  }))
}

/** Всё, что случилось на площадке, одной лентой: свежее сверху. */
export function buildFeed(s: FeedSource, limit = 40): FeedEvent[] {
  const events: FeedEvent[] = [
    ...s.shops.map((c) => ({
      key: `shop-${c.id}`, at: c.created_at, kind: 'shop' as const, side: 'master' as const,
      title: c.name, note: 'Новая мастерская', href: `/admin/company/${c.id}`,
    })),
    ...perDay(s.works, (w) => w.companies?.id ?? 0).map(({ key, list }) => ({
      key: `work-${key}`, at: list[0].created_at, kind: 'work' as const, side: 'master' as const,
      title: list[0].companies?.name ?? 'Мастерская',
      note: list.length === 1
        ? `Новая работа: ${list[0].title}`
        : `${list.length} ${plural(list.length, ['новая работа', 'новые работы', 'новых работ'])}`,
      href: list[0].companies ? `/admin/works?company=${list[0].companies.id}` : '/admin/works',
      image: firstPhoto(list[0].product_images),
    })),
    ...perDay(s.calls, (c) => c.company_id).map(({ key, list }) => ({
      key: `call-${key}`, at: list[0].created_at, kind: 'call' as const, side: 'buyer' as const,
      title: s.names.get(list[0].company_id) ?? 'Мастерская',
      note: list.length === 1 ? 'Покупатель открыл номер' : `Номер открыли ${list.length} ${plural(list.length, ['раз', 'раза', 'раз'])}`,
      href: `/admin/company/${list[0].company_id}`,
    })),
    ...s.reviews.map((r) => ({
      key: `review-${r.id}`, at: r.created_at, kind: 'review' as const, side: 'buyer' as const,
      title: `Отзыв ${r.rating} из 5: ${r.companies?.name ?? 'мастерская'}`,
      note: r.text || r.author_name || undefined, href: '/admin/reviews',
    })),
    ...s.tickets.map((t) => ({
      key: `ticket-${t.id}`, at: t.created_at, kind: 'ticket' as const, side: 'buyer' as const,
      title: `Вопрос в поддержку: ${t.who}`, note: t.text ?? undefined, href: `/admin/support/${t.id}`,
    })),
    ...s.people.filter((p) => p.role !== 'admin').map((p) => ({
      key: `person-${p.user_id}`, at: p.created_at, kind: 'person' as const,
      side: p.role === 'seller' ? 'master' as const : 'buyer' as const,
      title: p.full_name ?? 'Без имени', note: p.role === 'seller' ? 'Новый мастер на площадке' : 'Новый покупатель',
      href: '/admin/users',
    })),
  ]
  return events.toSorted((a, b) => b.at.localeCompare(a.at)).slice(0, limit)
}
