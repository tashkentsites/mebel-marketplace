import { NoCompany } from '@/app/dashboard/no-company'
import { ScreenTitle } from '@/components/ui/states'
import { formatPrice } from '@/lib/constants'
import { getSellerContext } from '@/lib/session'
import { BoostForm } from './boost-form'

export const metadata = { title: 'Продвижение' }

const PROMOTION_STATUS: Record<string, string> = {
  pending: 'Ждёт оплаты',
  paid: 'Оплачено',
  active: 'Действует',
  expired: 'Завершено',
  cancelled: 'Отменено',
}

export default async function PromotionPage() {
  const { supabase, company } = await getSellerContext()

  if (!company) return <NoCompany title="Продвижение" text="Поднимать пока нечего. Сначала создайте страницу мастерской." />

  const [productsResult, promotionsResult] = await Promise.all([
    supabase
      .from('products')
      .select('id, title')
      .eq('company_id', company.id)
      .eq('status', 'active')
      .order('created_at', { ascending: false }),
    supabase
      .from('promotions')
      .select('*')
      .eq('company_id', company.id)
      .order('created_at', { ascending: false })
      .limit(20),
  ])

  const promotions = promotionsResult.data ?? []

  return (
    <div className="max-w-4xl space-y-6">
      <ScreenTitle title="Продвижение" text="Ставит вашу мебель выше других в каталоге и в поиске." />

      <BoostForm products={productsResult.data ?? []} />

      <div className="note">
        Payme и Click ещё подключаются. Пока после заказа с вами свяжется администратор и подтвердит оплату вручную.
      </div>

      {promotions.length > 0 && (
        <section>
          <h2 className="display mb-3 mt-4 text-2xl text-text">Что заказывали</h2>
          <ul className="surface rows">
            {promotions.map((promo) => (
              <li key={promo.id} className="row num flex-wrap">
                <time dateTime={promo.created_at} className="w-28">{new Date(promo.created_at).toLocaleDateString('ru-RU', { timeZone: 'Asia/Tashkent' })}</time>
                <span className="flex-1 text-text-muted">{promo.hours} ч</span>
                <span className="font-semibold">{formatPrice(promo.amount)}</span>
                <span className={`badge ${promo.status === 'active' ? 'badge-done' : promo.status === 'pending' ? 'badge-process' : ''}`}>
                  {PROMOTION_STATUS[promo.status] ?? promo.status}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
