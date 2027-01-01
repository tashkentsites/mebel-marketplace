import { CHOICE_GROUPS, type ChoiceKey } from '@/lib/attributes'

/** Отбор каталога: всё, что живёт в адресной строке. */
export type CatalogParams = {
  q?: string
  category?: string
  type?: string
  district?: string
  room?: string
  material?: string
  style?: string
  color?: string
  price_min?: string
  price_max?: string
  sort?: string
}

export const CHOICE_KEYS = Object.keys(CHOICE_GROUPS) as ChoiceKey[]

/** Фильтры за кнопкой «Фильтры»: поиск, раздел и порядок видны и так */
export const FILTER_KEYS = ['type', 'district', 'price_min', 'price_max', ...CHOICE_KEYS] as const

export function catalogHref(params: CatalogParams) {
  const entries = Object.entries(params).filter(([, v]) => Boolean(v)) as [string, string][]
  const query = new URLSearchParams(entries).toString()
  return query ? `/catalog?${query}` : '/catalog'
}

/** Включает значение, а если оно уже стоит, снимает */
export function toggled(params: CatalogParams, key: keyof CatalogParams, value?: string): CatalogParams {
  const next = { ...params }
  if (!value || params[key] === value) delete next[key]
  else next[key] = value
  return next
}
