'use client'

import Link from 'next/link'
import { useRef, useState, useTransition } from 'react'
import { PhotoViewer, type ViewerPhoto } from '@/components/photo-viewer'
import { IconCheck, IconClose, IconPhone } from '@/components/ui-icons'
import { IconButton } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { EmptyState, ScreenTitle } from '@/components/ui/states'
import { toast, toastUndo } from '@/components/ui/toast'
import { formatPhone, formatPrice, telHref, WORK_TYPES } from '@/lib/constants'
import { plural } from '@/lib/i18n'
import type { ProductAttributes } from '@/lib/attributes'
import type { Company } from '@/lib/types'
import { useHotkeys } from '@/lib/use-hotkeys'
import { decideCompany, decideProducts } from '../actions'

export type PendingProduct = {
  id: number
  title: string
  description: string | null
  price: number | null
  price_from: boolean
  attributes: ProductAttributes | null
  currency: string
  created_at: string
  moderation_verdict: string | null
  moderation_reason: string | null
  companies: { id: number; name: string; slug: string | null } | null
  product_images: { url: string; sort_order: number | null }[] | null
}
type PendingCompany = Pick<Company, 'id' | 'name' | 'logo_url' | 'work_type' | 'district' | 'phone_public' | 'description' | 'created_at'> & { works: number }
type Tab = 'works' | 'companies'

const date = (iso: string) => new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', timeZone: 'Asia/Tashkent' })
const works = (n: number) => plural(n, ['работа', 'работы', 'работ'])

/**
 * Очередь на проверку. Решение убирает строку сразу.
 * Работы меняются в базе тут же, «Отменить» возвращает их в очередь.
 * Мастерская ждёт шесть секунд: после решения мастеру уходит сообщение, а его уже не вернуть.
 */
export function ApprovalsView({ problem, products, companies, start }: { problem: string | null; products: PendingProduct[]; companies: PendingCompany[]; start: Tab }) {
  const [tab, setTab] = useState<Tab>(start)
  const [hidden, setHidden] = useState<string[]>([])
  const [picked, setPicked] = useState<number[]>([])
  const [current, setCurrent] = useState(-1)
  const [refusing, setRefusing] = useState<PendingCompany | null>(null)
  const [photos, setPhotos] = useState<ViewerPhoto[]>([])
  const [photo, setPhoto] = useState<number | null>(null)
  const [, run] = useTransition()
  const list = useRef<HTMLUListElement>(null)

  const shownWorks = products.filter((p) => !hidden.includes(`w${p.id}`))
  const shownCompanies = companies.filter((c) => !hidden.includes(`c${c.id}`))
  const hide = (keys: string[]) => setHidden((old) => [...old, ...keys])
  const show = (keys: string[]) => setHidden((old) => old.filter((k) => !keys.includes(k)))

  function decideWorks(ids: number[], status: 'active' | 'hidden') {
    if (!ids.length) return
    const keys = ids.map((id) => `w${id}`)
    hide(keys)
    setPicked((old) => old.filter((id) => !ids.includes(id)))
    setCurrent((i) => Math.min(i, shownWorks.length - ids.length - 1))
    const sent = decideProducts(ids, status).catch(() => ({ error: 'Нет связи. Решение не сохранилось.' }))
    run(async () => {
      const { error } = await sent
      if (!error) return
      show(keys)
      toast(error, { tone: 'error' })
    })
    const text = status === 'active' ? 'В каталоге' : 'Отклонено'
    toast(ids.length === 1 ? `${text}: ${products.find((p) => p.id === ids[0])?.title ?? 'работа'}` : `${text}: ${ids.length} ${works(ids.length)}`, {
      action: {
        label: 'Вернуть',
        run: () => {
          show(keys)
          run(async () => {
            await sent
            const { error } = await decideProducts(ids, 'pending').catch(() => ({ error: 'Нет связи. Вернуть не получилось.' }))
            if (error) toast(error, { tone: 'error' })
          })
        },
      },
    })
  }

  function decideShop(company: PendingCompany, status: 'active' | 'blocked', note = '') {
    const keys = [`c${company.id}`]
    hide(keys)
    setCurrent((i) => Math.min(i, shownCompanies.length - 2))
    toastUndo(status === 'active' ? `«${company.name}» будет в каталоге` : `«${company.name}» отклонена`, {
      undo: () => show(keys),
      commit: async () => {
        const { error } = await decideCompany(company.id, status, note).catch(() => ({ error: 'Нет связи. Решение не сохранилось.' }))
        if (!error) return
        show(keys)
        toast(error, { tone: 'error' })
      },
    })
  }

  function step(by: number) {
    const count = tab === 'works' ? shownWorks.length : shownCompanies.length
    if (!count) return
    const next = Math.min(count - 1, Math.max(0, current + by))
    setCurrent(next)
    list.current?.children[next]?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }
  const work = tab === 'works' ? shownWorks[current] : undefined
  const shop = tab === 'companies' ? shownCompanies[current] : undefined
  const toggle = (id: number) => setPicked((old) => (old.includes(id) ? old.filter((x) => x !== id) : [...old, id]))

  useHotkeys({
    KeyJ: () => step(1),
    KeyK: () => step(-1),
    KeyX: () => work && toggle(work.id),
    KeyA: () => {
      if (picked.length) decideWorks(picked, 'active')
      else if (work) decideWorks([work.id], 'active')
      else if (shop) decideShop(shop, 'active')
    },
    KeyR: () => {
      if (picked.length) decideWorks(picked, 'hidden')
      else if (work) decideWorks([work.id], 'hidden')
      else if (shop) setRefusing(shop)
    },
    Escape: () => setPicked([]),
  })

  const open = (product: PendingProduct, index: number) => {
    setPhotos(sorted(product).map((i) => ({ url: i.url, title: product.title })))
    setPhoto(index)
  }
  const swap = (next: Tab) => {
    setTab(next)
    setCurrent(-1)
    setPicked([])
  }

  return (
    <div className={picked.length ? 'pb-20' : ''}>
      <ScreenTitle title="Проверка" text="Работы без замечаний попадают в каталог сами. Здесь то, что нужно посмотреть вам." />
      {problem && <p className="note note-process mb-5">Автопроверка не работает: {problem}. Пока всё ждёт вас здесь.</p>}

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="segmented">
          <button type="button" aria-pressed={tab === 'works'} onClick={() => swap('works')}>Работы <span className="num">{shownWorks.length}</span></button>
          <button type="button" aria-pressed={tab === 'companies'} onClick={() => swap('companies')}>Мастерские <span className="num">{shownCompanies.length}</span></button>
        </div>
        <p className="flex items-center gap-2 text-[0.9375rem] text-text-muted max-lg:hidden">
          <kbd className="kbd">J</kbd><kbd className="kbd">K</kbd> вниз и вверх
          <kbd className="kbd ml-3">A</kbd> открыть
          <kbd className="kbd ml-3">R</kbd> отклонить
          {tab === 'works' && <><kbd className="kbd ml-3">X</kbd> выбрать</>}
        </p>
      </div>

      {tab === 'works' && (shownWorks.length === 0 ? (
        <EmptyState title="Работы разобраны" text="Сюда попадает то, в чём не уверена автопроверка, и работы, которые вы отклонили, а мастер исправил.">
          {shownCompanies.length > 0
            ? <button type="button" className="btn btn-primary" onClick={() => swap('companies')}>Перейти к мастерским</button>
            : <Link href="/admin" prefetch={false} className="btn btn-glass">К сводке</Link>}
        </EmptyState>
      ) : (
        <ul ref={list} className="surface rows">
          {shownWorks.map((product, i) => {
            const images = sorted(product)
            return (
              <li key={product.id} aria-current={current === i || undefined} className={`flex flex-wrap gap-x-5 gap-y-4 p-4 sm:p-5 ${current === i ? 'bg-accent-soft/50' : ''}`}>
                <div className="relative h-40 w-full shrink-0 sm:w-52">
                  {images[0] ? (
                    <button type="button" aria-label={`Фото: ${product.title}`} onClick={() => open(product, 0)} className="press size-full overflow-hidden rounded-2xl bg-sand">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={images[0].url} alt="" className="size-full object-cover" />
                    </button>
                  ) : (
                    <div className="flex size-full items-center justify-center rounded-2xl bg-sand text-status-error">Без фото</div>
                  )}
                  <label className="glass absolute! left-2 top-2 flex size-11 items-center justify-center rounded-full!">
                    <input type="checkbox" className="check" aria-label={`Выбрать: ${product.title}`} checked={picked.includes(product.id)} onChange={() => toggle(product.id)} />
                  </label>
                </div>

                <div className="min-w-0 flex-1 basis-72">
                  <h2 className="text-lg font-semibold text-text [overflow-wrap:anywhere]">{product.title}</h2>
                  <p className="text-text-muted">
                    {product.companies?.slug
                      ? <Link href={`/company/${product.companies.slug}`} prefetch={false} className="link">{product.companies.name}</Link>
                      : product.companies?.name ?? 'Мастерская удалена'}
                    , {date(product.created_at)}
                  </p>
                  <p className="num mt-1 font-semibold text-text">
                    {product.price ? formatPrice(product.price, product.price_from, product.attributes?.price_unit) : 'Цена не указана'}
                  </p>
                  {product.description && <p className="mt-2 line-clamp-4 max-w-prose text-text-muted">{product.description}</p>}
                  {/* Все снимки: чужое фото чаще прячут вторым или третьим */}
                  {images.length > 1 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {images.slice(1).map((image, k) => (
                        <button key={image.url} type="button" aria-label={`Фото ${k + 2}`} onClick={() => open(product, k + 1)} className="press size-16 overflow-hidden rounded-xl bg-sand">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={image.url} alt="" loading="lazy" className="size-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                  {product.moderation_reason && <p className="note note-process mt-3">{product.moderation_verdict !== 'reject' && <b>Автопроверка: </b>}{product.moderation_reason}</p>}
                </div>

                <div className="flex gap-2 max-sm:w-full sm:flex-col sm:gap-3">
                  <button type="button" className="btn btn-primary max-sm:flex-1" onClick={() => decideWorks([product.id], 'active')}><IconCheck />В каталог</button>
                  <button type="button" className="btn btn-danger max-sm:flex-1" onClick={() => decideWorks([product.id], 'hidden')}>Отклонить</button>
                </div>
              </li>
            )
          })}
        </ul>
      ))}

      {tab === 'companies' && (shownCompanies.length === 0 ? (
        <EmptyState title="Новых мастерских нет" text="Все заявки разобраны. Следующая появится здесь сама.">
          <Link href="/admin" prefetch={false} className="btn btn-glass">К сводке</Link>
        </EmptyState>
      ) : (
        <ul ref={list} className="surface rows">
          {shownCompanies.map((company, i) => (
            <li key={company.id} aria-current={current === i || undefined} className={`flex flex-wrap gap-x-5 gap-y-4 p-4 sm:p-5 ${current === i ? 'bg-accent-soft/50' : ''}`}>
              <div className="avatar size-16 overflow-hidden text-2xl">
                {company.logo_url
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={company.logo_url} alt="" className="size-full object-cover" />
                  : company.name.charAt(0)}
              </div>
              <div className="min-w-0 flex-1 basis-56">
                <h2 className="text-lg font-semibold text-text">
                  <Link href={`/admin/company/${company.id}`} prefetch={false} className="hover:text-link">{company.name}</Link>
                </h2>
                <p className="text-text-muted">
                  {[company.work_type && WORK_TYPES[company.work_type], company.district && `${company.district} район`, `заявка от ${date(company.created_at)}`, `${company.works} ${works(company.works)}`].filter(Boolean).join(', ')}
                </p>
                {company.description
                  ? <p className="mt-2 max-w-prose text-text-muted">{company.description}</p>
                  : <p className="mt-2 text-status-process">Описание не заполнено</p>}
                {company.phone_public
                  ? <a href={telHref(company.phone_public)} className="link num mt-1 inline-flex min-h-11 items-center gap-2"><IconPhone className="size-5" />{formatPhone(company.phone_public)}</a>
                  : <p className="mt-1 text-status-error">Телефон не указан</p>}
              </div>
              <div className="flex gap-2 max-sm:w-full sm:flex-col sm:gap-3">
                <button type="button" className="btn btn-primary max-sm:flex-1" onClick={() => decideShop(company, 'active')}><IconCheck />Одобрить</button>
                <button type="button" className="btn btn-danger max-sm:flex-1" onClick={() => setRefusing(company)}>Отклонить</button>
              </div>
            </li>
          ))}
        </ul>
      ))}

      {picked.length > 0 && (
        <div className="fixed inset-x-0 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-40 flex justify-center px-4 lg:bottom-6 lg:pl-64">
          <div className="glass-sheet animate-fade flex items-center gap-1.5 rounded-full! py-1.5 pl-5 pr-1.5">
            <span className="num mr-1 font-semibold">{picked.length}<span className="max-sm:hidden"> {works(picked.length)}</span></span>
            <button type="button" className="btn btn-primary" onClick={() => decideWorks(picked, 'active')}>В каталог</button>
            <button type="button" className="btn btn-danger" onClick={() => decideWorks(picked, 'hidden')}>Отклонить</button>
            <IconButton look="quiet" label="Снять выбор" onClick={() => setPicked([])}><IconClose /></IconButton>
          </div>
        </div>
      )}

      <Modal open={Boolean(refusing)} onClose={() => setRefusing(null)} title="Отклонить мастерскую?" subtitle={refusing?.name} width="30rem">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const note = String(new FormData(e.currentTarget).get('note') ?? '')
            if (refusing) decideShop(refusing, 'blocked', note)
            setRefusing(null)
          }}
        >
          <label className="block">
            <span className="label">Что исправить</span>
            <textarea name="note" rows={3} maxLength={1000} autoFocus className="field" placeholder="Например: добавьте телефон и описание" />
            <span className="hint">Мастер увидит это в кабинете и в Telegram.</span>
          </label>
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <button type="button" className="btn btn-glass" onClick={() => setRefusing(null)}>Отмена</button>
            <button type="submit" className="btn btn-danger">Отклонить</button>
          </div>
        </form>
      </Modal>

      <PhotoViewer photos={photos} index={photo} onMove={setPhoto} onClose={() => setPhoto(null)} />
    </div>
  )
}

const sorted = (product: PendingProduct) => (product.product_images ?? []).toSorted((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
