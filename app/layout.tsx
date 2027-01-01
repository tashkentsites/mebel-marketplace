import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { Sofia_Sans, Sofia_Sans_Condensed } from 'next/font/google'
import { Suspense } from 'react'
import { InstallApp } from '@/components/install-app'
import { LocaleProvider } from '@/components/locale-provider'
import { RouteProgress } from '@/components/route-progress'
import { TabBar } from '@/components/tab-bar'
import { Intro } from '@/components/intro'
import { NewsBar } from '@/components/news-bar'
import { Footer } from '@/components/shell/footer'
import { Header } from '@/components/shell/header'
import { Palette } from '@/components/shell/palette'
import { HideOnTg, ShopOnly } from '@/components/shell/visibility'
import { WorkspaceFrame } from '@/components/shell/workspace'
import { SupportBar } from '@/components/support-bar'
import { ThemeKeeper } from '@/components/theme-toggle'
import { ButtonDrop } from '@/components/button-drop'
import { Toaster } from '@/components/ui/toast'
import { getLocale } from '@/lib/locale'
import { clientDict, getDict } from '@/lib/i18n'
import { latestNews } from '@/lib/news'
import { SITE_URL } from '@/lib/constants'
import { THEME_COLOR, THEME_SCRIPT, type Theme } from '@/lib/theme'
import type { Role } from '@/lib/workspace'
import { createClient, currentUser } from '@/lib/supabase/server'
import './globals.css'

// Одна семья в двух ширинах: узкая для заголовков, обычная для текста
const sofia = Sofia_Sans({ variable: '--font-sofia', subsets: ['latin', 'cyrillic'] })
const sofiaCondensed = Sofia_Sans_Condensed({ variable: '--font-sofia-condensed', subsets: ['latin', 'cyrillic'] })

// Тема светлая — иначе браузер с «тёмным режимом» перекрашивает сайт сам
export const viewport = {
  colorScheme: 'light' as const,
  themeColor: THEME_COLOR.light,
}

/** Экраны айфонов: ширина, высота, плотность */
const SPLASH = [
  [440, 956, 3], [420, 912, 3], [402, 874, 3], [430, 932, 3], [393, 852, 3], [428, 926, 3],
  [390, 844, 3], [375, 812, 3], [414, 896, 3], [414, 896, 2], [375, 667, 2],
] as const

export const metadata: Metadata = {
  // Без этого ссылка, отправленная в Telegram, приходит без картинки:
  // относительные адреса мессенджеры не понимают.
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Mebel — мебель на заказ и готовая мебель в Ташкенте',
    template: '%s · Mebel',
  },
  description:
    'Каталог мебельных мастеров и фабрик Ташкента. Кухни, спальни, офисная и детская мебель — готовая и на заказ. Сравните работы и позвоните напрямую.',
  keywords: ['мебель Ташкент', 'мебель на заказ', 'кухни на заказ', 'mebel Toshkent'],
  applicationName: 'Mebel',
  appleWebApp: {
    capable: true,
    title: 'Mebel',
    statusBarStyle: 'black-translucent',
    // Айфон до загрузки показывает эту картинку, иначе — белый экран.
    // Нужна своя под каждый размер, вписывать он не умеет.
    startupImage: SPLASH.map(([w, h, r]) => ({
      url: `/splash/${w * r}x${h * r}.png`,
      media: `(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${r}) and (orientation: portrait)`,
    })),
  },
  icons: {
    icon: [
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/apple-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  // Как выглядит ссылка, когда мастер кидает её клиенту в Telegram
  openGraph: {
    type: 'website',
    siteName: 'Mebel',
    locale: 'ru_RU',
    url: SITE_URL,
    title: 'Mebel — мебель на заказ и готовая мебель в Ташкенте',
    description:
      'Каталог мебельных мастеров и фабрик Ташкента. Кухни, спальни, офисная и детская мебель — готовая и на заказ.',
    images: [{ url: '/og.jpg', width: 1200, height: 630, alt: 'Mebel' }],
  },
  // «./» — адрес самой страницы. Стояло «/», и каждая работа и мастерская
  // говорила Google, что она копия главной: в поиск попадала одна главная.
  alternates: { canonical: './' },
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale()
  const dict = getDict(locale)
  // Спрашиваем заранее, ответ понадобится в конце: так запрос идёт вместе с остальными
  const newsRequest = latestNews(locale)

  // Тема из куки — страница сразу приходит в нужном цвете, без мигания
  let theme: Theme = 'light'
  try {
    const store = await cookies()
    if (store.get('theme')?.value === 'dark') theme = 'dark'
  } catch {
    theme = 'light'
  }

  // Администратору в нижнем меню нужна кнопка панели управления,
  // а вошедшему человеку не нужны призывы зарегистрироваться
  let isAdmin = false
  let isSeller = false
  let role: Role = 'guest'
  let newOrders = 0
  let pending = 0
  let openTickets = 0
  try {
    const supabase = await createClient()
    const user = await currentUser()

    if (user) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .maybeSingle()
      isAdmin = profile?.role === 'admin'
      role = profile?.role === 'admin' ? 'admin' : profile?.role === 'seller' ? 'seller' : 'buyer'

      // Кнопка «Мои работы» появляется, когда мастерская уже заведена:
      // раньше вести туда некуда — сначала профиль мастерской
      if (profile?.role === 'seller') {
        const { data: own } = await supabase
          .from('companies')
          .select('id')
          .eq('owner_user_id', user.id)
          .limit(1)
        const companyId = own?.[0]?.id
        isSeller = Boolean(companyId)

        // Цифра новых заказов — прямо на значке в нижнем меню
        if (companyId) {
          const { count } = await supabase
            .from('orders')
            .select('id', { count: 'exact', head: true })
            .eq('company_id', companyId)
            .eq('status', 'new')
          newOrders = count ?? 0
        }
      }

      // Сколько всего ждёт решения — видно с любой страницы.
      // Работы считаем вместе с мастерскими: их добавляют постоянно,
      // и очередь из непроверенных работ важнее разобрать вовремя.
      if (isAdmin) {
        const [companiesPending, productsPending, ticketsOpen] = await Promise.all([
          supabase
            .from('companies')
            .select('id', { count: 'exact', head: true })
            .eq('status', 'pending'),
          supabase
            .from('products')
            .select('id', { count: 'exact', head: true })
            .eq('status', 'pending'),
          supabase
            .from('support_tickets')
            .select('id', { count: 'exact', head: true })
            .eq('status', 'open'),
        ])
        pending = (companiesPending.count ?? 0) + (productsPending.count ?? 0)
        openTickets = ticketsOpen.count ?? 0
      }
    }
  } catch {
    isAdmin = false
    isSeller = false
    role = 'guest'
    newOrders = 0
    pending = 0
    openTickets = 0
  }

  const news = await newsRequest
  const counts = { newOrders, pending, openTickets }
  // Мастер без мастерской видит меню покупателя: его разделов ещё нет
  const menuRole: Role = role === 'seller' && !isSeller ? 'buyer' : role

  return (
    <html
      lang={locale}
      data-theme={theme}
      // Заставка и тема «как на устройстве» ставят на html свои метки до загрузки React
      suppressHydrationWarning
      className={`${sofia.variable} ${sofiaCondensed.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <Intro />
        <LocaleProvider dict={clientDict(dict)}>
          <ThemeKeeper server={theme} />
          <Suspense fallback={null}>
            <RouteProgress />
          </Suspense>

          <ShopOnly>
            <Header dict={dict} role={menuRole} theme={theme} counts={counts} />
          </ShopOnly>
          <HideOnTg>
            <SupportBar />
            {news && <NewsBar id={news.id} title={news.title} />}
          </HideOnTg>
          <ShopOnly>
            {/* Предложение поставить на домашний экран — там, где его видно сразу */}
            <InstallApp />
          </ShopOnly>

          <WorkspaceFrame role={role} counts={counts}>
            {children}
          </WorkspaceFrame>

          <ShopOnly>
            <Footer dict={dict} />
          </ShopOnly>

          {/* Нижнее меню телефона. На компьютере его место занимают шапка и боковая колонка */}
          <Suspense fallback={null}>
            <TabBar role={menuRole} newOrders={newOrders} pending={pending} openTickets={openTickets} />
          </Suspense>
          <Palette role={menuRole} />
          <Toaster />
          <ButtonDrop />
        </LocaleProvider>
      </body>
    </html>
  )
}
