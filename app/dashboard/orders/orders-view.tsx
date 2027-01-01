'use client'

import { useMemo, useOptimistic, useRef, useState, useTransition } from 'react'
import { IconBoard, IconCalendar, IconClose, IconList, IconPhone, IconPlus, IconSearch, IconTrash } from '@/components/ui-icons'
import { IconButton } from '@/components/ui/button'
import { Menu } from '@/components/ui/menu'
import { EmptyState, ScreenTitle } from '@/components/ui/states'
import { toast, toastUndo } from '@/components/ui/toast'
import { formatPhone, telHref } from '@/lib/constants'
import { plural } from '@/lib/i18n'
import { BOARD_STATUSES, ORDER_STATUSES, STATUS_STYLES, type OrderStatus } from '@/lib/orders'
import type { OrderWithClient } from '@/lib/types'
import { useHotkeys } from '@/lib/use-hotkeys'
import { useMedia, useStored } from '@/lib/use-stored'
import { visitDay, waiting } from '@/lib/when'
import { deleteOrders, moveOrders } from './actions'
import { NewOrder } from './new-order'
import { OrderPanel } from './order-panel'

type Sort = 'new' | 'old' | 'price'
type Prefs = { view?: 'board' | 'list'; sort: Sort }
const DEFAULTS: Prefs = { sort: 'new' }
const SORTS: Record<Sort, string> = { new: 'Сначала новые', old: 'Кто дольше ждёт', price: 'Дороже' }
const ALL = Object.keys(ORDER_STATUSES) as OrderStatus[]

const money = (n: number) => `${n.toLocaleString('ru-RU')} сум`
const orderWord = (n: number) => plural(n, ['заказ', 'заказа', 'заказов'])

/**
 * Заказы мастера: доска по этапам или список. Карточку перетаскивают мышью,
 * а в списке и на телефоне этап меняют в самой строке. Всё можно вернуть.
 */
export function OrdersView({
  orders: saved,
  now,
  openId,
  startNew,
  startStatus,
}: {
  orders: OrderWithClient[]
  now: number
  openId?: number
  startNew?: boolean
  startStatus?: OrderStatus
}) {
  const [prefs, setPrefs] = useStored<Prefs>('mebel:orders', DEFAULTS)
  const [, startTransition] = useTransition()
  const [orders, moveLocal] = useOptimistic(saved, (list, { ids, status }: { ids: number[]; status: OrderStatus }) =>
    list.map((o) => (ids.includes(o.id) ? { ...o, status } : o)),
  )
  const [gone, setGone] = useState<number[]>([])
  const [q, setQ] = useState('')
  const [stage, setStage] = useState<OrderStatus | undefined>(startStatus)
  const [picked, setPicked] = useState<number[]>([])
  const [opened, setOpened] = useState<number | undefined>(openId)
  const [creating, setCreating] = useState(Boolean(startNew))
  const [dragged, setDragged] = useState<number>()
  const [over, setOver] = useState<OrderStatus>()
  const [refused, setRefused] = useState(false)
  const search = useRef<HTMLInputElement>(null)

  // Пришли по ссылке с этапом: её показывает список, пока вид не выберут сами
  const view = stage && !prefs.view ? 'list' : prefs.view

  const wide = useMedia('(min-width: 64rem)')
  const seen = view ?? (wide ? 'board' : 'list')

  const shown = useMemo(() => {
    const word = q.trim().toLowerCase()
    const digits = word.replace(/\D/g, '')
    const list = orders.filter((o) => {
      if (gone.includes(o.id)) return false
      if (!word) return true
      const text = `${o.clients?.full_name ?? ''} ${o.title ?? ''} ${o.products?.title ?? ''} ${o.comment ?? ''}`.toLowerCase()
      return text.includes(word) || (digits.length > 2 && (o.clients?.phone ?? '').includes(digits))
    })
    if (prefs.sort === 'old') return list.toReversed()
    if (prefs.sort === 'price') return list.toSorted((a, b) => (b.total_price ?? 0) - (a.total_price ?? 0))
    return list
  }, [orders, gone, q, prefs.sort])

  function send(ids: number[], status: OrderStatus) {
    startTransition(async () => {
      moveLocal({ ids, status })
      const { error } = await moveOrders(ids, status)
      if (error) toast(error, { tone: 'error' })
    })
  }

  function move(ids: number[], status: OrderStatus) {
    const before = orders.filter((o) => ids.includes(o.id) && o.status !== status)
    if (!before.length) return
    send(before.map((o) => o.id), status)
    setPicked([])
    toast(before.length === 1 ? `Этап: ${ORDER_STATUSES[status].toLowerCase()}` : `${before.length} ${orderWord(before.length)}: ${ORDER_STATUSES[status].toLowerCase()}`, {
      action: {
        label: 'Вернуть',
        run: () => {
          for (const from of ALL) {
            const back = before.filter((o) => o.status === from).map((o) => o.id)
            if (back.length) send(back, from)
          }
        },
      },
    })
  }

  function remove(ids: number[]) {
    setGone((g) => [...g, ...ids])
    setPicked([])
    setOpened(undefined)
    const restore = () => setGone((g) => g.filter((id) => !ids.includes(id)))
    toastUndo(ids.length === 1 ? 'Заказ удалён' : `Удалено: ${ids.length} ${orderWord(ids.length)}`, {
      undo: restore,
      commit: async () => {
        const { error } = await deleteOrders(ids)
        if (error) {
          restore()
          toast(error, { tone: 'error' })
        }
      },
    })
  }

  useHotkeys({
    KeyN: () => setCreating(true),
    Slash: () => search.current?.focus(),
    KeyV: () => setPrefs({ ...prefs, view: seen === 'list' ? 'board' : 'list' }),
    Escape: () => setPicked([]),
  })

  const count = (status: OrderStatus) => shown.filter((o) => o.status === status).length
  const inList = stage ? shown.filter((o) => o.status === stage) : shown
  const open = (id: number) => setOpened(id)
  const columns: OrderStatus[] = refused || dragged ? [...BOARD_STATUSES, 'cancelled'] : BOARD_STATUSES

  return (
    <>
      <ScreenTitle title="Заказы">
        <button type="button" onClick={() => setCreating(true)} className="btn btn-primary">
          <IconPlus />
          Записать заказ
          <span className="kbd bg-white/15! text-white! shadow-none! max-lg:hidden">N</span>
        </button>
      </ScreenTitle>

      {saved.length === 0 ? (
        <EmptyState
          title="Заказов пока нет"
          text="Заявки придут сами, когда покупатель напишет вам со страницы мастерской. Позвонили напрямую? Запишите клиента, чтобы не забыть перезвонить."
        >
          <button type="button" onClick={() => setCreating(true)} className="btn btn-primary">Записать первый заказ</button>
        </EmptyState>
      ) : (
        <>
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <label className="glass flex min-w-0 flex-1 items-center rounded-full! max-sm:basis-full sm:max-w-88">
              <IconSearch className="ml-4 size-5 shrink-0 text-text-muted" />
              <input
                ref={search}
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Имя, телефон, что заказали"
                aria-label="Поиск по заказам"
                className="min-h-11 min-w-0 flex-1 rounded-full bg-transparent px-3 outline-none placeholder:text-text-muted"
              />
            </label>

            <div className="segmented" role="group" aria-label="Вид">
              <button type="button" data-tip="Доска" aria-label="Доска" aria-pressed={seen === 'board'} onClick={() => setPrefs({ ...prefs, view: 'board' })} className="px-3.5!"><IconBoard /></button>
              <button type="button" data-tip="Список" aria-label="Список" aria-pressed={seen === 'list'} onClick={() => setPrefs({ ...prefs, view: 'list' })} className="px-3.5!"><IconList /></button>
            </div>

            <select value={prefs.sort} aria-label="Порядок" onChange={(e) => setPrefs({ ...prefs, sort: e.target.value as Sort })} className="field field-round min-h-11! w-auto! pr-10!">
              {(Object.keys(SORTS) as Sort[]).map((k) => <option key={k} value={k}>{SORTS[k]}</option>)}
            </select>
          </div>

          {/* Вид ещё не выбирали: на компьютере доска, на телефоне список */}
          {view !== 'list' && (
            <div className={view ? '' : 'max-lg:hidden'}>
              <div className="rail -mx-4 items-stretch gap-3! px-4 pb-4! sm:-mx-6 sm:px-6">
                {columns.map((status) => {
                  const list = shown.filter((o) => o.status === status)
                  const sum = list.reduce((s, o) => s + (o.total_price ?? 0), 0)
                  return (
                    <section
                      key={status}
                      aria-label={ORDER_STATUSES[status]}
                      onDragOver={(e) => {
                        e.preventDefault()
                        if (over !== status) setOver(status)
                      }}
                      onDrop={() => {
                        if (dragged) move([dragged], status)
                        setDragged(undefined)
                        setOver(undefined)
                      }}
                      className={`well flex min-h-96 w-[17.5rem] flex-col rounded-3xl! p-2.5 transition-[background-color,box-shadow] xl:min-w-0 xl:flex-1! xl:basis-60! ${
                        dragged && over === status ? 'bg-accent-soft! shadow-[inset_0_0_0_2px_var(--link)]!' : ''
                      }`}
                    >
                      <div className="flex min-h-9 items-center gap-2 px-2">
                        <h2 className="font-bold text-text">{ORDER_STATUSES[status]}</h2>
                        <span className="num text-text-muted">{list.length || ''}</span>
                      </div>
                      {sum > 0 && <div className="num px-2 pb-1 text-[0.9375rem] text-text-muted">{money(sum)}</div>}
                      <div className="mt-1.5 flex flex-col gap-2">
                        {list.map((order) => (
                          <article
                            key={order.id}
                            draggable
                            onDragStart={(e) => {
                              e.dataTransfer.effectAllowed = 'move'
                              e.dataTransfer.setData('text/plain', String(order.id))
                              // Доска меняется на следующем шаге: иначе Chrome сразу обрывает перетаскивание
                              setTimeout(() => setDragged(order.id))
                            }}
                            // Нажимается вся карточка, а клавиатурой — кнопка с именем. Растянутая кнопка мешала бы тащить в Firefox
                            onClick={(e) => {
                              if (!(e.target as HTMLElement).closest('a, button')) open(order.id)
                            }}
                            onDragEnd={() => {
                              setDragged(undefined)
                              setOver(undefined)
                            }}
                            className={`surface relative cursor-grab rounded-[18px]! p-3.5 transition-[opacity,translate] hover:-translate-y-0.5 active:cursor-grabbing ${dragged === order.id ? 'opacity-40' : ''}`}
                          >
                            <button type="button" onClick={() => open(order.id)} className="block w-full text-left font-semibold text-text">
                              {order.clients?.full_name ?? 'Без имени'}
                            </button>
                            <p className="mt-0.5 line-clamp-2 text-[0.9375rem] text-text-muted">{order.title ?? order.products?.title ?? 'Заявка'}</p>
                            <div className="mt-2.5 flex items-end justify-between gap-2">
                              <div className="min-w-0 text-[0.9375rem]">
                                {order.total_price ? <div className="num font-semibold text-text">{money(order.total_price)}</div> : null}
                                <Due order={order} now={now} />
                              </div>
                              <Call order={order} />
                            </div>
                          </article>
                        ))}
                      </div>
                    </section>
                  )
                })}
              </div>
              {count('cancelled') > 0 && (
                <button type="button" onClick={() => setRefused(!refused)} className="btn btn-quiet btn-sm">
                  {refused ? 'Спрятать отказы' : `Показать отказы: ${count('cancelled')}`}
                </button>
              )}
            </div>
          )}

          {view !== 'board' && (
            <div className={view ? '' : 'lg:hidden'}>
              <div className="rail -mx-4 mb-4 px-4 sm:-mx-6 sm:px-6">
                <button type="button" aria-pressed={!stage} onClick={() => setStage(undefined)} className="chip">Все <span className="num opacity-70">{shown.length}</span></button>
                {ALL.map((s) => (
                  <button key={s} type="button" aria-pressed={stage === s} onClick={() => setStage(stage === s ? undefined : s)} className="chip">
                    {ORDER_STATUSES[s]} {count(s) > 0 && <span className="num opacity-70">{count(s)}</span>}
                  </button>
                ))}
              </div>

              {inList.length === 0 ? (
                <p className="surface px-6 py-10 text-center text-text-muted">{q ? 'Ничего не нашли. Попробуйте часть имени или номера.' : 'На этом этапе заказов нет.'}</p>
              ) : (
                <div className="surface rows overflow-hidden">
                  <label className="row min-h-12 py-2! text-text-muted">
                    <input
                      type="checkbox"
                      className="check"
                      checked={picked.length > 0 && picked.length === inList.length}
                      ref={(el) => {
                        if (el) el.indeterminate = picked.length > 0 && picked.length < inList.length
                      }}
                      onChange={(e) => setPicked(e.target.checked ? inList.map((o) => o.id) : [])}
                    />
                    Выбрать все
                  </label>
                  {inList.map((order) => (
                    <div key={order.id} className={`row row-hover relative flex-wrap ${picked.includes(order.id) ? 'bg-accent-soft/50' : ''}`}>
                      <input
                        type="checkbox"
                        aria-label={`Выбрать: ${order.clients?.full_name ?? 'без имени'}`}
                        checked={picked.includes(order.id)}
                        onChange={(e) => setPicked(e.target.checked ? [...picked, order.id] : picked.filter((id) => id !== order.id))}
                        className="check relative z-10"
                      />
                      <div className="min-w-0 flex-1 basis-40">
                        <button type="button" onClick={() => open(order.id)} className="block max-w-full truncate text-left font-semibold text-text after:absolute after:inset-0">
                          {order.clients?.full_name ?? 'Без имени'}
                        </button>
                        <p className="truncate text-[0.9375rem] text-text-muted">{order.title ?? order.products?.title ?? 'Заявка'}</p>
                      </div>
                      <div className="w-36 text-[0.9375rem] max-md:order-4 max-md:ml-9 max-md:w-auto max-md:flex-1">
                        {order.total_price ? <div className="num font-semibold text-text">{money(order.total_price)}</div> : null}
                        <Due order={order} now={now} />
                      </div>
                      <div className="relative z-10 max-md:order-5">
                        <Menu
                          label="Сменить этап"
                          triggerClass={`drop drop-ink badge ${STATUS_STYLES[order.status]} min-h-9 cursor-pointer px-3.5! pointer-coarse:min-h-11`}
                          trigger={ORDER_STATUSES[order.status] ?? order.status}
                        >
                          <StageItems current={order.status} onPick={(s) => move([order.id], s)} />
                        </Menu>
                      </div>
                      <Call order={order} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Выбрали несколько: действия всплывают внизу, рядом с рукой */}
      {picked.length > 0 && (
        <div className="fixed inset-x-0 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-40 flex justify-center px-4 lg:bottom-6 lg:pl-64">
          <div className="glass-sheet animate-fade flex items-center gap-1.5 rounded-full! py-1.5 pl-5 pr-1.5">
            <span className="num mr-1 font-semibold">{picked.length}<span className="max-sm:hidden"> {orderWord(picked.length)}</span></span>
            <Menu up label="Перевести на этап" triggerClass="btn btn-primary" trigger="На этап">
              <StageItems onPick={(s) => move(picked, s)} />
            </Menu>
            <IconButton look="danger" label="Удалить" onClick={() => remove(picked)}><IconTrash /></IconButton>
            <IconButton look="quiet" label="Снять выбор" onClick={() => setPicked([])}><IconClose /></IconButton>
          </div>
        </div>
      )}

      <OrderPanel
        order={orders.find((o) => o.id === opened && !gone.includes(o.id))}
        onClose={() => setOpened(undefined)}
        onMove={(status) => opened && move([opened], status)}
        onDelete={() => opened && remove([opened])}
      />
      <NewOrder open={creating} onClose={() => setCreating(false)} />
    </>
  )
}

/** Замер, если он впереди, иначе сколько заказ лежит */
function Due({ order, now }: { order: OrderWithClient; now: number }) {
  if (order.measurement_visit_date && ['new', 'contacted', 'measurement'].includes(order.status)) {
    return (
      <div className="flex items-center gap-1.5 text-status-process">
        <IconCalendar className="size-4" />
        {visitDay(order.measurement_visit_date, now)}
      </div>
    )
  }
  return <div className="text-text-muted">{waiting(order.created_at, now)}</div>
}

function Call({ order }: { order: OrderWithClient }) {
  const phone = order.clients?.phone
  if (!phone) return null
  return (
    <a
      href={telHref(phone)}
      aria-label={`Позвонить: ${formatPhone(phone)}`}
      data-tip={formatPhone(phone)}
      draggable={false}
      className={`btn btn-icon relative z-10 ${order.status === 'new' ? 'btn-primary' : 'btn-glass'}`}
    >
      <IconPhone />
    </a>
  )
}

function StageItems({ current, onPick }: { current?: OrderStatus; onPick: (s: OrderStatus) => void }) {
  return ALL.filter((s) => s !== current).map((s) => (
    <button key={s} type="button" role="menuitem" className="menu-item" onClick={() => onPick(s)}>{ORDER_STATUSES[s]}</button>
  ))
}
