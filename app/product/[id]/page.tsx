import Link from 'next/link'
import { notFound } from 'next/navigation'
import { RequestForm } from '@/components/request-form'
import { ContactButtons } from '@/components/contact-buttons'
import { FavoriteButton } from '@/components/favorite-button'
import { ProductCard, ProductGrid } from '@/components/product-card'
import { ProductPhotos } from '@/components/product-photos'
import { ReviewList } from '@/components/reviews'
import { Stars } from '@/components/stars'
import { IconChevron } from '@/components/ui-icons'
import { CHOICE_GROUPS, label as attrLabel, sizeLine, type ChoiceKey } from '@/lib/attributes'
import { formatPrice } from '@/lib/constants'
import { districtIn, plural, priceIn } from '@/lib/i18n'
import { getDictionary } from '@/lib/locale'
import { getFavoriteIds } from '@/lib/favorites'
import { createClient } from '@/lib/supabase/server'
import type { ProductCard as ProductCardType } from '@/lib/types'
import { bumpViews } from '@/lib/views'

export const revalidate = 300

async function getProduct(id: string) {
  if (!/^\d+$/.test(id)) return null

  try {
    const supabase = await createClient()
    const { data } = await supabase
      .from('products')
      .select(
        `id, company_id, category_id, slug, title, description, type, price,
         price_from, currency, status, boosted_until, views_count, created_at,
         companies!inner (id, name, slug, district, has_phone, rating_avg, rating_count, work_type, telegram, instagram),
         product_images (id, product_id, url, sort_order),
         categories (id, name, slug), attributes`,
      )
      .eq('id', Number(id))
      .eq('status', 'active')
      .maybeSingle()

    return (data as unknown as ProductCardType) ?? null
  } catch {
    return null
  }
}

/**
 * Мастер целиком и его другие работы. Человек нажал на одну кухню —
 * ему нужно сразу понять, кто её сделал и что ещё умеет.
 */
async function getMaster(companyId: number, excludeProductId: number) {
  try {
    const supabase = await createClient()

    const [companyResult, othersResult, countResult, reviewsResult] = await Promise.all([
      supabase
        .from('companies')
        .select('id, name, slug, district, work_type, description, logo_url, created_at')
        .eq('id', companyId)
        .maybeSingle(),
      supabase
        .from('products')
        .select(
          `id, company_id, category_id, slug, title, description, type, price,
           price_from, currency, status, boosted_until, views_count, created_at,
           companies (id, name, slug, district, has_phone, rating_avg, rating_count, work_type),
           product_images (id, product_id, url, sort_order),
           categories (id, name, slug)`,
        )
        .eq('company_id', companyId)
        .eq('status', 'active')
        .neq('id', excludeProductId)
        .order('created_at', { ascending: false })
        .limit(4),
      supabase
        .from('products')
        .select('id', { count: 'exact', head: true })
        .eq('company_id', companyId)
        .eq('status', 'active'),
      // Отзывы о мастере — их читают перед тем, как решиться позвонить,
      // поэтому показываем прямо здесь, а не только на странице мастерской
      supabase
        .from('reviews')
        .select('id, rating, text, author_name, created_at')
        .eq('company_id', companyId)
        .eq('status', 'visible')
        .order('created_at', { ascending: false })
        .limit(5),
    ])

    return {
      master: companyResult.data,
      others: (othersResult.data ?? []) as unknown as ProductCardType[],
      worksCount: countResult.count ?? 0,
      reviews: (reviewsResult.data ?? []) as Review[],
    }
  } catch {
    return { master: null, others: [] as ProductCardType[], worksCount: 0, reviews: [] as Review[] }
  }
}

type Review = {
  id: number
  rating: number
  text: string | null
  author_name: string | null
  created_at: string
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const product = await getProduct(id)
  if (!product) return { title: 'Товар не найден' }

  return {
    title: `${product.title} — ${formatPrice(product.price, product.price_from)}`,
    description:
      product.description ??
      `${product.title} от ${product.companies?.name ?? 'мастера'} в Ташкенте. ${formatPrice(
        product.price,
        product.price_from,
      )}.`,
  }
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const dict = await getDictionary()
  const product = await getProduct(id)
  if (!product) notFound()

  const images = [...(product.product_images ?? [])].sort((a, b) => a.sort_order - b.sort_order)
  const company = product.companies
  const favorites = await getFavoriteIds()

  const lang = dict.code === 'uz' ? 'uz' : 'ru'
  const a = product.attributes ?? {}
  const specs: Array<{ name: string; value: string; href?: string }> = []
  for (const key of Object.keys(CHOICE_GROUPS) as ChoiceKey[]) {
    const value = attrLabel(key, a[key], lang)
    if (value) specs.push({ name: CHOICE_GROUPS[key][lang], value, href: `/catalog?${key}=${a[key]}` })
  }
  const size = sizeLine(a)
  if (size) specs.push({ name: dict.product.size, value: size })
  if (a.made_days) specs.push({ name: dict.product.madeIn, value: `${a.made_days} ${dict.product.days}` })
  const extras = [a.delivery && dict.product.delivery, a.installation && dict.product.installation].filter(Boolean)
  if (extras.length) specs.push({ name: dict.product.extra, value: extras.join(', ') })
  const { master, others, worksCount, reviews } = company
    ? await getMaster(company.id, product.id)
    : { master: null, others: [], worksCount: 0, reviews: [] as Review[] }

  // Считаем просмотр товара — попадёт в статистику мастера и площадки
  await bumpViews('product', product.id)

  return (
    <div className="page py-5 sm:py-8">
      <nav className="mb-4 flex flex-wrap items-center gap-x-2 text-text-muted">
        <Link href="/catalog" prefetch={false} className="inline-flex min-h-11 items-center hover:text-link">{dict.nav.catalog}</Link>
        {product.categories && (
          <>
            <IconChevron className="size-4" />
            <Link href={`/catalog?category=${product.categories.slug}`} prefetch={false} className="inline-flex min-h-11 items-center hover:text-link">
              {(dict.categories as Record<string, string>)[product.categories.slug ?? ''] ?? product.categories.name}
            </Link>
          </>
        )}
      </nav>

      <div className="grid grid-cols-1 items-start gap-x-10 gap-y-7 lg:grid-cols-[7fr_5fr]">
        <ProductPhotos photos={images} title={product.title}>
          <FavoriteButton productId={product.id} active={favorites.has(product.id)} size="large" />
        </ProductPhotos>

        {/* Решение принимают здесь: что это, сколько стоит, кому звонить */}
        <div className="lg:sticky lg:top-[calc(var(--bar)+1rem)] lg:row-span-2">
          <h1 className="display text-4xl text-text sm:text-5xl">{product.title}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-text-muted">
            {product.type && <span>{dict.productTypes[product.type]}</span>}
            {/* Оценка ссылкой: увидевший «12 отзывов» хочет их прочитать */}
            {company && company.rating_count > 0 && (
              <a href="#otzyvy" className="inline-flex min-h-11 items-center hover:opacity-80">
                <Stars value={Number(company.rating_avg)} count={company.rating_count} />
              </a>
            )}
          </div>

          <div className="glass mt-5 p-5 sm:p-6">
            <div className="display num text-4xl text-text">{priceIn(dict, product.price, product.price_from)}</div>
            {product.type === 'custom_order' && <p className="mt-2 text-text-muted">{dict.product.customNote}</p>}

            {company && (
              <>
                <div className="mt-5 flex flex-col gap-2">
                  <ContactButtons
                    dict={dict}
                    companyId={company.id}
                    hasPhone={company.has_phone}
                    productId={product.id}
                    telegram={company.telegram}
                    instagram={company.instagram}
                    wide
                  />
                  <RequestForm companyId={company.id} productId={product.id} wide />
                </div>

                <Link
                  href={`/company/${company.slug ?? company.id}`}
                  prefetch={false}
                  className="press group mt-5 flex items-center gap-3.5 border-t border-line pt-5"
                >
                  <span className="avatar display size-13 text-xl">
                    {master?.logo_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={master.logo_url} alt="" />
                    ) : (
                      company.name.charAt(0)
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-text group-hover:text-link">{company.name}</span>
                    <span className="block text-[0.9375rem] text-text-muted">
                      {[
                        company.district && districtIn(dict, company.district),
                        worksCount > 0 && `${worksCount} ${plural(worksCount, dict.catalog.works)}`,
                      ].filter(Boolean).join(', ')}
                    </span>
                  </span>
                  <IconChevron className="size-5 text-text-muted" />
                </Link>
              </>
            )}
          </div>
        </div>

        <div className="min-w-0 space-y-9">
          {product.description && (
            <section>
              <h2 className="display text-3xl text-text">{dict.product.description}</h2>
              <p className="mt-3 max-w-prose whitespace-pre-line text-text [overflow-wrap:anywhere]">{product.description}</p>
            </section>
          )}

          {/* То, о чём клиент спросил бы по телефону. Нажатие ведёт к таким же работам */}
          {specs.length > 0 && (
            <section>
              <h2 className="display text-3xl text-text">{dict.product.specs}</h2>
              <dl className="surface rows mt-4">
                {specs.map((row) => (
                  <div key={row.name} className="flex flex-wrap items-baseline justify-between gap-x-6 px-5 py-3">
                    <dt className="text-text-muted">{row.name}</dt>
                    <dd className="font-semibold text-text">
                      {row.href ? <Link href={row.href} prefetch={false} className="link">{row.value}</Link> : row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          <p className="max-w-prose text-[0.9375rem] text-text-muted">
            {dict.product.disclaimer}{' '}
            <Link href="/terms" prefetch={false} className="link">{dict.product.terms}</Link>
          </p>
        </div>
      </div>

      {/* Другие работы того же мастера: чтобы не уходить в каталог за сравнением */}
      {others.length > 0 && company && (
        <section className="mt-16">
          <div className="mb-6 flex items-end justify-between gap-3">
            <h2 className="display text-4xl text-text">{dict.product.similar}</h2>
            <Link href={`/company/${company.slug ?? company.id}`} prefetch={false} className="link inline-flex min-h-11 items-center whitespace-nowrap">
              {dict.product.portfolio}
            </Link>
          </div>
          <ProductGrid count={others.length}>
            {others.map((item) => <ProductCard key={item.id} product={item} favorite={favorites.has(item.id)} />)}
          </ProductGrid>
        </section>
      )}

      {/* Отзывы прямо на странице работы: решение «звонить или нет» принимают здесь */}
      {company && (
        <section id="otzyvy" className="mt-16">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
            <div>
              <h2 className="display text-4xl text-text">{dict.reviews.sectionTitle}</h2>
              <p className="mt-2 text-text-muted">{dict.reviews.about}</p>
            </div>
            <Link href={`/company/${company.slug ?? company.id}#otzyvy`} prefetch={false} className="btn btn-glass">
              {reviews.length === 0 ? dict.reviews.leave : dict.reviews.all}
            </Link>
          </div>
          <ReviewList dict={dict} reviews={reviews} />
        </section>
      )}
    </div>
  )
}
