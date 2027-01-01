import type { AdminWork, WorkStatus } from '@/app/admin/works/works-grid'
import type { ProductAttributes } from '@/lib/attributes'
import { firstPhoto } from '@/lib/admin-feed'

export const WORK_FIELDS = 'id, title, price, price_from, attributes, status, views_count, companies (id, name), product_images (url, sort_order)'

type Row = {
  id: number
  title: string
  price: number | null
  price_from: boolean
  attributes: ProductAttributes | null
  status: WorkStatus
  views_count: number | null
  companies: { id: number; name: string } | null
  product_images: { url: string; sort_order: number | null }[] | null
}

export const toWorks = (rows: unknown): AdminWork[] =>
  ((rows ?? []) as Row[]).map((p) => ({
    id: p.id,
    title: p.title,
    price: p.price,
    price_from: p.price_from,
    price_unit: p.attributes?.price_unit,
    status: p.status,
    views: p.views_count ?? 0,
    image: firstPhoto(p.product_images),
    company: p.companies,
  }))
