'use client'

import { useState, useTransition } from 'react'
import { IconClose, IconEdit } from '@/components/ui-icons'
import { suggestDescription, type DescriptionState } from './ai-actions'

/* Готовые ответы на то, что покупатель в Ташкенте спрашивает первым делом.
   Мастеру быстрее нажать, чем печатать, а профиль от этого сразу крепче. */
const ADVANTAGES = [
  'Бесплатный замер',
  'Доставка и установка',
  'Работаем по договору',
  'Свой цех',
  '3D-проект до заказа',
  'Рассрочка',
  'Выезд по всему Ташкенту',
  'Гарантийное обслуживание',
]

function Field({
  label,
  hint,
  placeholder,
  value,
  onChange,
}: {
  label: string
  hint?: string
  placeholder: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="field"
      />
      {hint && <span className="hint">{hint}</span>}
    </label>
  )
}

/**
 * Помощник для профиля мастерской.
 *
 * Вопросы подобраны не «чтобы был текст», а по тому, что покупатель мебели
 * в Ташкенте выясняет перед звонком: сроки, гарантия, замер, от какой цены.
 * Ответы идут и в текст, и в советы — где профиль ещё дырявый.
 */
export function AiDescription({
  companyName,
  workType,
  onUse,
}: {
  companyName: string
  workType: string
  onUse: (text: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [state, setState] = useState<DescriptionState>({})
  const [pending, startTransition] = useTransition()

  const [years, setYears] = useState('')
  const [makes, setMakes] = useState('')
  const [materials, setMaterials] = useState('')
  const [warranty, setWarranty] = useState('')
  const [term, setTerm] = useState('')
  const [priceFrom, setPriceFrom] = useState('')
  const [chosen, setChosen] = useState<string[]>([])
  const [extra, setExtra] = useState('')

  function toggle(item: string) {
    setChosen((current) =>
      current.includes(item) ? current.filter((value) => value !== item) : [...current, item],
    )
  }

  /*
   * Вставка должна быть видимой: текст уходит в поле профиля, помощник
   * закрывается, страница прокручивается к этому полю и оно на миг
   * подсвечивается. Иначе человек нажимает и не понимает, сработало ли.
   */
  function use() {
    onUse(state.text ?? '')
    setOpen(false)

    requestAnimationFrame(() => {
      const field = document.getElementById('company-description')
      if (!field) return

      field.scrollIntoView({ behavior: 'smooth', block: 'center' })
      field.classList.add('flash')
      setTimeout(() => field.classList.remove('flash'), 1200)
    })
  }

  function write() {
    const data = new FormData()
    data.set('name', companyName)
    data.set('work_type', workType)
    data.set('years', years)
    data.set('makes', makes)
    data.set('materials', materials)
    data.set('warranty', warranty)
    data.set('term', term)
    data.set('price_from', priceFrom)
    data.set('advantages', chosen.join(', '))
    data.set('extra', extra)

    startTransition(async () => {
      setState(await suggestDescription({}, data))
    })
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn btn-glass"
      >
        <IconEdit />
        Помочь с текстом
      </button>
    )
  }

  return (
    <div className="well animate-fade rounded-3xl! p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="font-semibold text-text">Помощник напишет за вас</div>
          <p className="mt-1 text-[0.9375rem] leading-relaxed text-text-muted">
            Это то, что покупатель выясняет перед звонком. Ответьте коротко, помощник
            соберёт текст и подскажет, что ещё добавить, чтобы звонили чаще.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Закрыть"
          className="btn btn-quiet btn-icon -mr-2 -mt-2"
        >
          <IconClose />
        </button>
      </div>

      {/* Не форма: блок живёт внутри формы профиля, вложенные формы браузер не пускает */}
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Field
          label="Сколько лет работаете"
          placeholder="7 лет"
          value={years}
          onChange={setYears}
        />
        <Field
          label="Что делаете чаще всего"
          hint="Чем уже специализация, тем охотнее звонят"
          placeholder="кухни и шкафы-купе"
          value={makes}
          onChange={setMakes}
        />
        <Field
          label="Материалы и фурнитура"
          hint="Названия брендов внушают доверие"
          placeholder="МДФ, ЛДСП Egger, фурнитура Blum"
          value={materials}
          onChange={setMaterials}
        />
        <Field
          label="Гарантия"
          placeholder="2 года на фурнитуру"
          value={warranty}
          onChange={setWarranty}
        />
        <Field
          label="Срок изготовления"
          hint="Первый вопрос почти каждого клиента"
          placeholder="3 недели на кухню"
          value={term}
          onChange={setTerm}
        />
        <Field
          label="Цена от"
          hint="Отсекает тех, кто искал дешевле, вам меньше пустых звонков"
          placeholder="от 4 000 000 сум за погонный метр"
          value={priceFrom}
          onChange={setPriceFrom}
        />

        <div className="sm:col-span-2">
          <span className="label">Что входит: нажмите на своё</span>
          <div className="flex flex-wrap gap-2">
            {ADVANTAGES.map((item) => {
              const active = chosen.includes(item)

              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggle(item)}
                  aria-pressed={active}
                  className="chip"
                >
                  {item}
                </button>
              )
            })}
          </div>
        </div>

        {/*
          Место для подробностей выделяем заметнее остальных полей: это
          единственное, где мастер пишет своими словами, и именно это
          делает текст непохожим на соседей по каталогу.
        */}
        <label className="block sm:col-span-2">
          <span className="label">Подробности своими словами</span>
          <span className="hint mb-2 mt-0!">
            Всё, что не влезло выше: чем гордитесь, с кем работаете, что умеете особенного
          </span>
          <textarea
            rows={3}
            value={extra}
            onChange={(event) => setExtra(event.target.value)}
            placeholder="Делаем сложные угловые кухни, работаем с дизайнерами, есть свой сборщик"
            className="field"
          />
        </label>

        <div className="sm:col-span-2">
          <button
            type="button"
            onClick={write}
            disabled={pending}
            aria-busy={pending || undefined}
            className="btn btn-primary"
          >
            Написать текст и советы
          </button>
        </div>
      </div>

      {state.error && (
        <p className="note note-error mt-4">
          {state.error}
        </p>
      )}

      {state.text && (
        <div className="animate-fade surface mt-4 p-5">
          <div className="label">Текст о мастерской</div>
          <p className="mt-2 whitespace-pre-line leading-relaxed text-text">{state.text}</p>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={use}
              className="btn btn-primary"
            >
              Вставить в профиль
            </button>
            <button
              type="button"
              onClick={write}
              disabled={pending}
              className="btn btn-glass"
            >
              Другой вариант
            </button>
            <span className="text-sm text-text-muted">
              Перечитайте и поправьте, если что-то не так
            </span>
          </div>
        </div>
      )}

      {state.tips && state.tips.length > 0 && (
        <div className="animate-fade surface mt-3 p-5">
          <div className="text-[0.9375rem] font-semibold text-link">
            Чтобы звонили чаще
          </div>
          <ul className="mt-3 space-y-2.5">
            {state.tips.map((tip, index) => (
              <li key={tip} className="flex gap-3 text-[0.9375rem] leading-relaxed text-text">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-link">
                  {index + 1}
                </span>
                {tip}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
