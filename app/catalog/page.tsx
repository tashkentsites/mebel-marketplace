import Link from 'next/link'
import { CatalogView } from '@/components/catalog/catalog-view'
import { FurniturePicture } from '@/components/furniture-picture'
import { ProductCard, ProductGrid } from '@/components/product-card'
import { EmptyState } from '@/components/ui/states'
import { CHOICE_GROUPS, relevance, searchWords, type SortKey } from '@/lib/attributes'
import { CHOICE_KEYS, type CatalogParams as SearchParams } from '@/lib/catalog-params'
import { FALLBACK_CATEGORIES, PRODUCT_TYPES } from '@/lib/constants'
import { getDictionary } from '@/lib/locale'
import { getFavoriteIds } from '@/lib/favorites'
import { createClient } from '@/lib/supabase/server'
import type { Category, ProductCard as ProductCardType } from '@/lib/types'

export const revalidate = 60

/*
 * В базе «чёрный», а человек пишет «черный» — и наоборот. На месте «е» и «ё»
 * ставим «любая буква», тогда находится и так и так.
 */
const pattern = (word: string) => word.replace(/[её]/g, '_')

const toNumber = (raw?: string) => {
  const n = Number(String(raw ?? '').replace(/\D/g, ''))
  return Number.isFinite(n) && n > 0 ? n : null
}

/* ?q=а&q=б приходит списком, а дальше все ждут строку — берём первое. */
function single(params: SearchParams): SearchParams {
  return Object.fromEntries(
    Object.entries(params).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value]),
  )
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const { category, type } = single(await searchParams)
  const categoryName = FALLBACK_CATEGORIES.find((c) => c.slug === category)?.name
  const typeName = type === 'custom_order' ? 'на заказ' : type === 'ready_made' ? 'готовая' : ''
  const title = [categoryName ?? 'Мебель', typeName, 'в Ташкенте'].filter(Boolean).join(' ')

  return {
    title,
    description: `${title} — каталог мастеров и фабрик. Фото работ, цены, прямые телефоны.`,
  }
}

async function getCatalog(params: SearchParams) {
  try {
    const supabase = await createClient()

    const { data: categories } = await supabase
      .from('categories')
      .select('id, slug, name, name_uz, vertical, sort_order')
      .eq('vertical', 'furniture')
      .order('sort_order')

    const words = searchWords(params.q)

    /*
     * Каталог: сначала фильтры — категория, тип, район, характеристики,
     * цена. Они работают как полки: сужают витрину до нужного.
     */
    const build = () => {
      let query = supabase
        .from('products')
        .select(
          `id, company_id, category_id, slug, title, description, type, price,
           price_from, currency, status, boosted_until, views_count, created_at,
           companies!inner (id, name, slug, district, logo_url, has_phone, rating_avg, rating_count, work_type),
           product_images (id, product_id, url, sort_order),
           categories (id, name, slug), attributes, search_text`,
        )
        .eq('status', 'active')

      if (params.type && params.type in PRODUCT_TYPES) query = query.eq('type', params.type)

      if (params.category) {
        const matched = (categories ?? []).find((c) => c.slug === params.category)
        if (matched) query = query.eq('category_id', matched.id)
      }

      if (params.district) query = query.eq('companies.district', params.district)

      // Характеристики лежат в jsonb — фильтруем по ключу внутри него
      for (const key of CHOICE_KEYS) {
        const value = params[key]
        if (value && CHOICE_GROUPS[key].options.some((o) => o.key === value)) {
          query = query.eq(`attributes->>${key}`, value)
        }
      }

      const min = toNumber(params.price_min)
      const max = toNumber(params.price_max)
      if (min) query = query.gte('price', min)
      if (max) query = query.lte('price', max)

      // Оплаченный буст поднимает товар наверх — так работает продвижение.
      query = query.order('boosted_until', { ascending: false, nullsFirst: false })
      switch (params.sort as SortKey | undefined) {
        case 'cheap': query = query.order('price', { ascending: true, nullsFirst: false }); break
        case 'expensive': query = query.order('price', { ascending: false, nullsFirst: false }); break
        case 'popular': query = query.order('views_count', { ascending: false }); break
        default: query = query.order('created_at', { ascending: false })
      }
      return query
    }

    type Row = ProductCardType & { search_text?: string | null }
    let products: Row[] = []

    if (!words.length) {
      const { data } = await build().limit(60)
      products = (data ?? []) as unknown as Row[]
    } else {
      /*
       * Поиск — по индексу search_text, который собирает база: название,
       * описание, категория, тип, мастерская, характеристики. Сначала
       * ищем работы, где нашлись все слова. Если таких нет — где нашлось
       * хоть одно: пустой экран на запрос «кухня лофт» хуже, чем просто
       * кухни, пусть и не лофт.
       */
      let strict = build()
      for (const w of words) strict = strict.ilike('search_text', `%${pattern(w)}%`)
      const { data: exact } = await strict.limit(200)
      let rows = (exact ?? []) as unknown as Row[]

      if (!rows.length) {
        const any = words.map((w) => `search_text.ilike.*${pattern(w)}*`).join(',')
        const { data: loose } = await build().or(any).limit(200)
        rows = (loose ?? []) as unknown as Row[]
      }

      // Ранжирование: совпадение в названии выше, чем в описании.
      // Если человек сам выбрал сортировку по цене — уважаем её.
      if (!params.sort || params.sort === 'new') {
        rows = rows
          .map((row, index) => ({
            row,
            index,
            score: relevance(words, { title: row.title, category: row.categories?.name, searchText: row.search_text }),
          }))
          .sort((a, b) => b.score - a.score || a.index - b.index)
          .map((x) => x.row)
      }
      products = rows.slice(0, 60)
    }

    return {
      categories: (categories ?? []) as Category[],
      products: products as ProductCardType[],
    }
  } catch {
    return { categories: [] as Category[], products: [] as ProductCardType[] }
  }
}

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const params = single(await searchParams)
  const dict = await getDictionary()
  const { categories, products } = await getCatalog(params)
  const favorites = await getFavoriteIds()

  const categoryList = categories.length
    ? categories.map((c) => ({
        slug: c.slug ?? String(c.id),
        name: (dict.code === 'uz' ? c.name_uz : c.name) ?? c.name,
      }))
    : FALLBACK_CATEGORIES.map((c) => ({
        slug: c.slug,
        name: (dict.categories as Record<string, string>)[c.slug] ?? c.name,
      }))

  return (
    <div className="page py-8 sm:py-12">
      <CatalogView params={params} categories={categoryList} count={products.length} texts={dict.catalog}>
        {products.length > 0 ? (
          <ProductGrid count={products.length} columns={3}>
            {products.map((product) => (
              <ProductCard key={product.id} product={product} favorite={favorites.has(product.id)} />
            ))}
          </ProductGrid>
        ) : (
          <EmptyState
            title={dict.catalog.empty}
            text={dict.catalog.emptyText}
            picture={<FurniturePicture slug={params.category ?? 'bedroom-living'} className="mb-7 h-auto w-full max-w-xs rounded-3xl" />}
          >
            <Link href="/catalog" prefetch={false} className="btn btn-primary">{dict.catalog.reset}</Link>
            <Link href="/companies" prefetch={false} className="btn btn-glass">{dict.catalog.toMasters}</Link>
          </EmptyState>
        )}
      </CatalogView>
    </div>
  )
}
