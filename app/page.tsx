import Link from 'next/link'
import { ColorLens } from '@/components/color-lens'
import { FurniturePicture } from '@/components/furniture-picture'
import { ProductCard, ProductGrid } from '@/components/product-card'
import { ButtonLink } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/states'
import { IconSearch } from '@/components/ui-icons'
import { FALLBACK_CATEGORIES } from '@/lib/constants'
import { getDictionary } from '@/lib/locale'
import { getFavoriteIds } from '@/lib/favorites'
import { createClient, currentUser } from '@/lib/supabase/server'
import type { Category, ProductCard as ProductCardType } from '@/lib/types'

export const revalidate = 300

async function getHomeData() {
  try {
    const supabase = await createClient()

    const [categoriesResult, productsResult] = await Promise.all([
      supabase
        .from('categories')
        .select('id, slug, name, name_uz, vertical, sort_order')
        .eq('vertical', 'furniture')
        .order('sort_order'),
      supabase
        .from('products')
        .select(
          `id, company_id, category_id, slug, title, description, type, price,
           price_from, currency, status, boosted_until, views_count, created_at,
           companies!inner (id, name, slug, district, logo_url, has_phone, rating_avg, rating_count, work_type),
           product_images (id, product_id, url, sort_order),
           categories (id, name, slug), attributes`,
        )
        .eq('status', 'active')
        .order('boosted_until', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false })
        .limit(13),
    ])

    return {
      categories: (categoriesResult.data ?? []) as Category[],
      products: (productsResult.data ?? []) as unknown as ProductCardType[],
    }
  } catch {
    return { categories: [] as Category[], products: [] as ProductCardType[] }
  }
}

/** Вошёл человек или нет — от этого зависит, звать ли его регистрироваться. */
async function isSignedIn() {
  try {
    const user = await currentUser()
    return Boolean(user)
  } catch {
    return false
  }
}

export default async function HomePage() {
  const dict = await getDictionary()
  const signedIn = await isSignedIn()
  const { categories, products } = await getHomeData()
  const favorites = await getFavoriteIds()

  // Названия категорий в базе лежат на двух языках — берём по языку страницы
  const categoryLinks = categories.length
    ? categories.map((c) => ({
        slug: c.slug ?? String(c.id),
        name: (dict.code === 'uz' ? c.name_uz : c.name) ?? c.name,
      }))
    : FALLBACK_CATEGORIES.map((c) => ({
        slug: c.slug,
        name: (dict.categories as Record<string, string>)[c.slug] ?? c.name,
      }))

  return (
    <>
      <section className="page pt-6 sm:pt-10 lg:pt-14">
        <div className="grid grid-cols-1 items-start gap-x-12 gap-y-7 lg:grid-cols-[5fr_7fr]">
          <div className="lg:pt-6">
            <h1 className="display text-[clamp(2.75rem,6.4vw,5.5rem)] leading-[0.94]! text-text">
              {dict.home.titleTop} {dict.home.titleAccent}
            </h1>
            <p className="mt-5 max-w-md text-lg text-text-muted">{dict.home.lead}</p>

            <form action="/catalog" role="search" className="glass mt-7 flex max-w-lg items-center rounded-full! p-1.5">
              <input
                type="search"
                name="q"
                enterKeyHint="search"
                placeholder={dict.home.searchPlaceholder}
                aria-label={dict.home.searchLabel}
                className="min-h-12 min-w-0 flex-1 rounded-full bg-transparent pl-5 pr-2 text-[1.0625rem] outline-none placeholder:text-text-muted"
              />
              <button type="submit" aria-label={dict.common.search} className="btn btn-primary btn-icon [--btn-h:3rem]! sm:w-auto! sm:px-6!">
                <IconSearch className="size-5 sm:hidden" />
                <span className="max-sm:hidden">{dict.common.search}</span>
              </button>
            </form>

            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/catalog?type=ready_made" prefetch={false} className="chip">{dict.home.readyTitle}</Link>
              <Link href="/catalog?type=custom_order" prefetch={false} className="chip">{dict.home.customTitle}</Link>
            </div>
          </div>

          <ColorLens
            scenes={categoryLinks}
            texts={{
              hint: dict.home.lensHint,
              label: dict.home.lensLabel,
              color: dict.home.lensColor,
              fill: dict.home.lensFill,
              reset: dict.home.lensReset,
              watch: dict.home.watch,
              colors: dict.home.colors,
            }}
          />
        </div>
      </section>

      {/* Мебель мастеров — главное, ради чего человек открыл площадку */}
      <section className="page mt-16 sm:mt-24">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="display text-4xl text-text sm:text-5xl">{dict.home.freshTitle}</h2>
          <Link href="/catalog" prefetch={false} className="link inline-flex min-h-11 items-center">
            {dict.home.allCatalog}
          </Link>
        </div>

        {products.length > 0 ? (
          <ProductGrid count={products.length}>
            {products.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                favorite={favorites.has(product.id)}
                // Крупная первая карточка держит сетку, когда работ хватает на два ряда
                large={index === 0 && products.length >= 5}
              />
            ))}
          </ProductGrid>
        ) : (
          <EmptyState title={dict.home.empty}>
            <ButtonLink href="/dashboard" look="primary">{dict.home.emptyAction}</ButtonLink>
          </EmptyState>
        )}
      </section>

      {/* Две стороны площадки. Вошедшему это не нужно: он уже внутри. */}
      {!signedIn && (
        <section className="page mt-20 grid gap-4 sm:mt-28 lg:grid-cols-[7fr_5fr]">
          <div className="relative isolate overflow-hidden rounded-4xl bg-[#21409a] text-white">
            <FurniturePicture slug="office" className="absolute inset-0 -z-10 h-full w-full object-cover object-[70%_50%]" />
            <div className="absolute inset-0 -z-10 bg-[linear-gradient(100deg,#19327c_38%,rgb(33_64_154/0.72)_62%,rgb(33_64_154/0.15))] max-sm:bg-[#19327ce6]" />
            <div className="max-w-lg px-6 py-10 sm:px-10 sm:py-14">
              <h2 className="display text-4xl sm:text-5xl">{dict.banner.sellerTitle}</h2>
              <p className="mt-4 text-lg text-white/90">{dict.banner.sellerText}</p>
              <Link href="/auth" prefetch={false} className="btn btn-light btn-lg mt-8">{dict.banner.sellerAction}</Link>
              <p className="mt-4 text-white/90">{dict.banner.sellerNote}</p>
            </div>
          </div>

          <div className="surface flex flex-col rounded-4xl! px-6 py-10 sm:px-10 sm:py-14">
            <h2 className="display text-3xl text-text">{dict.banner.buyerTitle}</h2>
            <p className="mt-4 text-text-muted">{dict.home.buyText}</p>
            <div className="mt-auto flex flex-wrap items-center gap-2 pt-8">
              <ButtonLink href="/auth?role=buyer" look="glass">{dict.home.buyAction}</ButtonLink>
              <ButtonLink href="/about" look="quiet">{dict.about.howTitle}</ButtonLink>
            </div>
          </div>
        </section>
      )}
    </>
  )
}
