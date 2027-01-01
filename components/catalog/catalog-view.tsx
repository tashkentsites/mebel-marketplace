'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useOptimistic, useRef, useState, useTransition } from 'react'
import { FurniturePicture } from '@/components/furniture-picture'
import { useDict } from '@/components/locale-provider'
import { IconCheck, IconChevron, IconClose, IconFilter, IconSearch } from '@/components/ui-icons'
import { Modal } from '@/components/ui/modal'
import { toast } from '@/components/ui/toast'
import { CHOICE_GROUPS, SORTS, type SortKey } from '@/lib/attributes'
import { CHOICE_KEYS, FILTER_KEYS, catalogHref, toggled, type CatalogParams } from '@/lib/catalog-params'
import { DISTRICTS, PRODUCT_TYPES } from '@/lib/constants'
import { districtIn, plural } from '@/lib/i18n'
import type { Dict } from '@/lib/i18n'
import { useStored } from '@/lib/use-stored'

type Saved = { name: string; href: string }
const NO_SAVED: Saved[] = []

/** Цвет показываем цветом: глаз находит его быстрее, чем слово */
const SWATCH: Record<string, string> = {
  white: '#ffffff',
  black: '#1c1d20',
  grey: '#949aa3',
  wood: 'repeating-linear-gradient(92deg, #b88652 0 3px, #a87544 3px 5px, #c29360 5px 9px)',
  beige: '#dccbad',
  brown: '#6d4a35',
  colored: 'conic-gradient(#b5303f, #d99a2b, #3f8a5a, #2f5fb3, #b5303f)',
}

const spaced = (value?: string) => (value ? Number(value).toLocaleString('ru-RU') : '')

/**
 * Каталог с живыми фильтрами. Каждое нажатие сразу меняет адрес страницы,
 * сервер присылает новые карточки, а прежние до этого остаются на месте.
 * Без скриптов фильтры работают как обычные ссылки.
 */
export function CatalogView({
  params: initial,
  categories,
  count,
  texts: t,
  children,
}: {
  params: CatalogParams
  categories: { slug: string; name: string }[]
  count: number
  texts: Dict['catalog']
  children: React.ReactNode
}) {
  const dict = useDict()
  const lang = dict.code === 'uz' ? 'uz' : 'ru'
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [params, setOptimistic] = useOptimistic(initial)
  const [sheet, setSheet] = useState(false)
  const [saved, setSaved] = useStored<Saved[]>('mebel:catalog-views', NO_SAVED)

  function go(next: CatalogParams) {
    startTransition(() => {
      setOptimistic(next)
      router.replace(catalogHref(next), { scroll: false })
    })
  }

  // Что выбрано: строка фишек, каждую можно снять одним нажатием
  const picked: { label: string; next: CatalogParams }[] = []
  if (params.type && params.type in PRODUCT_TYPES) {
    picked.push({ label: dict.productTypes[params.type as keyof typeof PRODUCT_TYPES], next: toggled(params, 'type') })
  }
  for (const key of CHOICE_KEYS) {
    const option = CHOICE_GROUPS[key].options.find((o) => o.key === params[key])
    if (option) picked.push({ label: option[lang], next: toggled(params, key) })
  }
  if (params.district) picked.push({ label: districtIn(dict, params.district), next: toggled(params, 'district') })
  if (params.price_min || params.price_max) {
    const from = params.price_min && (lang === 'uz' ? `${spaced(params.price_min)} ${t.priceFrom}` : `${t.priceFrom} ${spaced(params.price_min)}`)
    const to = params.price_max && (lang === 'uz' ? `${spaced(params.price_max)} ${t.priceTo}` : `${t.priceTo} ${spaced(params.price_max)}`)
    picked.push({
      label: [from, to].filter(Boolean).join(' '),
      next: { ...params, price_min: undefined, price_max: undefined },
    })
  }

  const inSheet = FILTER_KEYS.filter((k) => params[k]).length
  const href = catalogHref(params)
  const categoryName = categories.find((c) => c.slug === params.category)?.name
  const canSave = href !== '/catalog' && !saved.some((s) => s.href === href)

  function save() {
    const name = [params.q && `«${params.q}»`, categoryName, ...picked.map((p) => p.label)].filter(Boolean).slice(0, 3).join(', ')
    setSaved([{ name: name || t.any, href }, ...saved].slice(0, 8))
    toast(t.savedDone, { tone: 'done' })
  }

  const panel = <FilterPanel params={params} go={go} texts={t} />

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <h1 className="display text-5xl text-text sm:text-6xl">{t.title}</h1>
        <SearchField key={initial.q ?? ''} params={params} go={go} texts={t} busy={pending} />
      </div>

      {/* Раздел: главный выбор, поэтому с картинкой и всегда на виду */}
      <nav aria-label={t.category} className="rail -mx-4 mt-6 px-4 sm:mx-0 sm:px-0">
        {categories.map((category) => (
          <FilterLink
            key={category.slug}
            go={go}
            next={toggled(params, 'category', category.slug)}
            on={params.category === category.slug}
            className="chip min-h-14! gap-3! py-1! pl-1! pr-5!"
          >
            <FurniturePicture slug={category.slug} priority sizes="72px" className="h-12 w-17 rounded-full object-cover" />
            {category.name}
          </FilterLink>
        ))}
      </nav>

      <div className="mt-7 grid grid-cols-1 items-start gap-x-8 lg:grid-cols-[17rem_1fr]">
        <aside aria-label={t.filters} className="glass sticky! top-[calc(var(--bar)+1rem)] max-h-[calc(100dvh-var(--bar)-2rem)] overflow-y-auto overscroll-contain p-5 max-lg:hidden">
          {panel}
        </aside>

        <div className="min-w-0">
          <div className="mb-5 flex min-h-11 flex-wrap items-center gap-2">
            <button type="button" className="btn btn-glass lg:hidden" onClick={() => setSheet(true)}>
              <IconFilter className="size-5" />
              {t.filters}
              {inSheet > 0 && <span className="count">{inSheet}</span>}
            </button>

            <p aria-live="polite" className="num mr-auto text-text-muted max-lg:order-last max-lg:w-full">
              <span className="font-semibold text-text">{count >= 60 ? '60+' : count}</span> {plural(count, t.works)}
            </p>

            <label className="max-lg:ml-auto">
              <span className="sr-only">{t.sort}</span>
              <select
                value={params.sort ?? 'new'}
                onChange={(e) => go({ ...params, sort: e.target.value === 'new' ? undefined : e.target.value })}
                className="field field-round min-h-11! w-auto! pr-10!"
              >
                {(Object.keys(SORTS) as SortKey[]).map((k) => (
                  <option key={k} value={k}>{SORTS[k][lang]}</option>
                ))}
              </select>
            </label>
          </div>

          {(picked.length > 0 || canSave || saved.length > 0) && (
            <div className="mb-6 flex flex-wrap items-center gap-2">
              {picked.map((p) => (
                <FilterLink key={p.label} go={go} next={p.next} label={`${t.remove}: ${p.label}`} className="chip bg-accent-soft! text-link!">
                  {p.label}
                  <IconClose className="size-4" />
                </FilterLink>
              ))}
              {picked.length > 1 && (
                <FilterLink go={go} next={{ q: params.q, sort: params.sort }} className="btn btn-quiet btn-sm">{t.reset}</FilterLink>
              )}
              {canSave && (
                <button type="button" onClick={save} className="btn btn-quiet btn-sm">{t.save}</button>
              )}
              {saved.map((s) => (
                <span key={s.href} className="chip py-0! pr-1!" data-on={s.href === href ? '' : undefined}>
                  <Link href={s.href} prefetch={false} scroll={false} className="inline-flex min-h-10 items-center">{s.name}</Link>
                  <button
                    type="button"
                    aria-label={`${t.forget}: ${s.name}`}
                    onClick={() => setSaved(saved.filter((x) => x.href !== s.href))}
                    className="drop drop-ink grid size-9 place-items-center rounded-full opacity-70 hover:opacity-100"
                  >
                    <IconClose className="size-4" />
                  </button>
                </span>
              ))}
            </div>
          )}

          <div aria-busy={pending} className={`transition-opacity duration-200 ${pending ? 'opacity-45' : ''}`}>
            {children}
          </div>
        </div>
      </div>

      <Modal open={sheet} onClose={() => setSheet(false)} title={t.filters} closeLabel={dict.request.close}>
        {panel}
        <div className="sticky bottom-0 mt-6 flex gap-2">
          <button type="button" className="btn btn-primary btn-lg flex-1" aria-busy={pending || undefined} onClick={() => setSheet(false)}>
            {t.apply} {count >= 60 ? '60+' : count} {plural(count, t.works)}
          </button>
        </div>
      </Modal>
    </>
  )
}

type Go = (next: CatalogParams) => void

/** Ссылка-фильтр: с кодом меняет каталог на месте, без кода просто открывается. */
function FilterLink({ go, next, on, label, className, children }: {
  go: Go
  next: CatalogParams
  on?: boolean
  label?: string
  className: string
  children: React.ReactNode
}) {
  return (
    <Link
      href={catalogHref(next)}
      prefetch={false}
      aria-current={on || undefined}
      aria-label={label}
      className={className}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return
        e.preventDefault()
        go(next)
      }}
    >
      {children}
    </Link>
  )
}

/** Поиск ищет сам, через полсекунды после последней буквы. */
function SearchField({ params, go, texts, busy }: { params: CatalogParams; go: Go; texts: Dict['catalog']; busy: boolean }) {
  const dict = useDict()
  const [value, setValue] = useState(params.q ?? '')
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const send = (q: string) => {
    clearTimeout(timer.current)
    if (q.trim() !== (params.q ?? '')) go({ ...params, q: q.trim() || undefined })
  }

  return (
    <form
      role="search"
      action="/catalog"
      onSubmit={(e) => {
        e.preventDefault()
        send(value)
      }}
      className="glass flex w-full items-center rounded-full! sm:w-96"
    >
      <IconSearch className={`ml-5 size-5 shrink-0 text-text-muted ${busy ? 'animate-pulse' : ''}`} />
      <input
        type="search"
        name="q"
        value={value}
        enterKeyHint="search"
        placeholder={texts.searchPlaceholder}
        aria-label={texts.searchPlaceholder}
        onChange={(e) => {
          const q = e.target.value
          setValue(q)
          clearTimeout(timer.current)
          timer.current = setTimeout(() => send(q), 500)
        }}
        className="min-h-13 min-w-0 flex-1 rounded-full bg-transparent px-3 outline-none placeholder:text-text-muted [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          aria-label={dict.request.close}
          onClick={() => {
            setValue('')
            send('')
          }}
          className="btn btn-quiet btn-icon mr-1"
        >
          <IconClose />
        </button>
      )}
    </form>
  )
}

function FilterPanel({ params, go, texts: t }: { params: CatalogParams; go: Go; texts: Dict['catalog'] }) {
  const dict = useDict()
  const lang = dict.code === 'uz' ? 'uz' : 'ru'

  return (
    <div className="space-y-6">
      <div>
        <div className="label">{t.type}</div>
        <div className="segmented flex w-full">
          {Object.keys(PRODUCT_TYPES).map((value) => (
            <FilterLink key={value} go={go} next={toggled(params, 'type', value)} on={params.type === value} className="px-2!">
              {dict.productTypes[value as keyof typeof PRODUCT_TYPES]}
            </FilterLink>
          ))}
        </div>
      </div>

      <PriceFields key={`${params.price_min}-${params.price_max}`} params={params} go={go} texts={t} />

      <label className="block">
        <span className="label">{t.district}</span>
        <select
          value={params.district ?? ''}
          onChange={(e) => go({ ...params, district: e.target.value || undefined })}
          className="field"
        >
          <option value="">{t.anyDistrict}</option>
          {DISTRICTS.map((d) => (
            <option key={d} value={d}>{districtIn(dict, d)}</option>
          ))}
        </select>
      </label>

      <div>
        <div className="label">{CHOICE_GROUPS.color[lang]}</div>
        <div className="flex flex-wrap gap-1">
          {CHOICE_GROUPS.color.options.map((option) => {
            const on = params.color === option.key
            return (
              <FilterLink
                key={option.key}
                go={go}
                next={toggled(params, 'color', option.key)}
                on={on}
                label={option[lang]}
                className={`press hover:scale-110 grid size-11 place-items-center rounded-full ${on ? 'ring-2 ring-link' : ''}`}
              >
                <span
                  data-tip={option[lang]}
                  className="grid size-8 place-items-center rounded-full shadow-[inset_0_1px_3px_rgb(0_0_0/0.25),0_0_0_1px_var(--line)]"
                  style={{ background: SWATCH[option.key] }}
                >
                  {on && <IconCheck className={`size-4 ${['white', 'beige'].includes(option.key) ? 'text-ink-deep' : 'text-white'}`} />}
                </span>
              </FilterLink>
            )
          })}
        </div>
      </div>

      {CHOICE_KEYS.filter((k) => k !== 'color').map((key) => {
        const group = CHOICE_GROUPS[key]
        return (
          <details key={key} open={Boolean(params[key]) || key === 'room'} className="group/d">
            <summary className="press flex min-h-9 items-center justify-between text-[0.9375rem] font-semibold text-text">
              {group[lang]}
              <IconChevron className="size-4 rotate-90 text-text-muted transition-transform duration-200 group-open/d:-rotate-90" />
            </summary>
            <div className="flex flex-wrap gap-1.5 pt-2">
              {group.options.map((option) => (
                <FilterLink
                  key={option.key}
                  go={go}
                  next={toggled(params, key, option.key)}
                  on={params[key] === option.key}
                  className="chip min-h-9! px-3.5! text-[0.9375rem]! pointer-coarse:min-h-11!"
                >
                  {option[lang]}
                </FilterLink>
              ))}
            </div>
          </details>
        )
      })}
    </div>
  )
}

/** Цена: пробелы между тысячами ставятся сами, ищем после паузы. */
function PriceFields({ params, go, texts: t }: { params: CatalogParams; go: Go; texts: Dict['catalog'] }) {
  const [min, setMin] = useState(spaced(params.price_min))
  const [max, setMax] = useState(spaced(params.price_max))
  const clean = (v: string) => v.replace(/\D/g, '').slice(0, 10)

  const send = () => {
    const next = { price_min: clean(min) || undefined, price_max: clean(max) || undefined }
    if (next.price_min !== params.price_min || next.price_max !== params.price_max) go({ ...params, ...next })
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        send()
      }}
    >
      <div className="label">{t.price}</div>
      <div className="grid grid-cols-2 gap-2">
        <input name="price_min" inputMode="numeric" enterKeyHint="search" value={min} onChange={(e) => setMin(spaced(clean(e.target.value)))} onBlur={send} placeholder={t.priceFrom} aria-label={`${t.price}, ${t.priceFrom}`} className="field num px-3!" />
        <input name="price_max" inputMode="numeric" enterKeyHint="search" value={max} onChange={(e) => setMax(spaced(clean(e.target.value)))} onBlur={send} placeholder={t.priceTo} aria-label={`${t.price}, ${t.priceTo}`} className="field num px-3!" />
      </div>
      {/* Форма с двумя полями уходит по Enter, только если есть кнопка отправки */}
      <button type="submit" className="sr-only" tabIndex={-1}>{t.apply}</button>
    </form>
  )
}
