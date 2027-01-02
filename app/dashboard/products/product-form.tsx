'use client'

import Link from 'next/link'
import { useActionState, useState } from 'react'
import { PhotoPicker } from '@/components/photo-picker'
import { AttributesFields } from './attributes-fields'
import { IconChevron } from '@/components/ui-icons'
import { PRODUCT_TYPES } from '@/lib/constants'
import type { Category, Product, ProductImage } from '@/lib/types'
import { saveProduct, type FormState } from './actions'

const EMPTY: FormState = {}


/** Что нужно, чтобы работа прошла проверку с первого раза. */
function Rules({ editing }: { editing: boolean }) {
  return (
    <details className="note group/r" open={!editing}>
      <summary className="press flex min-h-8 items-center justify-between gap-3 font-semibold">
        {editing ? 'После изменений работа снова пройдёт проверку' : 'Как пройти проверку с первого раза'}
        <IconChevron className="size-5 rotate-90 text-text-muted transition-transform duration-200 group-open/r:-rotate-90" />
      </summary>
      <div className="grid gap-x-8 gap-y-4 pt-3 sm:grid-cols-2">
        <div>
          <div className="font-semibold text-status-done">Пройдёт сразу</div>
          <ul className="mt-1.5 list-disc space-y-1 pl-5">
            <li>Свои фото готовой работы, хотя бы одно</li>
            <li>Понятное название: «Кухня под ваш размер»</li>
            <li>Настоящая цена целиком: 4 500 000, а не 4500</li>
            <li>Описание своими словами, можно коротко</li>
            <li>Материал, стиль, цвет и размеры: по ним ищут</li>
          </ul>
        </div>
        <div>
          <div className="font-semibold text-status-error">Не пройдёт</div>
          <ul className="mt-1.5 list-disc space-y-1 pl-5">
            <li>Без фотографий или с чужими фото из интернета</li>
            <li>Телефон или ссылка в тексте: ваш номер и так открывается кнопкой</li>
            <li>НАЗВАНИЕ ЗАГЛАВНЫМИ и «Дёшево!!!»</li>
            <li>Не мебель</li>
          </ul>
        </div>
      </div>
      <p className="mt-4 text-text-muted">
        Проверка автоматическая и занимает несколько секунд. Спорное и первые две работы новой мастерской смотрит человек, это до одного дня.
      </p>
    </details>
  )
}

export function ProductForm({
  product,
  images: initialImages,
  categories,
}: {
  product?: Product | null
  images?: ProductImage[]
  categories: Category[]
}) {
  const [state, action, pending] = useActionState(saveProduct, EMPTY)
  const [images, setImages] = useState<string[]>(
    (initialImages ?? []).sort((a, b) => a.sort_order - b.sort_order).map((i) => i.url),
  )

  return (
    <form action={action} className="surface max-w-3xl space-y-6 p-5 sm:p-7">
      {product && <input type="hidden" name="id" value={product.id} />}
      <input type="hidden" name="images" value={JSON.stringify(images)} />

      {/*
        Правила до отправки, а не после отказа.
        Мастер, узнавший про них из отклонённой работы, считает, что
        площадка к нему придирается. Тот же человек, прочитавший их
        заранее, просто делает как надо — и работа проходит с первого раза.
        Поэтому список открыт сразу и написан как подсказка, а не как угроза.
      */}
      <Rules editing={Boolean(product)} />

      <PhotoPicker saved={images} onChangeSaved={setImages} />

      {images.length === 0 && (
        <p className="note note-process">
          Без фото карточку почти никто не открывает. Добавьте хотя бы одно, лучше дома у клиента.
        </p>
      )}

      <label className="block">
        <span className="label">Название</span>
        <input
          name="title"
          required
          defaultValue={product?.title ?? ''}
          placeholder="Например: Кухня из массива дуба"
          className="field"
        />
      </label>

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className="label">Категория</span>
          <select
            name="category_id"
            defaultValue={product?.category_id ?? ''}
            className="field"
          >
            <option value="">Не выбрана</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>

        <fieldset>
          <legend className="label">Тип</legend>
          <div className="flex gap-2">
            {Object.entries(PRODUCT_TYPES).map(([value, label]) => (
              <label key={value}>
                <input
                  type="radio"
                  name="type"
                  value={value}
                  defaultChecked={(product?.type ?? 'ready_made') === value}
                  className="sr-only"
                />
                <span className="chip">
                  {label}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label className="block">
            <span className="label">Цена, сум</span>
            <input
              name="price"
              inputMode="numeric"
              defaultValue={product?.price ?? ''}
              placeholder="12000000"
              className="field"
            />
          </label>
          <label className="mt-1 flex min-h-11 items-center gap-2.5">
            <input
              type="checkbox"
              name="price_from"
              defaultChecked={product?.price_from ?? true}
              className="check"
            />
            Показывать как «от», для мебели на заказ
          </label>
          <label className="mt-2 block">
            <span className="label">За что цена</span>
            <select name="price_unit" defaultValue={product?.attributes?.price_unit ?? ''} className="field">
              <option value="">За всю работу</option>
              <option value="m">За погонный метр</option>
              <option value="m2">За квадратный метр</option>
            </select>
          </label>
        </div>

        <label className="block">
          <span className="label">Показ в каталоге</span>
          <select
            name="status"
            defaultValue={product?.status === 'pending' ? 'active' : (product?.status ?? 'active')}
            className="field"
          >
            <option value="active">Показывать</option>
            <option value="hidden">Спрятать</option>
            <option value="draft">Черновик</option>
          </select>
          {/*
            Честно предупреждаем, что «Показывать» не значит «сразу в каталоге».
            Без этой строки мастер сохранит работу, не найдёт её в каталоге
            и решит, что сайт сломался.
          */}
          <span className="hint">
            {product?.moderated
              ? 'Если поменять название, цену, описание или фото, работа снова пройдёт проверку.'
              : 'Если замечаний нет, работа сразу появится в каталоге. Иначе её посмотрит администратор, обычно за день.'}
          </span>
        </label>
      </div>

      <AttributesFields value={product?.attributes} />

      <label className="block">
        <span className="label">Описание</span>
        <textarea
          name="description"
          rows={5}
          defaultValue={product?.description ?? ''}
          placeholder="Материалы, размеры, сроки изготовления, что входит в цену"
          className="field"
        />
      </label>

      {state.error && (
        <p className="note note-error">
          {state.error}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={pending}
          aria-busy={pending || undefined}
          className="btn btn-primary btn-lg"
        >
          Сохранить
        </button>
        <Link
          href="/dashboard/products"
          className="btn btn-glass btn-lg"
        >
          Отмена
        </Link>
      </div>
    </form>
  )
}
