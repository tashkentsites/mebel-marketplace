'use server'

import { searchWords, type PriceUnit, type ProductAttributes } from '@/lib/attributes'
import { createClient, currentUser } from '@/lib/supabase/server'

export type Found = {
  products: { id: number; title: string; price: number | null; price_from: boolean; price_unit?: PriceUnit; image: string | null }[]
  companies: { id: number; slug: string | null; name: string; district: string | null }[]
  orders: { id: number; title: string | null; name: string; phone: string | null }[]
  clients: { id: number; name: string; phone: string | null }[]
}

const NOTHING: Found = { products: [], companies: [], orders: [], clients: [] }

/**
 * Быстрый поиск (Ctrl+K). Мебель и мастера видны всем, заказы и клиенты —
 * только их мастеру: кроме фильтра по мастерской, чужое не отдаст и база.
 * all — искать и среди мастерских не из каталога: чужие скрытые база отдаст только администратору.
 */
export async function quickSearch(raw: string, all = false): Promise<Found> {
  // В шаблоне ilike свои знаки: % и _ значат «что угодно», запятая и скобки ломают or()
  const q = String(raw ?? '').replace(/[%_,()*\\"]/g, ' ').trim().slice(0, 60)
  if (q.length < 2) return NOTHING

  try {
    const supabase = await createClient()
    const words = searchWords(q)

    let products = supabase
      .from('products')
      .select('id, title, price, price_from, attributes, product_images (url, sort_order)')
      .eq('status', 'active')
    for (const word of words) products = products.ilike('search_text', `%${word.replace(/[её]/g, '_')}%`)

    const own = async () => {
      const user = await currentUser()
      if (!user) return { orders: [], clients: [] }
      const { data: company } = await supabase.from('companies').select('id').eq('owner_user_id', user.id).maybeSingle()
      if (!company) return { orders: [], clients: [] }

      const digits = q.replace(/\D/g, '')
      const match = digits.length >= 3 ? `full_name.ilike.%${q}%,phone.ilike.%${digits}%` : `full_name.ilike.%${q}%`
      const [clients, orders] = await Promise.all([
        supabase.from('clients').select('id, full_name, phone').eq('company_id', company.id).or(match).limit(5),
        supabase
          .from('orders')
          .select('id, title, clients!inner (full_name, phone)')
          .eq('company_id', company.id)
          .ilike('title', `%${q}%`)
          .order('created_at', { ascending: false })
          .limit(5),
      ])
      return {
        clients: (clients.data ?? []).map((c) => ({ id: c.id as number, name: (c.full_name as string) ?? 'Без имени', phone: c.phone as string | null })),
        orders: ((orders.data ?? []) as unknown as { id: number; title: string | null; clients: { full_name: string | null; phone: string | null } }[]).map(
          (o) => ({ id: o.id, title: o.title, name: o.clients?.full_name ?? 'Без имени', phone: o.clients?.phone ?? null }),
        ),
      }
    }

    let shops = supabase.from('companies').select('id, slug, name, district').ilike('name', `%${q}%`)
    if (!all) shops = shops.eq('status', 'active')

    const [works, companies, mine] = await Promise.all([
      words.length ? products.order('created_at', { ascending: false }).limit(5) : Promise.resolve({ data: [] }),
      shops.limit(4),
      own(),
    ])

    type Row = { id: number; title: string; price: number | null; price_from: boolean; attributes: ProductAttributes | null; product_images: { url: string; sort_order: number }[] | null }
    return {
      products: ((works.data ?? []) as unknown as Row[]).map((p) => ({
        id: p.id,
        title: p.title,
        price: p.price,
        price_from: p.price_from,
        price_unit: p.attributes?.price_unit,
        image: [...(p.product_images ?? [])].sort((a, b) => a.sort_order - b.sort_order)[0]?.url ?? null,
      })),
      companies: (companies.data ?? []) as Found['companies'],
      ...mine,
    }
  } catch {
    return NOTHING
  }
}
