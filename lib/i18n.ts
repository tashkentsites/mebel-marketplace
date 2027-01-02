import type { PriceUnit } from './attributes'
import { ru } from './dictionaries/ru'
import { uz } from './dictionaries/uz'

export type Locale = 'ru' | 'uz'
export type Dict = typeof ru

export const LOCALES: Locale[] = ['ru', 'uz']
export const DEFAULT_LOCALE: Locale = 'ru'

/** Выбранный язык живёт в куке — без префиксов в адресе, ссылки остаются прежними */
export const LOCALE_COOKIE = 'lang'

export const DICTS: Record<Locale, Dict> = { ru, uz }

export function isLocale(value: string | undefined | null): value is Locale {
  return value === 'ru' || value === 'uz'
}

export function getDict(locale: Locale): Dict {
  return DICTS[locale] ?? ru
}

/*
 * Частям, которые работают в браузере, нужны не все тексты: «О площадке»,
 * условия и конфиденциальность собираются на сервере. Весь словарь весит
 * 26 КБ и ехал внутри каждой страницы, поэтому отдаём только эти разделы.
 */
const CLIENT_SECTIONS = [
  'code', 'common', 'nav', 'news', 'gallery', 'request', 'auth', 'welcome',
  'install', 'theme', 'palette', 'districts', 'workTypes', 'productTypes', 'categories', 'reviews',
] as const

export type ClientDict = Pick<Dict, (typeof CLIENT_SECTIONS)[number]>

export function clientDict(dict: Dict): ClientDict {
  return Object.fromEntries(CLIENT_SECTIONS.map((key) => [key, dict[key]])) as unknown as ClientDict
}

/** Цена на языке страницы: 12500000 → «12 500 000 сум» / «12 500 000 so'm» */
export function priceIn(dict: ClientDict, price: number | null, priceFrom = false, unit?: PriceUnit): string {
  if (price === null || price === undefined) return dict.common.priceOnRequest
  const formatted = new Intl.NumberFormat('ru-RU').format(price)

  const per = unit ? ` ${unit === 'm2' ? dict.common.perM2 : dict.common.perM}` : ''

  // По-узбекски «от» ставится после числа: «12 500 000 so'm dan»
  if (dict.code === 'uz') {
    return `${formatted} ${dict.common.currency}${per}${priceFrom ? ` ${dict.common.from}` : ''}`
  }
  return `${priceFrom ? `${dict.common.from} ` : ''}${formatted} ${dict.common.currency}${per}`
}

/** Район на языке страницы. В базе районы хранятся по-русски. */
export function districtIn(dict: ClientDict, district: string | null): string {
  if (!district) return ''
  return (dict.districts as Record<string, string>)[district] ?? district
}

/** «1 работа, 3 работы, 12 работ» — слово по числу. В узбекском форма одна. */
export function plural(n: number, [one, few, many]: readonly string[]): string {
  const ten = n % 10
  const hundred = n % 100
  if (ten === 1 && hundred !== 11) return one
  if (ten >= 2 && ten <= 4 && (hundred < 12 || hundred > 14)) return few
  return many
}
