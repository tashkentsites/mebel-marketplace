import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ContactButtons } from '@/components/contact-buttons'
import { ProductCard, ProductGrid } from '@/components/product-card'
import { ReviewList } from '@/components/reviews'
import { RequestForm } from '@/components/request-form'
import { ShareButton } from '@/components/share-button'
import { WorksGallery, type Work } from '@/components/works-gallery'
import { PUBLIC_COMPANY_FIELDS, WORK_TYPES } from '@/lib/constants'
import { districtIn } from '@/lib/i18n'
import { getDictionary } from '@/lib/locale'
import { getFavoriteIds } from '@/lib/favorites'
import { createClient, currentUser } from '@/lib/supabase/server'
import type { Company, ProductCard as ProductCardType } from '@/lib/types'
import { bumpViews } from '@/lib/views'
import { ReviewForm } from '@/components/review-form'
import { Stars } from '@/components/stars'
import type { Review } from '@/lib/types'

export const revalidate = 300

async function getCompany(slug: string) {
  try {
    const supabase = await createClient()

    // В адресе может быть и slug («mebel-usta»), и просто id («12»).
    const isNumeric = /^\d+$/.test(slug)
    const { data: company } = await supabase
      .from('companies')
      .select(PUBLIC_COMPANY_FIELDS)
      .eq(isNumeric ? 'id' : 'slug', isNumeric ? Number(slug) : slug)
      .eq('status', 'active')
      .maybeSingle()

    if (!company) return null

    const { data: portfolio } = await supabase
      .from('portfolio_photos')
      .select('id, url')
      .eq('company_id', company.id)
      .order('sort_order')

    const { data: products } = await supabase
      .from('products')
      .select(
        `id, company_id, category_id, slug, title, description, type, price,
         price_from, currency, status, boosted_until, views_count, created_at,
         companies (id, name, slug, district, has_phone, rating_avg, rating_count, work_type),
         product_images (id, product_id, url, sort_order),
         categories (id, name, slug), attributes`,
      )
      .eq('company_id', company.id)
      .eq('status', 'active')
      .order('created_at', { ascending: false })

    return {
      company: company as Company,
      portfolio: (portfolio ?? []) as { id: number; url: string }[],
      products: (products ?? []) as unknown as ProductCardType[],
    }
  } catch {
    return null
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const data = await getCompany(slug)
  if (!data) return { title: 'Мастер не найден' }

  const { company } = data
  return {
    title: `${company.name} — мебель в Ташкенте`,
    description:
      company.description ??
      `${company.name}: ${
        company.work_type ? WORK_TYPES[company.work_type].toLowerCase() : 'мебель'
      } в Ташкенте${company.district ? `, ${company.district} район` : ''}. Фото работ и прямой телефон.`,
  }
}

/**
 * Отзывы о мастере и что показывать зрителю: форму, свой отзыв на правку
 * или подсказку «войдите». Владельцу форму не даём — свою мастерскую
 * оценивать нельзя, и база это тоже запрещает.
 */
async function getReviews(companyId: number) {
  try {
    const supabase = await createClient()
    const user = await currentUser()

    const [{ data: reviews }, own, owner] = await Promise.all([
      supabase
        .from('reviews')
        .select('id, company_id, user_id, rating, text, author_name, created_at')
        .eq('company_id', companyId)
        .eq('status', 'visible')
        .order('created_at', { ascending: false })
        .limit(30),
      user
        ? supabase
            .from('reviews')
            .select('rating, text')
            .eq('company_id', companyId)
            .eq('user_id', user.id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      user
        ? supabase.from('companies').select('id').eq('id', companyId).eq('owner_user_id', user.id).maybeSingle()
        : Promise.resolve({ data: null }),
    ])

    return {
      reviews: (reviews ?? []) as Review[],
      own: own.data as { rating: number; text: string | null } | null,
      signedIn: Boolean(user),
      isOwner: Boolean(owner.data),
    }
  } catch {
    return { reviews: [] as Review[], own: null, signedIn: false, isOwner: false }
  }
}

export default async function CompanyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const dict = await getDictionary()
  const data = await getCompany(slug)
  if (!data) notFound()

  const { company, portfolio, products } = data
  const favorites = await getFavoriteIds()

  /*
   * Сначала портфолио — то, что мастер выбрал показать в первую очередь,
   * потом фотографии из карточек товаров.
   */
  const works: Work[] = [
    ...portfolio.map((photo) => ({
      url: photo.url,
      title: company.name,
      productId: 0,
      price: null,
      priceFrom: false,
    })),
    ...products.flatMap((product) =>
    (product.product_images ?? [])
      .slice()
      .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
      .map((image) => ({
        url: image.url,
        title: product.title,
        productId: product.id,
        price: product.price,
        priceFrom: product.price_from,
      })),
    ),
  ]

  // Считаем просмотр — мастер видит его у себя, площадка в статистике
  await bumpViews('company', company.id)
  const { reviews, own, signedIn, isOwner } = await getReviews(company.id)

  const cover = company.cover_url ?? works[0]?.url

  return (
    <div className="page py-5 sm:py-8">
      {/* Шапка мастерской: своя же работа вместо узора, поверх неё стеклянная вывеска */}
      <header>
        <div className="relative h-48 overflow-hidden rounded-4xl bg-accent-soft sm:h-80">
          {cover && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover} alt="" className="h-full w-full object-cover" />
          )}
        </div>

        <div className="glass mx-2 -mt-16 p-5 sm:mx-8 sm:-mt-24 sm:p-8">
          <div className="flex flex-col gap-x-7 gap-y-5 sm:flex-row sm:items-start">
            <span className="avatar display size-20 rounded-3xl! text-4xl sm:size-28 sm:text-6xl">
              {company.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={company.logo_url} alt="" />
              ) : (
                company.name.charAt(0)
              )}
            </span>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
                <h1 className="display text-4xl text-text sm:text-5xl">{company.name}</h1>
                <Stars value={Number(company.rating_avg)} count={company.rating_count} emptyLabel={dict.reviews.none} size="large" className="sm:mt-3" />
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-text-muted">
                <span>
                  {[
                    company.work_type && dict.workTypes[company.work_type],
                    company.district && `${districtIn(dict, company.district)} ${dict.companies.district}`,
                    company.address,
                  ].filter(Boolean).join(', ')}
                </span>
                {company.phone_verified && <span className="badge badge-done">{dict.company.phoneVerified}</span>}
              </div>

              {company.description && (
                <p className="mt-4 max-w-prose whitespace-pre-line text-text [overflow-wrap:anywhere]">{company.description}</p>
              )}

              {/* Позвонить или написать: в Ташкенте пользуются и тем, и другим */}
              <div className="mt-6 flex flex-wrap items-center gap-2">
                <ContactButtons
                  dict={dict}
                  companyId={company.id}
                  hasPhone={company.has_phone}
                  telegram={company.telegram}
                  instagram={company.instagram}
                />
                <RequestForm companyId={company.id} />
                <ShareButton title={company.name} />
              </div>
            </div>
          </div>
        </div>
      </header>

      <section className="mt-14">
        <h2 className="display mb-6 text-4xl text-text">{dict.company.works}</h2>
        {works.length > 0 ? (
          <WorksGallery works={works} />
        ) : products.length > 0 ? (
          <ProductGrid count={products.length}>
            {products.map((product) => <ProductCard key={product.id} product={product} favorite={favorites.has(product.id)} />)}
          </ProductGrid>
        ) : (
          <p className="surface px-6 py-10 text-text-muted">{dict.company.noWorks}</p>
        )}
      </section>

      {works.length > 0 && products.length > 0 && (
        <section className="mt-16">
          <h2 className="display mb-6 text-4xl text-text">{dict.company.canOrder}</h2>
          <ProductGrid count={products.length}>
            {products.map((product) => <ProductCard key={product.id} product={product} favorite={favorites.has(product.id)} />)}
          </ProductGrid>
        </section>
      )}

      {/* Отзывы: на них покупатель смотрит перед звонком */}
      <section id="otzyvy" className="mt-16">
        <h2 className="display mb-6 text-4xl text-text">{dict.reviews.sectionTitle}</h2>
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_24rem]">
          <ReviewList dict={dict} reviews={reviews} />
          {isOwner ? (
            <p className="note">{dict.reviews.ownCompany}</p>
          ) : signedIn ? (
            <ReviewForm companyId={company.id} initial={own} />
          ) : (
            <Link href={`/auth?role=buyer&next=/company/${company.slug ?? company.id}`} prefetch={false} className="btn btn-glass btn-lg w-full">
              {dict.reviews.signInToReview}
            </Link>
          )}
        </div>
      </section>
    </div>
  )
}
