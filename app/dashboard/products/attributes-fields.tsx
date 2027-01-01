'use client'

import { CHOICE_GROUPS, type ChoiceKey, type ProductAttributes } from '@/lib/attributes'

/**
 * Характеристики работы в форме мастера.
 *
 * Это не анкета ради анкеты: по этим полям клиент находит работу через
 * поиск и фильтры. Поэтому объясняем это прямо в заголовке, а выбор
 * делаем в один тап — кнопки-варианты, а не выпадающие списки.
 */
export function AttributesFields({ value }: { value?: ProductAttributes | null }) {
  const a = value ?? {}

  return (
    <fieldset className="space-y-5 border-t border-line pt-6">
      <div>
        <h2 className="display text-2xl text-text">Характеристики</h2>
        <p className="mt-1 text-[0.9375rem] leading-relaxed text-text-muted">
          По ним клиенты находят вашу работу через поиск и фильтры: «кухня из МДФ в стиле лофт».
          Чем точнее заполнено, тем чаще работу открывают.
        </p>
      </div>

      {(Object.keys(CHOICE_GROUPS) as ChoiceKey[]).map((group) => (
        <div key={group}>
          <div className="label">{CHOICE_GROUPS[group].ru}</div>
          <div className="flex flex-wrap gap-2">
            {/* Пустой вариант нужен, чтобы можно было снять выбор */}
            <label className="cursor-pointer">
              <input type="radio" name={`attr_${group}`} value="" defaultChecked={!a[group]} className="sr-only" />
              <span className="chip">
                Не важно
              </span>
            </label>
            {CHOICE_GROUPS[group].options.map((option) => (
              <label key={option.key} className="cursor-pointer">
                <input
                  type="radio"
                  name={`attr_${group}`}
                  value={option.key}
                  defaultChecked={a[group] === option.key}
                  className="sr-only"
                />
                <span className="chip">
                  {option.ru}
                </span>
              </label>
            ))}
          </div>
        </div>
      ))}

      <div>
        <div className="label">Размеры, см</div>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              ['width_cm', 'Ширина'],
              ['height_cm', 'Высота'],
              ['depth_cm', 'Глубина'],
            ] as const
          ).map(([key, title]) => (
            <label key={key} className="block">
              <span className="mb-1 block text-sm text-text-muted">{title}</span>
              <input
                name={`attr_${key}`}
                inputMode="numeric"
                defaultValue={a[key] ?? ''}
                className="field"
              />
            </label>
          ))}
        </div>
        <p className="mt-1.5 text-sm text-text-muted">
          Для мебели на заказ укажите размеры работы на фото.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="label">Срок изготовления, дней</span>
          <input
            name="attr_made_days"
            inputMode="numeric"
            defaultValue={a.made_days ?? ''}
            placeholder="14"
            className="field"
          />
        </label>

        <div className="flex flex-col justify-end gap-1">
          <label className="flex min-h-9 items-center gap-2.5">
            <input type="checkbox" name="attr_delivery" defaultChecked={Boolean(a.delivery)} className="check" />
            Доставка по Ташкенту
          </label>
          <label className="flex min-h-9 items-center gap-2.5">
            <input type="checkbox" name="attr_installation" defaultChecked={Boolean(a.installation)} className="check" />
            Установка и сборка
          </label>
        </div>
      </div>
    </fieldset>
  )
}
