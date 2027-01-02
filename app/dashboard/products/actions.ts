'use server'

import { revalidatePath } from 'next/cache'
import { buildAttrText, parseAttributes } from '@/lib/attributes'
import { decide } from '@/lib/moderation'
import { redirect } from 'next/navigation'
import { PRODUCT_TYPES } from '@/lib/constants'
import { checkPhoto, isOwnMedia } from '@/lib/upload'
import { createClient } from '@/lib/supabase/server'

export type FormState = { error?: string; message?: string }

/** Что мастер может выбрать сам. Допуск в каталог решает проверка в базе. */
const STATUSES = ['draft', 'active', 'hidden']

/** Находит мастерскую текущего пользователя — товар можно вести только своей. */
async function getOwnCompany() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { supabase, company: null }

  const { data: company } = await supabase
    .from('companies')
    .select('id, slug')
    .eq('owner_user_id', user.id)
    .maybeSingle()

  return { supabase, company }
}

function parsePrice(raw: FormDataEntryValue | null): number | null {
  const digits = String(raw ?? '').replace(/\s/g, '').replace(',', '.')
  if (!digits) return null
  const value = Number(digits)
  return Number.isFinite(value) && value >= 0 ? value : null
}

export async function saveProduct(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, company } = await getOwnCompany()
  if (!company) return { error: 'Сначала создайте профиль мастерской' }

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Сессия истекла — войдите заново' }

  const id = formData.get('id') ? Number(formData.get('id')) : null
  const title = String(formData.get('title') ?? '').trim()
  if (title.length < 2) return { error: 'Укажите название' }

  const categoryId = formData.get('category_id') ? Number(formData.get('category_id')) : null
  const description = String(formData.get('description') ?? '').trim() || null
  const attributes = parseAttributes(formData)

  const type = String(formData.get('type') ?? 'ready_made')
  const status = String(formData.get('status') ?? 'active')

  const fields = {
    company_id: company.id,
    category_id: categoryId,
    title,
    description,
    attributes,
    // Подписи характеристик для поиска. Остальное — название, категорию,
    // тип, мастерскую — база сама сложит в search_text при сохранении.
    attr_text: buildAttrText(attributes),
    type: type in PRODUCT_TYPES ? type : 'ready_made',
    price: parsePrice(formData.get('price')),
    price_from: formData.get('price_from') === 'on',
    status: STATUSES.includes(status) ? status : 'active',
    updated_at: new Date().toISOString(),
  }

  // Фото, которые браузер успел загрузить сам — здесь только их ссылки.
  let images: string[] = []
  try {
    const raw = String(formData.get('images') ?? '[]')
    const parsed: unknown = JSON.parse(raw)
    if (Array.isArray(parsed)) images = parsed.filter((u): u is string => typeof u === 'string')
  } catch {
    images = []
  }

  // Фото, которые уже записаны у этой работы, — чтобы не терять старые ссылки
  // и не переписывать список, если в нём ничего не изменилось
  let before: { id: number; url: string }[] = []
  if (id) {
    const { data, error } = await supabase
      .from('product_images')
      .select('id, url, products!inner (company_id)')
      .eq('product_id', id)
      .eq('products.company_id', company.id)
      .order('sort_order')
    if (error) return { error: 'Сервер не отвечает. Попробуйте ещё раз через минуту' }
    before = data ?? []
  }

  // Ссылка из формы — это просто текст, вписать туда можно любую картинку
  // с чужого сайта. Берём только своё хранилище и то, что было раньше.
  images = images.filter((url) => isOwnMedia(url) || before.some((b) => b.url === url)).slice(0, 12)

  /*
   * Запасной и главный путь: файлы приходят прямо в форме.
   * Загрузка из браузера работает не во всех телефонах, а форма —
   * везде, поэтому то, что пришло файлами, кладём в хранилище здесь.
   */
  const files = formData
    .getAll('photos')
    .filter((entry): entry is File => entry instanceof File && entry.size > 0)

  for (const file of files.slice(0, Math.max(0, 12 - images.length))) {
    const photo = checkPhoto(file)
    if ('error' in photo) return { error: photo.error }

    const path = `${user.id}/${crypto.randomUUID()}.${photo.ext}`

    const { error: uploadError } = await supabase.storage
      .from('company-media')
      .upload(path, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: photo.contentType,
      })

    if (uploadError) {
      return { error: `Не удалось загрузить «${file.name}»: ${uploadError.message}` }
    }

    images.push(supabase.storage.from('company-media').getPublicUrl(path).data.publicUrl)
  }


  let productId = id

  if (id) {
    const { error } = await supabase
      .from('products')
      .update(fields)
      .eq('id', id)
      .eq('company_id', company.id)
    if (error) return { error: error.message }
  } else {
    const { data, error } = await supabase.from('products').insert(fields).select('id').single()
    if (error) return { error: error.message }
    productId = data.id
  }

  /*
   * Фото пишем, только если они правда поменялись: любая запись сюда
   * отправляет работу на повторную проверку, и раньше она уходила туда
   * даже от нажатия «Сохранить» без правок.
   *
   * Сначала добавляем новые строки, потом убираем старые. Наоборот нельзя:
   * оборвись связь посередине — работа осталась бы совсем без фотографий.
   */
  const photosChanged =
    before.length !== images.length || before.some((row, index) => row.url !== images[index])

  if (productId && photosChanged) {
    if (images.length) {
      const { error: imagesError } = await supabase.from('product_images').insert(
        images.map((url, index) => ({ product_id: productId, url, sort_order: index })),
      )

      // Товар уже сохранён, но без новых фото — скажем прямо
      if (imagesError) {
        return { error: `Товар сохранён, но фото не записались: ${imagesError.message}` }
      }
    }

    if (before.length) {
      await supabase.from('product_images').delete().in('id', before.map((row) => row.id))
    }
  }

  // Черновик и спрятанную работу не трогаем: одобрение выставило бы их в каталог
  if (productId && fields.status === 'active') await moderateProduct(supabase, productId)

  revalidatePath('/dashboard/products')
  revalidatePath('/catalog')
  revalidatePath(`/company/${company.slug ?? company.id}`)
  redirect('/dashboard/products?saved=1')
}

/**
 * Прогоняет работу через автопроверку и записывает решение.
 *
 * Секрет нужен, чтобы решение нельзя было подделать: он живёт только
 * в секретах Cloudflare и в браузер не попадает. Секрета нет — ничего
 * не одобряем, работа ждёт человека. Это важнее удобства: молча пускать
 * в каталог непроверенное нельзя.
 */
async function moderateProduct(
  supabase: Awaited<ReturnType<typeof getOwnCompany>>['supabase'],
  productId: number,
) {
  const secret = process.env.AI_MODERATION_SECRET
  if (!secret) return console.error('Автопроверка: нет AI_MODERATION_SECRET')

  // Ошибка проверки работу не теряет: она остаётся «на проверке» и ждёт человека
  try {
    // Судим то, что легло в базу, а не то, что пришло из формы
    const { data: saved } = await supabase
      .from('products')
      .select('title, description, price, type, moderated, moderated_by, moderation_verdict, product_images (id)')
      .eq('id', productId)
      .maybeSingle()

    // Уже проверена и не менялась (правку содержимого база снимает с проверки
    // сама) — второй раз не судим, иначе одобренная работа пропала бы из каталога
    if (!saved || saved.moderated) return

    // Отклонил человек — снова пустить в каталог может тоже только человек
    if (saved.moderated_by === 'admin' && saved.moderation_verdict === 'reject') return

    const decision = await decide({
      title: saved.title,
      description: saved.description,
      price: saved.price,
      type: saved.type,
      photos: saved.product_images.length,
    })

    const { data: result, error } = await supabase.rpc('apply_ai_moderation', {
      p_secret: secret,
      p_product_id: productId,
      p_verdict: decision.verdict,
      p_reason: decision.reason,
    })
    if (error || result !== 'ok') console.error('Автопроверка: база не приняла решение', error?.message ?? result)
  } catch {
    // Остаётся «на проверке» — разберёт человек
  }
}

export async function deleteProduct(formData: FormData) {
  const { supabase, company } = await getOwnCompany()
  if (!company) return

  const id = Number(formData.get('id'))
  if (!id) return

  await supabase.from('products').delete().eq('id', id).eq('company_id', company.id)

  revalidatePath('/dashboard/products')
  revalidatePath('/catalog')
}

/** Быстрое переключение: показывать товар в каталоге или спрятать. */
export async function toggleProductStatus(formData: FormData) {
  const { supabase, company } = await getOwnCompany()
  if (!company) return

  const id = Number(formData.get('id'))
  const next = String(formData.get('next_status') ?? 'active')
  if (!id || !STATUSES.includes(next)) return

  await supabase
    .from('products')
    .update({ status: next, updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('company_id', company.id)

  // Спрятанную работу могли ещё не проверять — проверим, раз её показывают
  if (next === 'active') await moderateProduct(supabase, id)

  revalidatePath('/dashboard/products')
  revalidatePath('/catalog')
}
