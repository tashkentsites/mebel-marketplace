'use client'

import Link from 'next/link'
import { CompanyLogo } from '@/components/company-logo'
import { FavoriteButton } from '@/components/favorite-button'
import { Stars } from '@/components/stars'
import { useDict } from '@/components/locale-provider'
import { label as attrLabel, sizeLine } from '@/lib/attributes'
import { districtIn, priceIn } from '@/lib/i18n'
import type { ProductCard as ProductCardType } from '@/lib/types'

/** Сетка карточек. Работ мало — карточки крупнее, и страница не выглядит пустой. */
export function ProductGrid({ count, columns = 4, children }: { count: number; columns?: 3 | 4; children: React.ReactNode }) {
  return (
    <div
      className={`grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-10 ${
        count < 3 ? 'max-sm:grid-cols-1 lg:grid-cols-2' : count < 4 || columns === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-3 lg:grid-cols-4'
      }`}
    >
      {children}
    </div>
  )
}

/**
 * Карточка работы, как страница мебельного каталога: фото, под ним цена,
 * название и кто делает. Рамок нет: сетку держат сами снимки.
 */
export function ProductCard({
  product,
  favorite = false,
  large = false,
}: {
  product: ProductCardType
  favorite?: boolean
  /** Первая работа на главной крупнее остальных */
  large?: boolean
}) {
  const dict = useDict()
  const images = [...(product.product_images ?? [])].sort((a, b) => a.sort_order - b.sort_order)
  const company = product.companies
  const isBoosted = product.boosted_until && new Date(product.boosted_until) > new Date()
  // Материал, стиль, размер: по ним сравнивают, не открывая карточку
  const lang = dict.code === 'uz' ? 'uz' : 'ru'
  const specs = [
    attrLabel('material', product.attributes?.material, lang),
    attrLabel('style', product.attributes?.style, lang),
    sizeLine(product.attributes),
  ].filter(Boolean)

  return (
    <article className={`press group relative flex flex-col ${large ? 'col-span-2 row-span-2' : ''}`}>
      <div
        className={`relative overflow-hidden rounded-[22px] bg-sand ${
          large ? 'aspect-4/3 lg:aspect-auto lg:min-h-96 lg:flex-1' : 'aspect-4/5 sm:aspect-square'
        }`}
      >
        {images[0] ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={images[0].url}
              alt={product.title}
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover transition-[scale] duration-500 ease-ios group-hover:scale-[1.035]"
            />
            {/* Под курсором — второе фото: видно больше, не открывая страницу */}
            {images[1] && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={images[1].url}
                alt=""
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-300 [@media(hover:hover)]:group-hover:opacity-100"
              />
            )}
          </>
        ) : (
          <div className="flex h-full items-center justify-center text-text-muted">{dict.common.noPhoto}</div>
        )}

        {isBoosted && (
          <span className="glass absolute! left-2.5 top-2.5 rounded-full! px-3 py-1 text-sm font-bold">TOP</span>
        )}
      </div>

      {/* Сердечко не внутри ссылки: кнопка в ссылке путает чтение с экрана */}
      <span className="absolute right-2 top-2 z-10">
        <FavoriteButton productId={product.id} active={favorite} />
      </span>

      <div className="flex flex-col pt-3">
        {/* Цена первой: по ней сравнивают, пробегая каталог глазами */}
        <div className={`display num text-text ${large ? 'text-3xl' : 'text-[1.375rem] sm:text-2xl'}`}>
          {priceIn(dict, product.price, product.price_from, product.attributes?.price_unit)}
        </div>
        <h3 className="mt-1 leading-snug">
          <Link
            href={`/product/${product.id}`}
            prefetch={false}
            className="line-clamp-2 font-semibold text-text transition-colors after:absolute after:inset-0 after:rounded-[22px] group-hover:text-link focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-3 focus-visible:after:outline-link"
          >
            {product.title}
          </Link>
        </h3>
        {specs.length > 0 && <div className="mt-1 truncate text-[0.9375rem] text-text-muted">{specs.join(', ')}</div>}
        {company && (
          <div className="mt-2.5 flex min-w-0 items-center gap-2.5 text-[0.9375rem] leading-tight text-text-muted">
            {/* Логотип у каждой работы: мастера узнают, не открывая карточку */}
            <CompanyLogo name={company.name} url={company.logo_url} className="size-11 rounded-xl! text-lg ring-1 ring-line" />
            <div className="min-w-0">
              <div className="truncate font-semibold text-text">{company.name}</div>
              {company.district && <div className="truncate">{districtIn(dict, company.district)}</div>}
            </div>
          </div>
        )}
        {/* Звёзды появляются, когда есть хоть один отзыв. Отдельной строкой: рядом с логотипом на телефоне не помещаются */}
        {company && company.rating_count > 0 && (
          <Stars value={Number(company.rating_avg)} count={company.rating_count} emptyLabel="" className="mt-2" />
        )}
      </div>
    </article>
  )
}
